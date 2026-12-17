import React from 'react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { ElectricCapacitySection } from '../components/ElectricCapacitySection';
import { ElectricReservoirSimulator } from '../components/ElectricReservoirSimulator';
import { ElectricFaqSection } from '../components/ElectricFaqSection';
import { ElectricFinalCta } from '../components/ElectricFinalCta';
import { PromotionalOfferBanner } from '../components/PromotionalOfferBanner';
import { PromotionalOfferModal } from '../components/PromotionalOfferModal';
import { SupportWidget } from '../components/SupportWidget';
import { Link } from 'react-router-dom';
import { Zap, Sparkles, ShieldCheck, Key, Clock, LifeBuoy } from 'lucide-react';
import { MERCHANT_IDENTITY } from '../config/merchant';

export const PricingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#fafaf9] text-zinc-950 flex flex-col font-sans antialiased selection:bg-violet-500/10 selection:text-violet-700">
      <PromotionalOfferBanner />
      <SiteHeader />
      <PromotionalOfferModal />

      <main className="flex-1">
        {/* Editorial Header */}
        <section className="py-14 sm:py-18 border-b border-zinc-200 bg-white">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium uppercase tracking-wider bg-violet-50 text-violet-700 border border-violet-200">
                <Zap className="w-3 h-3 text-violet-600" />
                <span>Dedicated Token Capacity</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-950">
                Plans &amp; Capacity Architecture
              </h1>
              <p className="text-sm text-zinc-600 leading-relaxed max-w-xl">
                Choose your AI model family (Claude, OpenAI, or Local Models), then select your billing architecture: continuous 5-hour rolling pool refills (Claude &amp; OpenAI), wholesale usage credits with 7x purchasing value, or fixed consumable token packs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/trial" className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-xs transition-all inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Claim Free 200k Trial</span>
              </Link>
              <Link to="/request-quote" className="px-4 py-2.5 rounded-xl bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-900 text-xs font-medium transition-colors shadow-2xs inline-flex items-center gap-1.5">
                <span>Enterprise Custom Quote</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Real-time Dynamic Capacity Plans Section */}
        <ElectricCapacitySection />

        {/* Service & Plan Transparency (Digital Delivery & Billing Clarity) */}
        <section className="py-12 sm:py-14 bg-white border-b border-zinc-200">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 space-y-6">
            <div className="space-y-1.5">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-violet-700">
                Service &amp; Delivery Transparency
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-zinc-950 tracking-tight">
                What You Receive &amp; How Each Plan Works
              </h2>
              <p className="text-xs sm:text-sm text-zinc-600 max-w-3xl">
                All plans on {MERCHANT_IDENTITY.brandName} (operated by {MERCHANT_IDENTITY.legalMerchantName}) are digital API services delivered electronically to your account—no physical shipping is involved.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-zinc-950">
                  <Clock className="w-4 h-4 text-violet-600" />
                  <span>Plan Types &amp; Validity</span>
                </div>
                <p className="text-zinc-600 leading-relaxed">
                  <strong>Claude Max</strong> plans provide a 5-hour rolling token window for 30 or 365 days. <strong>Claude + OpenAI Credit</strong> plans provide prepaid API credit balances. <strong>OpenAI, Claude &amp; Local Model Token</strong> plans provide fixed consumable token packs. Applicable RPM rate limits and validity are shown on each plan card.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-zinc-950">
                  <Key className="w-4 h-4 text-violet-600" />
                  <span>Activation &amp; Digital Delivery</span>
                </div>
                <p className="text-zinc-600 leading-relaxed">
                  Upon payment confirmation, your order is recorded and automated provisioning activates your plan and issues a dedicated API key (<code className="font-mono text-zinc-900">ld_live_...</code>) in <strong>Dashboard → Orders &amp; Receipts</strong> and <strong>API Keys</strong>.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-zinc-950">
                  <LifeBuoy className="w-4 h-4 text-violet-600" />
                  <span>Support &amp; Refund Protection</span>
                </div>
                <p className="text-zinc-600 leading-relaxed">
                  Need activation help or billing assistance? Email <a href={`mailto:${MERCHANT_IDENTITY.supportEmail}`} className="text-violet-700 underline font-medium">{MERCHANT_IDENTITY.supportEmail}</a>, open a ticket in your dashboard, or review our <Link to="/refund" className="text-violet-700 underline font-medium">Refund Policy</Link> and <Link to="/how-it-works" className="text-violet-700 underline font-medium">Delivery Guide</Link>.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Token Reservoir Simulator */}
        <ElectricReservoirSimulator />

        {/* Capacity & Billing FAQs */}
        <ElectricFaqSection />

        {/* Final Conversion CTA */}
        <ElectricFinalCta />
      </main>

      <SiteFooter />
      <SupportWidget />
    </div>
  );
};

export default PricingPage;