import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Shield,
  Server,
  Scale,
  HelpCircle,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { SupportWidget } from '../components/SupportWidget';
import { MERCHANT_IDENTITY } from '../config/merchant';

export const DisclaimerPage: React.FC = () => {
  const lastUpdatedDate = 'December 17, 2026';

  return (
    <div className="min-h-screen bg-[#fafaf9] text-zinc-950 flex flex-col font-sans antialiased selection:bg-violet-500/10 selection:text-violet-700">
      <SiteHeader />

      <main className="flex-1 py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-10 bg-white border border-zinc-200 p-6 sm:p-10 lg:p-12 rounded-2xl sm:rounded-3xl shadow-xs">
          {/* Header */}
          <div className="border-b border-zinc-200 pb-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>SERVICE &amp; LEGAL DISCLAIMER</span>
              </span>
              <span className="text-xs font-mono text-zinc-500">Effective Date: {lastUpdatedDate}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-zinc-950 tracking-tight">
              Platform &amp; Third-Party Services Disclaimer
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Important disclosures regarding digital API services, third-party AI model infrastructure, trademarks, and customer responsibilities on <strong>{MERCHANT_IDENTITY.domain}</strong>, operated by <strong>{MERCHANT_IDENTITY.legalMerchantName}</strong>.
            </p>
          </div>

          <div className="space-y-8 text-xs sm:text-sm text-zinc-600 leading-relaxed">
            {/* 1. Nature of Digital Services */}
            <section className="space-y-3">
              <h2 className="text-sm sm:text-base font-bold text-zinc-950 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-violet-600" />
                <span>1. Digital Technology Services &amp; API Access</span>
              </h2>
              <p>
                <strong>{MERCHANT_IDENTITY.brandName}</strong> ({MERCHANT_IDENTITY.websiteUrl}), operated by <strong>{MERCHANT_IDENTITY.legalMerchantName}</strong>, provides digital technology services, API gateway routing, and developer workspace tools. All plans, credits, and token allocations sold on this platform are digital services delivered electronically through your customer account and API credentials—no physical products are sold or shipped.
              </p>
            </section>

            {/* 2. Third-Party Infrastructure & Availability */}
            <section className="space-y-3">
              <h2 className="text-sm sm:text-base font-bold text-zinc-950 flex items-center gap-2">
                <Server className="w-4 h-4 text-violet-600" />
                <span>2. Third-Party Suppliers &amp; Service Availability</span>
              </h2>
              <p>
                Certain underlying artificial intelligence models, compute endpoints, and upstream inference infrastructure accessible through LightningAPI are operated by third-party model providers and upstream suppliers. While we actively monitor gateway health and maintain routing redundancy, third-party service availability, upstream rate limits, scheduled maintenance, and model behavior changes are outside our direct control.
              </p>
            </section>

            {/* 3. Trademarks & Independence */}
            <section className="space-y-3 p-5 rounded-2xl bg-zinc-50 border border-zinc-200">
              <h2 className="text-sm sm:text-base font-bold text-zinc-950 flex items-center gap-2">
                <Shield className="w-4 h-4 text-violet-600" />
                <span>3. No Ownership of Third-Party Models or Trademarks</span>
              </h2>
              <p>
                LightningAPI operates as an independent API gateway and digital technology service provider. <strong>LightningAPI and {MERCHANT_IDENTITY.legalMerchantName} do not claim ownership of any third-party AI models, foundation weights, or trademarks.</strong>
              </p>
              <p>
                References to model names and ecosystems—including Anthropic Claude, OpenAI GPT/o-series, Google Gemini, DeepSeek, xAI Grok, Alibaba Qwen, and Zhipu GLM—are used solely to identify compatibility and supported model routing options. LightningAPI is not affiliated with, endorsed by, or sponsored by Anthropic PBC, OpenAI Inc., Google LLC, or any other third-party AI lab. All trademarks belong to their respective owners.
              </p>
            </section>

            {/* 4. Customer Usage Policy Compliance */}
            <section className="space-y-3">
              <h2 className="text-sm sm:text-base font-bold text-zinc-950 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>4. Customer Responsibility &amp; Acceptable Usage</span>
              </h2>
              <p>
                Customers are solely responsible for ensuring that their prompts, applications, automated workflows, and generated outputs comply with all applicable laws, our <Link to="/terms" className="text-violet-700 underline font-medium">Terms &amp; Conditions</Link>, and any applicable acceptable-use standards of the underlying AI models they invoke.
              </p>
            </section>

            {/* 5. AI Output Accuracy */}
            <section className="space-y-3">
              <h2 className="text-sm sm:text-base font-bold text-zinc-950 flex items-center gap-2">
                <Scale className="w-4 h-4 text-violet-600" />
                <span>5. Probabilistic AI Outputs &amp; Verification</span>
              </h2>
              <p>
                AI model completions are generated probabilistically and may contain inaccuracies, incomplete code, or unintended outputs. Outputs should not be relied upon as professional legal, medical, financial, or safety-critical advice without independent human verification.
              </p>
            </section>

            {/* 6. Contact */}
            <section className="space-y-3 border-t border-zinc-200 pt-6">
              <h2 className="text-sm sm:text-base font-bold text-zinc-950 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-violet-600" />
                <span>6. Merchant &amp; Support Contact</span>
              </h2>
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-mono space-y-1 text-zinc-600">
                <p><strong>Brand:</strong> {MERCHANT_IDENTITY.brandName} ({MERCHANT_IDENTITY.domain})</p>
                <p><strong>Legal Merchant:</strong> {MERCHANT_IDENTITY.legalMerchantName}</p>
                <p><strong>Support Email:</strong> <a href={`mailto:${MERCHANT_IDENTITY.supportEmail}`} className="text-violet-700 underline">{MERCHANT_IDENTITY.supportEmail}</a></p>
              </div>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
      <SupportWidget />
    </div>
  );
};

export default DisclaimerPage;
