import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, CreditCard, Cpu, Sparkles, Server, ArrowRight } from 'lucide-react';

const PLAN_CATEGORIES = [
  {
    id: 'claude_max_rolling',
    name: 'Claude Max — Five-Hour Rolling Window',
    badge: 'Rolling Window',
    description: 'Continuous 5-hour rolling token allowance for Claude Opus 5.5, Sonnet 5.5, Haiku 5.5, and Fable 5.',
    characteristics: ['30-day or 365-day fixed validity', 'Auto-replenishing 5-hour window', 'Claude Code CLI & IDE ready'],
    icon: Clock,
    href: '/pricing?category=claude_max_rolling',
  },
  {
    id: 'claude_openai_credits',
    name: 'Claude + OpenAI — API Credit Plans',
    badge: 'API Credits',
    description: 'Prepaid Rupee-denominated API credit balances for flexible inference across supported Claude and OpenAI models.',
    characteristics: ['Unified Claude & OpenAI access', 'Pay-as-you-use credit deduction', 'Single API key & dashboard'],
    icon: CreditCard,
    href: '/pricing?category=claude_openai_credits',
  },
  {
    id: 'openai_tokens',
    name: 'OpenAI — Token Plans',
    badge: 'Token Pack',
    description: 'Consumable token allocations dedicated to OpenAI GPT-4o, GPT-4.5, o1, and o3-mini models.',
    characteristics: ['Fixed consumable token quota', 'OpenAI SDK compatible (/v1)', 'Transparent token tracking'],
    icon: Cpu,
    href: '/pricing?category=openai_tokens',
  },
  {
    id: 'claude_tokens',
    name: 'Claude — Token Plans',
    badge: 'Token Pack',
    description: 'Consumable token allocations for Anthropic Claude models without a fixed rolling window.',
    characteristics: ['Fixed consumable token quota', 'Anthropic /v1/messages ready', 'Real-time usage analytics'],
    icon: Sparkles,
    href: '/pricing?category=claude_tokens',
  },
  {
    id: 'local_models_tokens',
    name: 'Local Models — Token Plans',
    badge: 'Open-Weights',
    description: 'Consumable token packs for DeepSeek V3/R1, Gemini 4 Argon, xAI Grok, Alibaba Qwen, and Zhipu GLM.',
    characteristics: ['Multi-lab & open-weights models', 'High-throughput inference', 'Unified OpenAI-compatible API'],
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
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
              Five Distinct Plan Architectures
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#18181B]">
              Choose how you consume AI capacity.
            </h2>
          </div>
          <p className="text-sm text-[#52525B] max-w-md">
            Each architecture is purpose-built for a specific workload—from daily coding assistants to pay-as-you-go API credits and token packs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {PLAN_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <div key={cat.id} className="ax-card p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#F5F3FF] border-2 border-[#18181B] shadow-[2px_2px_0_0_#18181B] flex items-center justify-center text-[#6D28D9] shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="rounded-full border border-[#18181B]/30 bg-[#FAF9F7] px-2.5 py-0.5 text-[11px] font-mono font-bold text-[#18181B]">
                      {cat.badge}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg font-extrabold text-[#18181B] leading-snug">
                      {cat.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                      {cat.description}
                    </p>
                  </div>

                  <ul className="space-y-1.5 pt-1 text-xs text-[#52525B]">
                    {cat.characteristics.map((c) => (
                      <li key={c} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#6D28D9] shrink-0" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t-2 border-dashed border-[#18181B]/20">
                  <Link
                    to={cat.href}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#6D28D9] hover:text-[#5B21B6] transition-colors"
                  >
                    <span>Explore available plans</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default AxPlanCategories;
