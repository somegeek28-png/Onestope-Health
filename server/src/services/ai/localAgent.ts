import { AiContext, executeTool } from './tools.js';

interface Intent {
  match: RegExp;
  tool?: string;
  args?: (m: RegExpMatchArray) => Record<string, unknown>;
  reply: (m: RegExpMatchArray, data: string) => string;
}

function prettyList(data: string): string {
  try {
    const arr = JSON.parse(data);
    if (!Array.isArray(arr) || arr.length === 0) return 'none on record.';
    const lines = arr
      .map((r) => {
        const parts: string[] = [];
        const name = r.name || r.medicine_name || r.vaccine_name || r.procedure_name || r.test_name || r.condition_name || r.allergen || r.title;
        if (name) parts.push(name);
        if (r.dosage && r.frequency) parts.push(`${r.dosage} ${r.frequency}`);
        else if (r.date || r.start_date || r.issued_at || r.created_at) parts.push(r.date || r.start_date || r.issued_at || r.created_at);
        if (r.detail && r.detail !== name) parts.push(r.detail);
        if (r.status) parts.push(`(${r.status})`);
        if (r.quantity) parts.push(`qty ${r.quantity}`);
        return parts.join(' - ');
      })
      .filter(Boolean);
    return lines.join('; ').slice(0, 800) + '.';
  } catch {
    return data.slice(0, 800);
  }
}

const DISCLAIMER = 'AI guidance does not replace professional medical advice. For emergencies, call your local emergency number.';

const intents: Intent[] = [
  {
    match: /history|summarize|summary|overall|timeline/i,
    tool: 'getMedicalHistory',
    reply: (_, data) => `Here is a summary of your medical history: ${prettyList(data)} ${DISCLAIMER}`,
  },
  {
    match: /medicines?|medications?|\bmeds\b|\btaking\b|prescribed\b/i,
    tool: 'getCurrentMedications',
    reply: (_, data) => `Your current medications are: ${prettyList(data)} Always take them exactly as prescribed. ${DISCLAIMER}`,
  },
  {
    match: /surgery|operation|surgical/i,
    tool: 'getSurgeries',
    reply: (_, data) => `Your surgical history: ${prettyList(data)} ${DISCLAIMER}`,
  },
  {
    match: /vaccin|shot|immunis/i,
    tool: 'getVaccinations',
    reply: (_, data) => `Vaccinations on record: ${prettyList(data)} ${DISCLAIMER}`,
  },
  {
    match: /prescription|prescribed/i,
    tool: 'getPrescriptions',
    reply: (_, data) => `Your prescriptions: ${prettyList(data)} ${DISCLAIMER}`,
  },
  {
    match: /lab|test result|blood report|blood test/i,
    tool: 'getLabReports',
    reply: (_, data) => `Recent lab reports: ${prettyList(data)} Share abnormal results with your doctor. ${DISCLAIMER}`,
  },
  {
    match: /allerg/i,
    tool: 'getAllergies',
    reply: (_, data) => `Allergies on record: ${prettyList(data)} ${DISCLAIMER}`,
  },
  {
    match: /doctor visit|consultation|visits/i,
    tool: 'getDoctorVisits',
    reply: (_, data) => `Your doctor visits: ${prettyList(data)} ${DISCLAIMER}`,
  },
  {
    match: /emergency|critical/i,
    tool: 'getEmergencyProfile',
    reply: (_, data) => `Emergency profile: ${prettyList(data)} In an emergency, call your local emergency number immediately. ${DISCLAIMER}`,
  },
  {
    match: /who.*access|access.*history|access log|audit/i,
    tool: 'getAccessHistory',
    reply: (_, data) => `Access history for your records: ${prettyList(data)} Review this anytime in your privacy center. ${DISCLAIMER}`,
  },
  {
    match: /doctor|specialist|find.*(cardio|derma|physician|ortho)/i,
    tool: 'findDoctors',
    reply: (_, data) => `Doctors matching your search: ${prettyList(data)} ${DISCLAIMER}`,
  },
  {
    match: /verify.*id|check.*health id|health id.*valid/i,
    tool: 'verifyHealthId',
    reply: (_, data) => `Verification result: ${prettyList(data)} ${DISCLAIMER}`,
  },
];

const GUIDANCE = [
  {
    match: /headache|migraine/i,
    tip: 'For headaches, stay hydrated, rest in a quiet place and avoid screens. Seek urgent care if the headache is sudden and severe, accompanied by neck stiffness, fever, confusion, or weakness.',
  },
  {
    match: /fever/i,
    tip: 'For fever, rest, drink fluids and monitor temperature. Seek medical care if fever persists beyond 48 hours, is very high, or is accompanied by difficulty breathing or a rash.',
  },
  {
    match: /cough|cold/i,
    tip: 'For coughs and colds, rest, hydrate and use saline gargles. See a doctor if symptoms last more than 10 days, you cough blood, or have difficulty breathing.',
  },
  {
    match: /chest pain|chest tight/i,
    tip: 'Chest pain can be a medical emergency. If it is sudden, severe, or accompanied by sweating, nausea, or shortness of breath, call emergency services immediately.',
  },
  {
    match: /sleep|insomnia/i,
    tip: 'For better sleep: consistent schedule, no screens an hour before bed, limit caffeine. Persistent insomnia should be discussed with a doctor.',
  },
  {
    match: /diabetes|blood sugar/i,
    tip: 'Managing blood sugar involves diet, activity and medications as prescribed. Monitor regularly and consult an endocrinologist for a personalized plan.',
  },
  {
    match: /blood pressure|hypertension/i,
    tip: 'Keep a log of readings, reduce salt, stay active and take medications as prescribed. Uncontrolled readings should be reviewed by a doctor promptly.',
  },
  {
    match: /anxiety|stress|depression/i,
    tip: 'You are not alone. Talk to someone you trust, practice deep breathing, and consider speaking with a mental health professional. If you are in crisis, contact a crisis helpline immediately.',
  },
];

export function runLocalAgent(ctx: AiContext, question: string): { reply: string; toolsUsed: string[] } {
  const toolsUsed: string[] = [];

  for (const intent of intents) {
    const m = question.match(intent.match);
    if (m && intent.tool) {
      toolsUsed.push(intent.tool);
      try {
        const args = intent.args ? intent.args(m) : {};
        const data = executeTool(intent.tool, ctx, args);
        return { reply: intent.reply(m, data), toolsUsed };
      } catch (e) {
        return { reply: `I could not access that information: ${(e as Error).message}`, toolsUsed };
      }
    }
  }

  for (const g of GUIDANCE) {
    if (g.match.test(question)) {
      return {
        reply: `${g.tip} This is educational information only and is not a diagnosis. ${DISCLAIMER}`,
        toolsUsed,
      };
    }
  }

  return {
    reply:
      `I can help with questions about your health records, such as:\n\n` +
      `- "What medicines am I taking?"\n` +
      `- "When was my last surgery?"\n` +
      `- "What vaccinations have I received?"\n` +
      `- "Summarize my medical history"\n` +
      `- "Who accessed my records?"\n\n` +
      `I can also give general health education. I never provide definitive diagnoses. ${DISCLAIMER}`,
    toolsUsed,
  };
}
