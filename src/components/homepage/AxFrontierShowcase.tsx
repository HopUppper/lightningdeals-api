import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Cpu, Layers, Zap } from 'lucide-react';

const FRONTIER_RELEASES = [
  {
    badge: 'Flagship Coding',
    provider: 'Anthropic',
    title: 'Claude Opus 5.5 & Sonnet 5.5',
    summary: 'Frontier software engineering, agentic tool use, and deep reasoning in Claude Code, Cursor, and OpenCode.',
    planNote: '5H Rolling · API Credit · Token Plans',
    accent: 'text-[#6D28D9] bg-violet-50 border-violet-200',
    icon: Sparkles,
  },
  {
    badge: 'Multimodal & Reasoning',
    provider: 'OpenAI',
    title: 'GPT-4o, GPT-4.5 & o3-mini',
    summary: 'Low-latency multimodal chat, structured JSON outputs, and step-by-step reasoning via standard OpenAI endpoints.',
    planNote: 'API Credit · OpenAI Token Plans',
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    icon: Zap,
  },
  {
    badge: '1M Context',
    provider: 'Google Gemini',
    title: 'Gemini 4 Argon & 2.5 Pro',
    summary: 'Massive 1M-token context window for whole-repo analysis, documents, and high-throughput multimodal workflows.',
    planNote: 'Local & Multi-Model Token Plans',
    accent: 'text-sky-700 bg-sky-50 border-sky-200',
    icon: Layers,
  },
  {
    badge: 'High-Speed Labs',
    provider: 'DeepSeek · Grok · Qwen',
    title: 'DeepSeek V3/R1 & xAI Grok',
    summary: 'Cost-efficient reasoning and open-weights coding models unified under one API key and single billing ledger.',
    planNote: 'Local Models Token Plans',
    accent: 'text-amber-700 bg-amber-50 border-amber-200',
    icon: Cpu,
  },
];

export const AxFrontierShowcase: React.FC = () => {
  return (
    <section className="py-16 sm:py-20 border-b border-zinc-200 bg-[#FAF9F7]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-100/80 border border-violet-200 text-[#6D28D9] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Latest Frontier Models Now Live</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18181B]">
              Every new flagship model. One API key.
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
              Access newly released frontier models from Anthropic, OpenAI, Google Gemini, DeepSeek, and xAI Grok the moment they launch—choose a rolling, credit, or token plan that fits your workflow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/pricing"
              className="px-5 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-xs"
            >
              <span>Choose a Plan</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/models"
              className="px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-[#18181B] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <span>Browse All Models</span>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FRONTIER_RELEASES.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                to="/pricing"
                className="group bg-white rounded-2xl border border-zinc-200 p-5 flex flex-col justify-between gap-4 hover:border-[#6D28D9]/40 hover:shadow-md transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${item.accent}`}>
                      {item.badge}
                    </span>
                    <Icon className="w-4 h-4 text-zinc-400 group-hover:text-[#6D28D9] transition-colors" />
                  </div>
                  <div>
                    <div className="text-[11px] font-mono text-zinc-500 uppercase tracking-wide">{item.provider}</div>
                    <h3 className="font-display text-base font-bold text-[#18181B] mt-0.5 group-hover:text-[#6D28D9] transition-colors">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    {item.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-[11px] font-medium text-zinc-700">
                  <span>{item.planNote}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 group-hover:text-[#6D28D9] transition-all shrink-0" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default AxFrontierShowcase;
