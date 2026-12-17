import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, CreditCard, Cpu, Sparkles, Server, ArrowRight } from 'lucide-react';

const PLAN_CATEGORIES = [
  {
    id: 'claude_max_rolling',
    name: 'Claude Max — 5-Hour Rolling Window',
    badge: 'Rolling Window',
    description: 'Auto-replenishing 5-hour token window for Claude Opus 5.5, Sonnet 5.5, Haiku 5.5, and Fable 5.',
    icon: Clock,
    href: '/pricing?category=claude_max_rolling',
  },
  {
    id: 'claude_openai_credits',
    name: 'Claude + OpenAI — API Credits',
    badge: 'API Credits',
    description: 'Flexible pay-as-you-go credit balance across supported Claude and OpenAI models.',
    icon: CreditCard,
    href: '/pricing?category=claude_openai_credits',
  },
  {
    id: 'openai_tokens',
    name: 'OpenAI — Token Plans',
    badge: 'Token Pack',
    description: 'Fixed token packs for GPT-4o, GPT-4.5, o1, and o3-mini.',
    icon: Cpu,
    href: '/pricing?category=openai_tokens',
  },
  {
    id: 'claude_tokens',
    name: 'Claude — Token Plans',
    badge: 'Token Pack',
    description: 'Fixed token packs for Anthropic Claude models without a rolling window.',
    icon: Sparkles,
    href: '/pricing?category=claude_tokens',
  },
  {
    id: 'local_models_tokens',
    name: 'Local Models — Token Plans',
    badge: 'Open-Weight',
    description: 'Dedicated token packs for DeepSeek V3/R1, Gemini 4 Argon, Grok, Qwen, and GLM.',
    icon: Server,
    href: '/pricing?category=local_models_tokens',
  },
];

export const AxPlanCategories: React.FC = () => {
  return (
    <section className="border-b-2 border-[#18181B] bg-[#F3F2EF] py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18181B]">
              Choose how you pay.
            </h2>
            <p className="text-sm text-[#52525B]">
              Five isolated billing options — view full pricing and packages on the Pricing page.
            </p>
          </div>
          <Link to="/pricing" className="text-sm font-bold text-[#6D28D9] hover:underline inline-flex items-center gap-1 shrink-0">
            <span>View Pricing &amp; Plans</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Clean Divided Editorial List */}
        <div className="border-t-2 border-[#18181B] divide-y divide-[#18181B]/15 bg-white rounded-2xl border-2 shadow-[4px_4px_0_0_#18181B] overflow-hidden">
          {PLAN_CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF9F7] transition-colors"
              >
                <div className="flex items-start gap-3.5 max-w-2xl">
                  <div className="w-9 h-9 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] flex items-center justify-center text-[#6D28D9] shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base sm:text-lg font-extrabold text-[#18181B]">
                        {cat.name}
                      </h3>
                      <span className="rounded-full border border-zinc-300 bg-[#FAF9F7] px-2 py-0.5 text-[11px] font-mono font-semibold text-[#52525B]">
                        {cat.badge}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#52525B]">
                      {cat.description}
                    </p>
                  </div>
                </div>

                <Link
                  to={cat.href}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#6D28D9] hover:text-[#5B21B6] shrink-0 sm:pl-4"
                >
                  <span>See pricing</span>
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
