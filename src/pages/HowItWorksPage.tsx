import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, ShieldCheck, Layers } from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { AxHowItWorks } from '../components/homepage/AxHowItWorks';
import { RollingWindowDial } from '../components/RollingWindowDial';
import { RequestSignalTrace } from '../components/RequestSignalTrace';
import { SupportWidget } from '../components/SupportWidget';
import { MERCHANT_IDENTITY } from '../config/merchant';

const DELIVERY_STEPS = [
  {
    num: '01',
    title: 'Select a Digital Plan',
    desc: 'Choose between Claude Max 5-hour rolling plans, Claude + OpenAI API credit plans, or consumable token packs.',
    tag: 'Plan Selection',
  },
  {
    num: '02',
    title: 'Complete Checkout',
    desc: 'Complete your order and receive a unique Order ID recorded in your account ledger.',
    tag: 'Order Recorded',
  },
  {
    num: '03',
    title: 'Activation & Key Delivery',
    desc: 'Your plan is provisioned and your API key is issued directly inside Dashboard → API Keys & Orders.',
    tag: 'Electronic Delivery',
  },
  {
    num: '04',
    title: 'Monitor Usage & Support',
    desc: `Track live token/credit usage, validity dates, and order receipts in your dashboard, or contact ${MERCHANT_IDENTITY.supportEmail} anytime.`,
    tag: 'Live Telemetry',
  },
];

export const HowItWorksPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#18181B] flex flex-col font-sans antialiased selection:bg-violet-500/15 selection:text-violet-900">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero — Matches Homepage & /models */}
        <section className="border-b-2 border-[#18181B] ax-bg-grid py-10 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.06] tracking-tight text-[#18181B]">
                How LightningAPI Works
              </h1>
              <p className="text-sm sm:text-base text-[#52525B] leading-relaxed max-w-xl">
                Point your SDK or coding tool to{' '}
                <code className="font-mono text-xs sm:text-sm font-bold text-[#6D28D9] bg-white border border-zinc-300 px-2 py-0.5 rounded-lg">
                  https://lightningapi.pro
                </code>{' '}
                and access leading AI models through a single unified gateway.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs font-medium text-[#52525B]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  100% Digital Service Delivery
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#6D28D9]" />
                  Anthropic &amp; OpenAI SDK Compatible
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/pricing" className="ax-pill-accent px-6 py-3 text-sm">
                <span>Explore Plans</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/docs" className="ax-pill-secondary px-5 py-3 text-sm">
                <BookOpen className="w-4 h-4" />
                <span>View Documentation</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Digital Service Delivery — Homepage Editorial List Style */}
        <section className="py-12 sm:py-16 border-b-2 border-[#18181B] bg-[#F3F2EF]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#18181B]">
                From Checkout to Active API Access
              </h2>
              <p className="text-sm text-[#52525B] leading-relaxed">
                All plans on <strong>{MERCHANT_IDENTITY.brandName}</strong> ({MERCHANT_IDENTITY.domain}, operated by{' '}
                <strong>{MERCHANT_IDENTITY.legalMerchantName}</strong>) are 100% digital technology services delivered electronically—no physical goods are shipped.
              </p>
            </div>

            <div className="rounded-2xl border-2 border-[#18181B] bg-white shadow-[4px_4px_0_0_#18181B] divide-y divide-[#18181B]/12 overflow-hidden">
              {DELIVERY_STEPS.map((item) => (
                <div
                  key={item.num}
                  className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF9F7] transition-colors"
                >
                  <div className="flex items-start gap-4 max-w-2xl">
                    <span className="font-display text-xl sm:text-2xl font-extrabold text-[#6D28D9] tabular-nums shrink-0 leading-none mt-0.5">
                      {item.num}
                    </span>
                    <div className="space-y-1">
                      <h3 className="font-display text-base sm:text-lg font-extrabold text-[#18181B]">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <span className="self-start sm:self-center shrink-0 rounded-full border border-zinc-300 bg-[#FAF9F7] px-3 py-1 text-[11px] font-mono font-semibold text-[#52525B]">
                    {item.tag}
                  </span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border-2 border-[#18181B] bg-white p-4 sm:p-5 shadow-[4px_4px_0_0_#18181B] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs sm:text-sm text-[#52525B]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Every order includes a verifiable record in <strong>Dashboard → Orders</strong> showing Order ID, payment status, activation timestamp, and subscription validity.{' '}
                  <Link to="/contact" className="text-[#6D28D9] font-bold hover:underline">
                    Contact Support →
                  </Link>
                </span>
              </div>
              <Link to="/check-key" className="ax-pill-secondary px-4 py-2 text-xs shrink-0">
                <span>Check Key Status</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Interactive Gateway Playground: 5H Rolling Dial + Signal Trace */}
        <section className="py-12 sm:py-16 border-b-2 border-[#18181B] bg-[#FAF9F7]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#18181B]">
                See It in Motion
              </h2>
              <p className="text-sm text-[#52525B] leading-relaxed">
                Explore how 5-hour rolling windows replenish over time and how each request travels through the gateway.
              </p>
            </div>
            <RollingWindowDial />
            <RequestSignalTrace />
          </div>
        </section>

        {/* Integration Flow — Same Section as Homepage */}
        <AxHowItWorks />
      </main>

      <SiteFooter />
      <SupportWidget />
    </div>
  );
};

export default HowItWorksPage;
