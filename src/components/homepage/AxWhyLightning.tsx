import React from 'react';
import { Globe, Cpu, Layers, Activity, LayoutDashboard, LifeBuoy } from 'lucide-react';

const BENEFITS = [
  {
    title: 'Unified API access',
    desc: 'Connect once to https://lightningapi.pro using standard Anthropic Messages or OpenAI Chat Completions endpoints.',
    icon: Globe,
  },
  {
    title: 'Multiple AI model families',
    desc: 'Route requests across Claude, OpenAI, Gemini, DeepSeek, Grok, Qwen, and GLM from a single platform.',
    icon: Cpu,
  },
  {
    title: 'Flexible plan architectures',
    desc: 'Choose between 5-hour rolling windows, prepaid API credits, or consumable token packs based on your workload.',
    icon: Layers,
  },
  {
    title: 'Transparent usage monitoring',
    desc: 'Inspect request logs, token consumption, remaining rolling headroom, and credit balances in real time.',
    icon: Activity,
  },
  {
    title: 'Centralised account management',
    desc: 'Create, reveal, rotate, or revoke API keys and review complete order receipts and activation timestamps.',
    icon: LayoutDashboard,
  },
  {
    title: 'Developer integration & support',
    desc: 'Works with Claude Code CLI, Cursor, Windsurf, Python, and Node.js SDKs, backed by ticket and email support.',
    icon: LifeBuoy,
  },
];

export const AxWhyLightning: React.FC = () => {
  return (
    <section className="border-b-2 border-[#18181B] bg-[#FAF9F7] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Asymmetric Column */}
        <div className="lg:col-span-4 space-y-3 lg:sticky lg:top-24">
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18181B]">
            Built for predictable API operations.
          </h2>
          <p className="text-sm text-[#52525B] leading-relaxed">
            No proprietary SDK lock-in, no hidden auto-renewals, and direct visibility into every order and API key.
          </p>
        </div>

        {/* Right Divided Specification Rows (No repetitive card boxes) */}
        <div className="lg:col-span-8 border-t-2 border-[#18181B] divide-y divide-[#18181B]/15">
          {BENEFITS.map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.title} className="py-5 flex items-start gap-4">
                <div className="w-9 h-9 rounded-lg bg-white border border-zinc-300 flex items-center justify-center text-[#6D28D9] shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-extrabold text-[#18181B]">
                    {b.title}
                  </h3>
                  <p className="text-sm text-[#52525B] leading-relaxed">
                    {b.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default AxWhyLightning;
