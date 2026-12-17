import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus } from 'lucide-react';
import { MERCHANT_IDENTITY } from '../../config/merchant';

const FAQS = [
  {
    q: 'What is LightningAPI?',
    a: 'LightningAPI (lightningapi.pro, operated by SIDH PRAKASH JAIN) provides unified Anthropic- and OpenAI-compatible API access through one gateway.',
  },
  {
    q: 'Which models are supported?',
    a: 'Depending on your plan: Claude Opus/Sonnet/Haiku/Fable, OpenAI GPT-4o/4.5/o1/o3-mini, Gemini 4 Argon, DeepSeek V3/R1, Grok, Qwen, and GLM.',
  },
  {
    q: 'How do 5-hour rolling plans vs credit/token plans work?',
    a: '5-hour rolling plans refresh your token allowance on a sliding 5-hour window. Credit and token plans deduct from a fixed balance or token pack as you use them.',
  },
  {
    q: 'How do I activate and monitor my key?',
    a: 'After checkout, your API key is provisioned in Dashboard → API Keys. Track live usage in Dashboard → Usage or on the Verify Key page.',
  },
  {
    q: 'Can I use Claude Code, Codex, Cursor, or Python/Node SDKs?',
    a: 'Yes. Point any OpenAI-compatible tool to https://lightningapi.pro/v1 or Anthropic-native tool to https://lightningapi.pro.',
  },
  {
    q: 'How do I contact support?',
    a: `Email ${MERCHANT_IDENTITY.supportEmail} or open a ticket in Dashboard → Support.`,
  },
];

export const AxFaqSection: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="bg-[#FAF9F7] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Column */}
        <div className="lg:col-span-4 space-y-4">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
            FAQ
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18181B]">
            Questions, answered.
          </h2>
          <p className="text-sm text-[#52525B] leading-relaxed">
            Clear answers on API keys, rolling windows, credit vs. token plans, and digital delivery.
          </p>
          <div className="pt-1">
            <Link to="/contact" className="text-sm font-bold text-[#6D28D9] underline hover:text-[#5B21B6]">
              Still have a question? Contact Support →
            </Link>
          </div>
        </div>

        {/* Right Column: AX-style Accordion Card */}
        <div className="lg:col-span-8 rounded-3xl border-2 border-[#18181B] bg-white px-5 sm:px-7 divide-y-2 divide-[#18181B]/10 shadow-[6px_6px_0_0_#18181B]">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q} className="py-4 sm:py-5">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer group"
                >
                  <span className="font-display text-base sm:text-lg font-extrabold text-[#18181B] group-hover:text-[#6D28D9] transition-colors">
                    {item.q}
                  </span>
                  <span className="shrink-0 w-7 h-7 rounded-full border border-zinc-200 bg-[#FAF9F7] flex items-center justify-center text-[#6D28D9]">
                    {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </span>
                </button>
                {isOpen && (
                  <p className="mt-3 text-xs sm:text-sm text-[#52525B] leading-relaxed pr-8">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default AxFaqSection;
