import React from 'react';
import { Globe, Cpu, Layers, Activity, LayoutDashboard, LifeBuoy } from 'lucide-react';

const BENEFITS = [
  {
    title: 'Unified API Access',
    desc: 'Connect once to https://lightningapi.pro using standard Anthropic Messages or OpenAI Chat Completions endpoints.',
    icon: Globe,
  },
  {
    title: 'Multiple AI Model Families',
    desc: 'Route requests across Claude, OpenAI, Gemini, DeepSeek, Grok, Qwen, and GLM from a single platform.',
    icon: Cpu,
  },
  {
    title: 'Flexible Plan Architectures',
    desc: 'Choose between 5-hour rolling windows, prepaid API credits, or consumable token packs based on your workload.',
    icon: Layers,
  },
  {
    title: 'Transparent Usage Monitoring',
    desc: 'Inspect request logs, token consumption, remaining rolling headroom, and credit balances in real time.',
    icon: Activity,
  },
  {
    title: 'Centralised Account Management',
    desc: 'Create, reveal, rotate, or revoke API keys and review complete order receipts and activation timestamps.',
    icon: LayoutDashboard,
  },
  {
    title: 'Developer Integration & Support',
    desc: 'Works with Claude Code CLI, Cursor, Windsurf, Python, and Node.js SDKs, backed by ticket and email support.',
    icon: LifeBuoy,
  },
];

export const AxWhyLightning: React.FC = () => {
  return (
    <section className="border-b-2 border-[#18181B] bg-[#FAF9F7] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        <div className="space-y-2 max-w-2xl">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
            Why LightningAPI
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#18181B]">
            Built for clean, predictable API operations.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {BENEFITS.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="rounded-2xl border-2 border-[#18181B]/80 bg-white p-6 space-y-3 shadow-[3px_3px_0_0_#18181B]"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] flex items-center justify-center text-[#6D28D9]">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-extrabold text-[#18181B]">
                  {b.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                  {b.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default AxWhyLightning;
