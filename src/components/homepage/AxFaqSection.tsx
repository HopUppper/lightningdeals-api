import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Minus } from 'lucide-react';
import { MERCHANT_IDENTITY } from '../../config/merchant';

const FAQS = [
  {
    q: 'What is LightningAPI?',
    a: 'LightningAPI (lightningapi.pro, operated by SIDH PRAKASH JAIN) is an AI API gateway and digital technology platform that provides unified API access to multiple AI model families through standard Anthropic- and OpenAI-compatible endpoints.',
  },
  {
    q: 'What is an API key?',
    a: 'An API key (such as ld_live_...) is a unique bearer credential generated for your account upon plan activation. You pass it in your application, IDE, or CLI authorization header to authenticate requests against your active plan quota or credit balance.',
  },
  {
    q: 'Which models are supported?',
    a: 'Depending on the plan category you choose, LightningAPI supports Anthropic Claude models (Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5), OpenAI models (GPT-4o, GPT-4.5, o1, o3-mini), Google Gemini (Gemini 4 Argon, 2.5 Pro, 2.5 Flash), and open-weights models (DeepSeek V3/R1, xAI Grok, Qwen, GLM).',
  },
  {
    q: 'How do the five-hour rolling plans work?',
    a: 'Five-hour rolling plans (Claude Max) provide a fixed token allowance calculated over a continuous 300-minute rolling window for the duration of your 30-day or 365-day subscription. Tokens used more than 5 hours ago automatically replenish into your available headroom.',
  },
  {
    q: 'What is the difference between credit and token plans?',
    a: 'API Credit plans (Claude + OpenAI) allocate a prepaid credit balance that is deducted per request based on model usage rates. Token plans allocate a fixed consumable number of tokens dedicated to a specific model family (OpenAI, Claude, or Local/open-weights models).',
  },
  {
    q: 'How do I activate my API access?',
    a: 'Select a plan, sign in or register, and complete checkout. Once payment is confirmed, automated provisioning activates your subscription and issues your API key in Dashboard → Orders & Receipts and Dashboard → API Keys.',
  },
  {
    q: 'How do I monitor usage?',
    a: 'Sign in to your Customer Dashboard and open Usage & Telemetry to view live token consumption, remaining rolling headroom or credit balance, and recent request logs. You can also inspect a key directly on the Verify Key page.',
  },
  {
    q: 'What happens when my quota expires?',
    a: 'On 5-hour rolling plans, reaching your 5-hour cap pauses new requests until older usage ages past 5 hours, and access ends when the 30-day or 365-day validity period expires unless renewed. On credit or token plans, requests pause once your balance reaches zero until you purchase a new pack.',
  },
  {
    q: 'Can I use my existing API-compatible applications?',
    a: 'Yes. You can point Claude Code CLI, Cursor, Windsurf, or standard Anthropic and OpenAI Python/Node.js SDKs to https://lightningapi.pro with your LightningAPI key.',
  },
  {
    q: 'How do I contact support?',
    a: `You can email ${MERCHANT_IDENTITY.supportEmail}, open a support ticket in Dashboard → Support, or message our engineering desk via the Contact page.`,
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
