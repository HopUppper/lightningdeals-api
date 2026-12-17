import React from 'react';
import { ElectricNavbar } from '../components/ElectricNavbar';
import { ElectricFooter } from '../components/ElectricFooter';
import { HowItWorksSection } from '../components/HowItWorksSection';
import { ElectricDeveloperStudio } from '../components/ElectricDeveloperStudio';
import { PromotionalOfferBanner } from '../components/PromotionalOfferBanner';
import { PromotionalOfferModal } from '../components/PromotionalOfferModal';
import { SupportWidget } from '../components/SupportWidget';
import { Link } from 'react-router-dom';
import { Zap, Terminal, ShieldCheck, ArrowRight, BookOpen, CheckCircle2, CreditCard, Key, Activity, LifeBuoy, PackageCheck } from 'lucide-react';
import { MERCHANT_IDENTITY } from '../config/merchant';

export const HowItWorksPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#fbf9f5] text-[#1c1917] flex flex-col font-sans antialiased selection:bg-[#6d28d9]/10 selection:text-[#6d28d9]">
      <PromotionalOfferBanner />
      <ElectricNavbar />
      <PromotionalOfferModal />

      <main className="flex-1">
        {/* Editorial Header */}
        <section className="py-14 sm:py-18 border-b border-[#e7e5e4] bg-white">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium uppercase tracking-wider bg-[#ecfdf5] text-[#047857] border border-[#a7f3d0]">
                <Zap className="w-3 h-3 text-[#059669]" />
                <span>Zero-Friction Gateway</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1c1917]">
                How LightningAPI Works
              </h1>
              <p className="text-sm text-[#57534e] leading-relaxed max-w-xl">
                Replace your base API endpoint with <span className="font-mono text-[#1c1917] bg-[#f5f2eb] px-1.5 py-0.5 rounded">https://lightningapi.pro</span>. Stream frontier Claude Opus & Sonnet with high RPM, dynamic token pooling, and sub-50ms latency.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/trial" className="px-5 py-2.5 rounded-xl bg-[#6d28d9] hover:bg-[#581c87] text-white text-xs font-semibold shadow-plum transition-all inline-flex items-center gap-1.5">
                <span>Claim Free 200k Key</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link to="/docs" className="px-4 py-2.5 rounded-xl bg-white border border-[#e7e5e4] hover:bg-[#f5f2eb] text-[#1c1917] text-xs font-medium transition-colors shadow-xs inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#78716c]" />
                <span>View Documentation</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Service Delivery & Customer Journey Transparency */}
        <section className="py-14 sm:py-16 border-b border-[#e7e5e4] bg-[#fbf9f5]">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 space-y-8">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-medium uppercase tracking-wider bg-[#f5f3ff] text-[#6d28d9] border border-[#ddd6fe]">
                <PackageCheck className="w-3 h-3 text-[#6d28d9]" />
                <span>Digital Service Delivery</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1c1917]">
                From Checkout to Active API Access
              </h2>
              <p className="text-xs sm:text-sm text-[#57534e] leading-relaxed">
                All plans on <strong>{MERCHANT_IDENTITY.brandName}</strong> ({MERCHANT_IDENTITY.domain}, operated by <strong>{MERCHANT_IDENTITY.legalMerchantName}</strong>) are <strong>100% digital technology services</strong> delivered electronically—no physical goods are shipped.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  step: '01',
                  title: 'Select a Digital Plan',
                  desc: 'Choose between Claude Max 5-hour rolling plans, Claude + OpenAI API credit plans, or consumable token packs.',
                  icon: Zap,
                },
                {
                  step: '02',
                  title: 'Complete Payment',
                  desc: 'Pay securely via our integrated payment gateway (UPI, cards, netbanking) and your order is recorded with a unique Order ID.',
                  icon: CreditCard,
                },
                {
                  step: '03',
                  title: 'Activation & Key Delivery',
                  desc: 'Automated provisioning activates your plan and issues your API key directly in Dashboard → Orders & API Keys (with retry & support review if delayed).',
                  icon: Key,
                },
                {
                  step: '04',
                  title: 'Monitor Usage & Support',
                  desc: 'Track live token/credit usage, validity dates, and order receipts in your dashboard, or contact support@lightningapi.pro anytime.',
                  icon: Activity,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="p-5 rounded-2xl bg-white border border-[#e7e5e4] space-y-2.5 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <div className="w-8 h-8 rounded-xl bg-[#f5f3ff] border border-[#ddd6fe] flex items-center justify-center text-[#6d28d9]">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[11px] font-mono font-bold text-[#78716c]">STEP {item.step}</span>
                    </div>
                    <h3 className="text-sm font-bold text-[#1c1917]">{item.title}</h3>
                    <p className="text-xs text-[#57534e] leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#e7e5e4] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[#57534e]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Every order includes a verifiable record in <strong>Dashboard → Orders &amp; Receipts</strong> showing Order ID, payment status, activation status, activation timestamp, and subscription validity. Need help? <Link to="/contact" className="text-[#6d28d9] font-semibold underline">Contact Support</Link>.
                </span>
              </div>
              <Link to="/pricing" className="shrink-0 px-4 py-2 rounded-xl bg-[#6d28d9] text-white font-semibold hover:bg-[#581c87] transition-colors inline-flex items-center gap-1.5">
                <span>View Plans</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* Integration Steps */}
        <HowItWorksSection />

        {/* Developer Studio (SDK Configs & Code Examples) */}
        <ElectricDeveloperStudio />
      </main>

      <ElectricFooter />
      <SupportWidget />
    </div>
  );
};

export default HowItWorksPage;
