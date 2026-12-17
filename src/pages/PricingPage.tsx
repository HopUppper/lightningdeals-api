import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Key, LifeBuoy } from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { PricingConfigurator } from '../components/PricingConfigurator';
import { SupportWidget } from '../components/SupportWidget';
import { MERCHANT_IDENTITY } from '../config/merchant';

export const PricingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F8F8FA] text-[#18181B] flex flex-col font-sans antialiased selection:bg-violet-500/15 selection:text-violet-900">
      <SiteHeader />

      <main className="flex-1">
        {/* Clean Editorial Intro + Interactive Configurator */}
        <section className="py-10 sm:py-14">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl space-y-3">
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06] text-[#18181B]">
                Tell us what you run.
                <br />
                We&apos;ll show the right plan.
              </h1>
              <p className="text-sm sm:text-base text-[#52525B] leading-relaxed">
                Pick your models and a plan size. The exact total shows before you pay. Nothing auto-renews.
              </p>
            </div>

            <PricingConfigurator />
          </div>
        </section>

        {/* Service & Delivery Transparency */}
        <section className="py-12 border-t border-zinc-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
            <div className="space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#18181B] tracking-tight">
                What you receive &amp; how each plan works
              </h2>
              <p className="text-xs sm:text-sm text-[#52525B] max-w-3xl">
                All plans on {MERCHANT_IDENTITY.brandName} (operated by {MERCHANT_IDENTITY.legalMerchantName}) are digital API services delivered electronically to your account—no physical shipping is involved.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
              <div className="p-4 rounded-xl bg-[#F8F8FA] border border-zinc-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#18181B]">
                  <Clock className="w-4 h-4 text-[#6D28D9]" />
                  <span>Plan Types &amp; Validity</span>
                </div>
                <p className="text-[#52525B] leading-relaxed">
                  <strong>Claude Max</strong> plans provide a 5-hour rolling token window for 30 or 365 days. <strong>API Credit</strong> plans provide prepaid credit balances for Claude + OpenAI. <strong>Token</strong> plans provide fixed consumable token packs for their designated model family.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F8FA] border border-zinc-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#18181B]">
                  <Key className="w-4 h-4 text-[#6D28D9]" />
                  <span>Activation &amp; Digital Delivery</span>
                </div>
                <p className="text-[#52525B] leading-relaxed">
                  Upon payment confirmation, your order is recorded and automated provisioning activates your plan and issues a dedicated API key (<code className="font-mono text-[#18181B]">ld_live_...</code>) in <strong>Dashboard → Orders &amp; Receipts</strong> and <strong>API Keys</strong>.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8F8FA] border border-zinc-200 space-y-2">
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
