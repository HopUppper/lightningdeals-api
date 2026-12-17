import React from 'react';
import { Link } from 'react-router-dom';
import { Zap, Sparkles, Key, Clock, LifeBuoy } from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { PricingConfigurator } from '../components/PricingConfigurator';
import { SupportWidget } from '../components/SupportWidget';
import { MERCHANT_IDENTITY } from '../config/merchant';

export const PricingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#18181B] flex flex-col font-sans antialiased selection:bg-violet-500/15 selection:text-violet-900">
      <SiteHeader />

      <main className="flex-1">
        {/* Pricing Page Introduction + 3-Step Indicator */}
        <section className="py-12 sm:py-16 border-b-2 border-[#18181B] bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-[#F5F3FF] text-[#6D28D9] border border-[#DDD6FE]">
                  <Zap className="w-3.5 h-3.5 text-[#6D28D9]" />
                  <span>Interactive Plan Configurator</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#18181B]">
                  Find the right plan for your AI workflow.
                </h1>
                <p className="text-sm sm:text-base text-[#52525B] leading-relaxed max-w-xl">
                  Choose the models you want to use, compare compatible plans and select the package that works for you.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link to="/trial" className="ax-pill-secondary px-5 py-2.5 text-xs sm:text-sm">
                  <Sparkles className="w-4 h-4 text-[#6D28D9]" />
                  <span>Free 200k Trial</span>
                </Link>
                <Link to="/models" className="ax-pill-secondary px-5 py-2.5 text-xs sm:text-sm">
                  <span>Explore Models</span>
                </Link>
              </div>
            </div>

            {/* 3-Step Indicator */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              {[
                { num: '01', label: 'Choose your models.' },
                { num: '02', label: 'Select your plan.' },
                { num: '03', label: 'Review and purchase.' },
              ].map((step) => (
                <div
                  key={step.num}
                  className="flex items-center gap-3 rounded-2xl border-2 border-[#18181B]/20 bg-[#FAF9F7] px-4 py-3 text-xs sm:text-sm"
                >
                  <span className="font-mono font-extrabold text-[#6D28D9]">{step.num}</span>
                  <span className="font-bold text-[#18181B]">{step.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive 3-Step Configurator */}
        <section className="py-10 sm:py-14 border-b-2 border-[#18181B] bg-[#FAF9F7]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <PricingConfigurator />
          </div>
        </section>

        {/* Service & Delivery Transparency */}
        <section className="py-12 sm:py-14 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="space-y-1.5">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                Service &amp; Delivery Transparency
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#18181B] tracking-tight">
                What You Receive &amp; How Each Plan Works
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] max-w-3xl">
                All plans on {MERCHANT_IDENTITY.brandName} (operated by {MERCHANT_IDENTITY.legalMerchantName}) are digital API services delivered electronically to your account—no physical shipping is involved.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-[#FAF9F7] border border-zinc-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#18181B]">
                  <Clock className="w-4 h-4 text-[#6D28D9]" />
                  <span>Plan Types &amp; Validity</span>
                </div>
                <p className="text-[#52525B] leading-relaxed">
                  <strong>Claude Max</strong> plans provide a 5-hour rolling token window for 30 or 365 days. <strong>API Credit</strong> plans provide prepaid credit balances for Claude + OpenAI. <strong>Token</strong> plans provide fixed consumable token packs for their designated model family.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF9F7] border border-zinc-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#18181B]">
                  <Key className="w-4 h-4 text-[#6D28D9]" />
                  <span>Activation &amp; Digital Delivery</span>
                </div>
                <p className="text-[#52525B] leading-relaxed">
                  Upon payment confirmation, your order is recorded and automated provisioning activates your plan and issues a dedicated API key (<code className="font-mono text-[#18181B]">ld_live_...</code>) in <strong>Dashboard → Orders &amp; Receipts</strong> and <strong>API Keys</strong>.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#FAF9F7] border border-zinc-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#18181B]">
                  <LifeBuoy className="w-4 h-4 text-[#6D28D9]" />
                  <span>Support &amp; Refund Protection</span>
                </div>
                <p className="text-[#52525B] leading-relaxed">
                  Need activation help or billing assistance? Email{' '}
                  <a href={`mailto:${MERCHANT_IDENTITY.supportEmail}`} className="text-[#6D28D9] underline font-medium">
                    {MERCHANT_IDENTITY.supportEmail}
                  </a>
                  , open a ticket in your dashboard, or review our{' '}
                  <Link to="/refund" className="text-[#6D28D9] underline font-medium">
                    Refund Policy
                  </Link>
                  .
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <SupportWidget />
    </div>
  );
};

export default PricingPage;
