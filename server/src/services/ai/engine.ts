import { config } from '../../config.js';
import { AiContext, executeTool, listAiTools } from './tools.js';
import { runLocalAgent } from './localAgent.js';
import { writeAudit } from '../audit.service.js';
import { AppError } from '../../utils/errors.js';

export interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * ONESTOP AI engine.
 * Every request is authenticated and authorized before any tool executes.
 * Data answers are always produced from real authorized records — the AI is
 * instructed to never invent data. If no LLM key is configured, a local
 * intent engine answers using the exact same authorized tools.
 */
export async function runAi(ctx: AiContext, messages: AiMessage[]): Promise<{ reply: string; toolsUsed: string[] }> {
  const last = messages[messages.length - 1]?.content ?? '';

  writeAudit({
    actorType: ctx.role,
    actorUserId: ctx.userId,
    actorName: ctx.actorName,
    targetPatientId: ctx.patientId,
    action: 'ai.query',
    resource: 'ai',
    detail: { question: last.slice(0, 500) },
  });

  if (!config.ai.apiKey) {
    return runLocalAgent(ctx, last);
  }
  return runLlmAgent(ctx, messages);
}

async function runLlmAgent(ctx: AiContext, messages: AiMessage[]): Promise<{ reply: string; toolsUsed: string[] }> {
  const toolsUsed = new Set<string>();

  const systemPrompt = [
    'You are ONESTOP AI, the health assistant inside ONESTOP HEALTH. You answer using ONLY the data returned by the tools.',
    'Rules:',
    '- NEVER invent, guess, or fabricate medical facts. If the tools return no data, say so.',
    '- You have full authorization for the current user. Use tools to answer patient questions like "what medicines am I taking?", "when was my last surgery?", "what vaccinations have I received?", "summarize my medical history".',
    '- For general health/wellness or symptom questions where no personal tool applies, give balanced educational information, mention warning signs, and advise seeking professional care.',
    '- You must NOT provide definitive diagnoses or prescribe medicines.',
    '- ALWAYS end with: "AI guidance does not replace professional medical advice. For emergencies, call your local emergency number."',
  ].join('\n');

  const body: {
    model: string;
    temperature: number;
    messages: Array<Record<string, unknown>>;
    tools: ReturnType<typeof listAiTools>;
    tool_choice: string;
  } = {
    model: config.ai.model,
    temperature: 0.3,
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
    ],
    tools: listAiTools(),
    tool_choice: 'auto',
  };
  let reply = '';
  let iteration = 0;
  const maxIterations = 6;

  while (iteration < maxIterations) {
    const res = await fetch(`${config.ai.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.ai.apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new AppError('The AI service could not be reached. Please try again.', 502, 'AI_UNAVAILABLE');
    }

    const data = (await res.json()) as {
      choices: Array<{ message: { content?: string; tool_calls?: Array<{ id: string; function: { name: string; arguments: string } }> } }>;
    };
    const msg = data.choices[0]?.message;

    if (msg?.tool_calls?.length) {
      body.messages.push({ role: 'assistant', content: msg.content ?? '', tool_calls: msg.tool_calls });
      for (const call of msg.tool_calls) {
        toolsUsed.add(call.function.name);
        let toolResult: string;
        try {
          let args: Record<string, unknown> = {};
          try { args = JSON.parse(call.function.arguments || '{}'); } catch { args = {}; }
          toolResult = executeTool(call.function.name, ctx, args);
        } catch (e) {
          toolResult = `Tool error: ${(e as Error).message}`;
        }
        body.messages.push({ role: 'tool', tool_call_id: call.id, content: toolResult });
      }
      iteration++;
      continue;
    }

    reply = msg?.content ?? '';
    break;
  }

  if (!reply) reply = 'I could not complete that request. Please try again.';
  return { reply, toolsUsed: [...toolsUsed] };
}
