import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Cpu, Layers, ShieldCheck, Zap, Terminal } from 'lucide-react';

export const AxHero: React.FC = () => {
  const gatewayFamilies = [
    { name: 'Anthropic Claude', models: 'Opus 5.5 · Sonnet 5.5 · Haiku 5.5', tag: 'Rolling & Tokens' },
    { name: 'OpenAI Frontier', models: 'GPT-4o · o1 · o3-mini · GPT-4.5', tag: 'Credits & Tokens' },
    { name: 'Google Gemini', models: 'Gemini 4 Argon · 2.5 Pro · Flash', tag: 'Open-Weights & Multi' },
    { name: 'Open-Weights Labs', models: 'DeepSeek V3/R1 · Grok · Qwen · GLM', tag: 'Token Packs' },
  ];

  return (
    <section className="border-b-2 border-[#18181B] bg-[#FAF9F7] py-12 sm:py-16 lg:py-20">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:gap-12 px-4 sm:px-6 lg:grid-cols-12">
        {/* Left Column: Editorial Headline & CTAs */}
        <div className="min-w-0 lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#18181B] bg-white px-3.5 py-1 text-xs font-mono font-bold text-[#18181B] shadow-[2px_2px_0_0_#18181B]">
            <Zap className="w-3.5 h-3.5 text-[#6D28D9] fill-current" />
            <span>UNIFIED AI API GATEWAY</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold leading-[1.03] tracking-tight text-[#18181B]">
            One API. Access to the Intelligence of Multiple AI Models.
          </h1>

          <p className="max-w-xl text-base sm:text-lg text-[#52525B] leading-relaxed">
            Access leading AI models through a unified API gateway. Flexible plans, transparent usage and a single integration for your AI-powered applications.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link to="/pricing" className="ax-pill-accent px-6 py-3 text-sm">
              <span>Explore Plans</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/docs" className="ax-pill-secondary px-6 py-3 text-sm">
              <BookOpen className="w-4 h-4" />
              <span>View Documentation</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-[#52525B]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Anthropic &amp; OpenAI SDK Compatible
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#6D28D9]" />
              5 Flexible Plan Architectures
            </span>
          </div>
        </div>

        {/* Right Column: Subtle Unified AI Gateway Diagram Card */}
        <div className="min-w-0 lg:col-span-5">
          <div className="rounded-3xl border-2 border-[#18181B] bg-white p-4 sm:p-6 shadow-[4px_4px_0_0_#18181B] sm:shadow-[6px_6px_0_0_#18181B] space-y-4 overflow-hidden">
            {/* Endpoint Header */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[#18181B]/20">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] flex items-center justify-center text-[#6D28D9] shrink-0">
                  <Terminal className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                    Single Gateway Endpoint
                  </span>
                  <code className="text-xs font-mono font-bold text-[#18181B] truncate block">
                    https://lightningapi.pro/v1
                  </code>
                </div>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-mono font-bold text-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                LIVE
              </span>
            </div>

            {/* Connected Model Families */}
            <div className="space-y-2.5">
              {gatewayFamilies.map((fam) => (
                <div
                  key={fam.name}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-[#FAF9F7] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Cpu className="w-4 h-4 text-[#6D28D9] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#18181B] truncate">{fam.name}</p>
                      <p className="text-[11px] text-[#52525B] truncate font-mono">{fam.models}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-white border border-zinc-200 px-2 py-0.5 text-[10px] font-semibold text-zinc-700">
                    {fam.tag}
                  </span>
                </div>
              ))}
            </div>

            {/* Bottom Summary */}
            <div className="pt-2 border-t-2 border-dashed border-[#18181B]/20 flex items-center justify-between text-[11px] text-[#52525B] font-mono">
              <span>1 API Key · Unified Billing</span>
              <Link to="/models" className="font-bold text-[#6D28D9] hover:underline">
                View All Models →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AxHero;
