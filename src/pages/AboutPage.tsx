import React from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Zap,
  Server,
  Key,
  ShieldCheck,
  Globe,
  Mail,
  ArrowRight,
  Layers,
  CheckCircle2,
  LifeBuoy,
} from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { SupportWidget } from '../components/SupportWidget';
import { MERCHANT_IDENTITY } from '../config/merchant';

export const AboutPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#fafaf9] text-zinc-950 flex flex-col font-sans antialiased selection:bg-violet-500/10 selection:text-violet-700">
      <SiteHeader />

      <main className="flex-1 py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-10 bg-white border border-zinc-200 p-6 sm:p-10 lg:p-12 rounded-2xl sm:rounded-3xl shadow-xs">
          {/* Header */}
          <div className="border-b border-zinc-200 pb-6 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider text-violet-700 bg-violet-50 border border-violet-200">
              <Building2 className="w-3.5 h-3.5 text-violet-600" />
              <span>About LightningAPI</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-zinc-950 tracking-tight">
              AI API Gateway &amp; Digital Technology Services
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              LightningAPI (<code className="font-mono text-zinc-900">https://lightningapi.pro</code>) is a digital AI API gateway and developer technology platform operated by <strong>{MERCHANT_IDENTITY.legalMerchantName}</strong>.
            </p>
          </div>

          {/* Merchant Identity Card */}
          <section className="p-5 sm:p-6 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-3">
            <h2 className="text-sm sm:text-base font-bold text-zinc-950 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-violet-600" />
              <span>Merchant &amp; Business Identity</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-zinc-700">
              <div className="p-3 rounded-xl bg-white border border-zinc-200/80">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">Brand Name</span>
                <span className="font-bold text-zinc-950">{MERCHANT_IDENTITY.brandName}</span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-zinc-200/80">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">Legal Merchant Name</span>
                <span className="font-bold text-zinc-950">{MERCHANT_IDENTITY.legalMerchantName}</span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-zinc-200/80">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">Business Category</span>
                <span className="font-medium text-zinc-900">{MERCHANT_IDENTITY.businessDescription}</span>
              </div>
              <div className="p-3 rounded-xl bg-white border border-zinc-200/80">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">Official Website &amp; Support</span>
                <div className="flex flex-col gap-0.5 mt-0.5">
                  <a href={MERCHANT_IDENTITY.websiteUrl} className="text-violet-700 font-medium hover:underline inline-flex items-center gap-1">
                    <Globe className="w-3 h-3" /> {MERCHANT_IDENTITY.domain}
                  </a>
                  <a href={`mailto:${MERCHANT_IDENTITY.supportEmail}`} className="text-violet-700 font-medium hover:underline inline-flex items-center gap-1">
                    <Mail className="w-3 h-3" /> {MERCHANT_IDENTITY.supportEmail}
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* What LightningAPI Offers */}
          <section className="space-y-3 text-xs sm:text-sm text-zinc-600 leading-relaxed">
            <h2 className="text-base sm:text-lg font-bold text-zinc-950 flex items-center gap-2">
              <Zap className="w-4 h-4 text-violet-600" />
              <span>What LightningAPI Offers</span>
            </h2>
            <p>
              LightningAPI provides developers, engineers, and software teams with unified digital access to AI-related API services and technology infrastructure. Instead of managing fragmented SDKs and separate billing accounts across multiple AI providers, customers connect to a single gateway endpoint (<code className="font-mono text-zinc-900">https://lightningapi.pro</code>) compatible with standard Anthropic Messages and OpenAI Chat Completions protocols.
            </p>
            <p>
              Alongside raw API access, our platform includes the <strong>Customer Control Dashboard</strong> for API key management, real-time token and credit telemetry, order history, and the <strong>Orbit</strong> web workspace for interactive multi-model chat, research, document generation, and code workflows.
            </p>
          </section>

          {/* How Our AI API Gateway & Service Categories Work */}
          <section className="space-y-4 text-xs sm:text-sm text-zinc-600 leading-relaxed">
            <h2 className="text-base sm:text-lg font-bold text-zinc-950 flex items-center gap-2">
              <Layers className="w-4 h-4 text-violet-600" />
              <span>Digital Service Categories</span>
            </h2>
            <p>
              All products sold on LightningAPI are 100% digital technology services—no physical goods are shipped. We offer five transparent service categories tailored to different engineering workloads:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1">
                <p className="font-bold text-zinc-950">1. Claude Max — 5-Hour Rolling-Window Plans</p>
                <p className="text-zinc-600">Fixed-duration subscriptions providing a continuous 5-hour rolling token allowance for supported Anthropic Claude models.</p>
              </div>
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1">
                <p className="font-bold text-zinc-950">2. Claude + OpenAI — API Credit Plans</p>
                <p className="text-zinc-600">Prepaid API credit balances denominated for flexible pay-as-you-go inference across supported Claude and OpenAI models.</p>
              </div>
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1">
                <p className="font-bold text-zinc-950">3. OpenAI — Token Plans</p>
                <p className="text-zinc-600">Consumable token allocations dedicated to supported OpenAI model families.</p>
              </div>
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1">
                <p className="font-bold text-zinc-950">4. Claude — Token Plans</p>
                <p className="text-zinc-600">Consumable token allocations dedicated to supported Anthropic Claude model families.</p>
              </div>
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-1 sm:col-span-2">
                <p className="font-bold text-zinc-950">5. Local &amp; Open-Weights Models — Token Plans</p>
                <p className="text-zinc-600">Consumable token allocations for supported open-weights and multi-lab models such as DeepSeek, Gemini, Grok, Qwen, and GLM.</p>
              </div>
            </div>
          </section>

          {/* API Access & Digital Service Delivery */}
          <section className="space-y-3 text-xs sm:text-sm text-zinc-600 leading-relaxed">
            <h2 className="text-base sm:text-lg font-bold text-zinc-950 flex items-center gap-2">
              <Key className="w-4 h-4 text-violet-600" />
              <span>API Access &amp; Digital Service Delivery</span>
            </h2>
            <p>
              When a customer selects a plan and completes payment through our integrated payment gateway, the order is recorded in our database with a unique Order ID. Automated fulfillment provisions a dedicated API key credential (<code className="font-mono text-zinc-900">ld_live_...</code>) and activates the corresponding subscription or token/credit balance directly in the customer&apos;s account.
            </p>
            <ul className="space-y-2 text-xs text-zinc-600 pt-1">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Dashboard Delivery:</strong> Provisioned API keys, order receipts, activation timestamps, and subscription validity are immediately accessible under <strong>Dashboard → Orders &amp; Receipts</strong> and <strong>Dashboard → API Keys</strong>.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Usage &amp; Telemetry:</strong> Customers can monitor live token consumption, remaining rolling headroom, and request logs in real time.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>IDE &amp; SDK Compatibility:</strong> Keys work directly with Claude Code CLI, Cursor, Windsurf, standard Python/Node.js SDKs, and cURL.</span>
              </li>
            </ul>
          </section>

          {/* Support & Next Steps */}
          <section className="border-t border-zinc-200 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 text-xs text-zinc-600">
              <p className="font-bold text-zinc-950 flex items-center gap-1.5">
                <LifeBuoy className="w-4 h-4 text-violet-600" />
                <span>Need assistance or verification details?</span>
              </p>
              <p>
                Email us at <a href={`mailto:${MERCHANT_IDENTITY.supportEmail}`} className="text-violet-700 font-medium underline">{MERCHANT_IDENTITY.supportEmail}</a> or visit our Contact page.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/how-it-works"
                className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-xs font-semibold transition-colors"
              >
                Service Delivery Guide
              </Link>
              <Link
                to="/contact"
                className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
              >
                <span>Contact Us</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
      <SupportWidget />
    </div>
  );
};

export default AboutPage;
