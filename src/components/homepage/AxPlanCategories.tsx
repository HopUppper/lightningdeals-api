import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, CreditCard, Cpu, Sparkles, Server, ArrowRight } from 'lucide-react';

const PLAN_CATEGORIES = [
  {
    id: 'claude_max_rolling',
    name: 'Claude Max — Five-Hour Rolling Window',
    badge: 'Rolling Window',
    description: 'Continuous 5-hour rolling token allowance for Claude Opus 5.5, Sonnet 5.5, Haiku 5.5, and Fable 5.',
    characteristics: '30-day or 365-day validity · Auto-replenishing 5-hour window · Claude Code CLI & IDE ready',
    icon: Clock,
    href: '/pricing?category=claude_max_rolling',
  },
  {
    id: 'claude_openai_credits',
    name: 'Claude + OpenAI — API Credit Plans',
    badge: 'API Credits',
    description: 'Prepaid API credit balance for flexible pay-as-you-go inference across supported Claude and OpenAI models.',
    characteristics: 'Unified Claude & OpenAI access · Usage-based credit deduction · Single API key',
    icon: CreditCard,
    href: '/pricing?category=claude_openai_credits',
  },
  {
    id: 'openai_tokens',
    name: 'OpenAI — Token Plans',
    badge: 'Token Pack',
    description: 'Consumable token allocations dedicated to OpenAI GPT-4o, GPT-4.5, o1, and o3-mini models.',
    characteristics: 'Fixed consumable token quota · OpenAI SDK compatible (/v1) · Live usage tracking',
    icon: Cpu,
    href: '/pricing?category=openai_tokens',
  },
  {
    id: 'claude_tokens',
    name: 'Claude — Token Plans',
    badge: 'Token Pack',
    description: 'Consumable token allocations for Anthropic Claude models without a fixed rolling window.',
    characteristics: 'Fixed consumable token quota · Anthropic /v1/messages ready · Real-time telemetry',
    icon: Sparkles,
    href: '/pricing?category=claude_tokens',
  },
  {
    id: 'local_models_tokens',
    name: 'Local Models — Token Plans',
    badge: 'Open-Weight',
    description: 'Consumable token packs for DeepSeek V3/R1, Gemini 4 Argon, xAI Grok, Alibaba Qwen, and Zhipu GLM.',
    characteristics: 'Multi-lab & open-weight models · High-throughput inference · OpenAI-compatible API',
    icon: Server,
    href: '/pricing?category=local_models_tokens',
  },
];

export const AxPlanCategories: React.FC = () => {
  return (
    <section className="border-b-2 border-[#18181B] bg-[#F3F2EF] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#18181B]">
              Five billing architectures.
            </h2>
            <p className="text-sm sm:text-base text-[#52525B] leading-relaxed">
              Each plan category is isolated to its own quota or credit structure so you only pay for the model family and billing model you need.
            </p>
          </div>
          <Link to="/pricing" className="text-sm font-bold text-[#6D28D9] hover:underline inline-flex items-center gap-1 shrink-0">
            <span>Compare all plans</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Clean Divided Editorial List (No nested/repeated card boxes) */}
        <div className="border-t-2 border-[#18181B] divide-y divide-[#18181B]/15 bg-white rounded-2xl border-2 shadow-[4px_4px_0_0_#18181B] overflow-hidden">
          {PLAN_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.id}
                className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF9F7] transition-colors"
              >
                <div className="flex items-start gap-4 max-w-2xl">
                  <div className="w-10 h-10 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] flex items-center justify-center text-[#6D28D9] shrink-0 mt-0.5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-display text-lg font-extrabold text-[#18181B]">
                        {cat.name}
                      </h3>
                      <span className="rounded-full border border-zinc-300 bg-[#FAF9F7] px-2.5 py-0.5 text-[11px] font-mono font-semibold text-[#52525B]">
                        {cat.badge}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                      {cat.description}
                    </p>
                    <p className="text-[11px] font-mono text-zinc-500 pt-0.5">
                      {cat.characteristics}
                    </p>
                  </div>
                </div>

                <Link
                  to={cat.href}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#6D28D9] hover:text-[#5B21B6] shrink-0 lg:pl-6"
                >
                  <span>Explore plans</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default AxPlanCategories;
