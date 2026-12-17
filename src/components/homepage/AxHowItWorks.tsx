import React from 'react';
import { Link } from 'react-router-dom';
import { Zap, CreditCard, Key, Terminal, ArrowRight } from 'lucide-react';

const STEPS = [
  {
    num: '01',
    title: 'Choose Your Plan',
    desc: 'Select a Claude Max 5-hour rolling plan, Claude + OpenAI API credit plan, or consumable token pack.',
    icon: Zap,
  },
  {
    num: '02',
    title: 'Complete Your Payment',
    desc: 'Checkout securely via our payment gateway. Your order is recorded immediately with a unique Order ID.',
    icon: CreditCard,
  },
  {
    num: '03',
    title: 'Receive Your API Credentials',
    desc: 'Automated provisioning activates your subscription and delivers your API key in Dashboard → Orders & API Keys.',
    icon: Key,
  },
  {
    num: '04',
    title: 'Integrate and Start Building',
    desc: 'Point your existing Anthropic or OpenAI SDK, Claude Code CLI, or Cursor to https://lightningapi.pro and monitor usage live.',
    icon: Terminal,
  },
];

export const AxHowItWorks: React.FC = () => {
  return (
    <section className="border-b-2 border-[#18181B] bg-[#F3F2EF] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
              How It Works
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#18181B]">
              From plan selection to live API requests.
            </h2>
          </div>
          <Link to="/how-it-works" className="text-sm font-bold text-[#6D28D9] hover:underline inline-flex items-center gap-1 shrink-0">
            <span>Full Delivery Guide</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="rounded-2xl border-2 border-[#18181B] bg-white p-5 shadow-[4px_4px_0_0_#18181B] flex flex-col justify-between space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-extrabold text-[#6D28D9]">
                    {step.num}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[#FAF9F7] border border-zinc-200 flex items-center justify-center text-[#18181B]">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-extrabold text-[#18181B] leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                    {step.desc}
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

export default AxHowItWorks;
