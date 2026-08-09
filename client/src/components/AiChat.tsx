import { useState, useRef, useEffect, FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, Bot, ShieldCheck, RotateCcw } from 'lucide-react';
import api, { errorMessage } from '../lib/api';
import { useToast } from './ui/Toast';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  tools?: string[];
}

const SUGGESTIONS = [
  'What medicines am I currently taking?',
  'When was my last surgery?',
  'What vaccinations have I received?',
  'Summarize my medical history',
  'Who accessed my records?',
  'Explain a persistent headache',
];

export function AiChat({ patientId, placeholder }: { patientId: string; placeholder?: string }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const { error: toastError } = useToast();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || thinking) return;
    setInput('');
    const next = [...messages, { role: 'user' as const, content }];
    setMessages(next);
    setThinking(true);
    try {
      const res = await api.post('/ai/chat', { messages: next, patientId });
      setMessages([...next, { role: 'assistant', content: res.data.reply, tools: res.data.toolsUsed }]);
    } catch (e) {
      toastError(errorMessage(e));
      setMessages([...next, { role: 'assistant', content: 'I could not reach the assistant. Please try again.' }]);
    } finally {
      setThinking(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    send();
  }

  return (
    <div className="flex flex-col h-full min-h-[420px] max-h-[72vh] bg-white rounded-2xl border border-neutral2-200/70 shadow-soft overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-3.5 border-b border-neutral2-100 bg-gradient-to-r from-medical-50 to-teal2-50">
        <div className="relative">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-medical-600 to-teal2-500 flex items-center justify-center text-white">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <span className="absolute -top-1 -right-1 h-2.5 w-2.5 bg-emerald-500 rounded-full border-2 border-white" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-bold text-neutral2-900">ONESTOP AI</p>
          <p className="text-xs text-neutral2-500 flex items-center gap-1"><ShieldCheck className="h-3 w-3 text-emerald-500" /> Authorized access · never invents data</p>
        </div>
        <button onClick={() => setMessages([])} className="text-neutral2-400 hover:text-neutral2-600 p-1.5 rounded-lg hover:bg-neutral2-100" title="Clear chat">
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-neutral2-50/60">
        {messages.length === 0 && (
          <div className="text-center pt-6">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-medical-600 to-teal2-500 text-white flex items-center justify-center mb-3">
              <Bot className="h-7 w-7" />
            </div>
            <p className="text-sm font-semibold text-neutral2-700">Ask about your health records</p>
            <p className="text-xs text-neutral2-500 mt-1 max-w-xs mx-auto">I read only records you have authorized. I never provide definitive diagnoses.</p>
            <div className="flex flex-wrap gap-2 justify-center mt-4 max-w-md mx-auto">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-xs font-medium text-medical-700 bg-medical-50 border border-medical-200 rounded-full px-3 py-1.5 hover:bg-medical-100 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-medical-700 text-white rounded-br-md'
                    : 'bg-white border border-neutral2-200 shadow-soft rounded-bl-md text-neutral2-800'
                }`}
              >
                {m.content}
                {m.tools && m.tools.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {m.tools.map((t) => (
                      <span key={t} className={`text-[10px] font-mono rounded-md px-1.5 py-0.5 ${m.role === 'user' ? 'bg-white/20 text-white' : 'bg-medical-50 text-medical-700'}`}>
                        {t}()
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
          {thinking && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
              <div className="bg-white border border-neutral2-200 shadow-soft rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-2">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="h-2 w-2 rounded-full bg-medical-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
                <span className="text-xs text-neutral2-400 font-medium">Analyzing authorized records…</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-neutral2-100 p-3">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={placeholder ?? 'Ask about your health…'}
            className="flex-1 rounded-xl border border-neutral2-300 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-medical-100 focus:border-medical-500"
          />
          <button
            type="submit"
            disabled={!input.trim() || thinking}
            className="h-10 w-10 rounded-xl bg-medical-700 text-white flex items-center justify-center hover:bg-medical-800 disabled:opacity-40 transition-all"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
        <p className="text-[10px] text-neutral2-400 mt-1.5 text-center">ONESTOP AI provides general guidance and never replaces professional medical advice.</p>
      </div>
    </div>
  );
}
