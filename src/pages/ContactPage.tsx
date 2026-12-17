import React from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  MessageSquare,
  LifeBuoy,
  Building2,
  Globe,
  ArrowRight,
  Ticket,
  Clock,
} from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { SupportWidget } from '../components/SupportWidget';
import { MERCHANT_IDENTITY } from '../config/merchant';

export const ContactPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#fafaf9] text-zinc-950 flex flex-col font-sans antialiased selection:bg-violet-500/10 selection:text-violet-700">
      <SiteHeader />

      <main className="flex-1 py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-10 bg-white border border-zinc-200 p-6 sm:p-10 lg:p-12 rounded-2xl sm:rounded-3xl shadow-xs">
          {/* Header */}
          <div className="border-b border-zinc-200 pb-6 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider text-violet-700 bg-violet-50 border border-violet-200">
              <LifeBuoy className="w-3.5 h-3.5 text-violet-600" />
              <span>Customer Support &amp; Inquiries</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-zinc-950 tracking-tight">
              Contact LightningAPI
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
              Reach our support desk for billing, order activation, API key provisioning, refund requests, or technical assistance.
            </p>
          </div>

          {/* Merchant & Official Identity */}
          <section className="p-5 sm:p-6 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-4">
            <h2 className="text-sm sm:text-base font-bold text-zinc-950 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-violet-600" />
              <span>Merchant &amp; Official Business Details</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-white border border-zinc-200/80 space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">Brand</span>
                <span className="font-bold text-zinc-950">{MERCHANT_IDENTITY.brandName}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-zinc-200/80 space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">Legal Merchant Name</span>
                <span className="font-bold text-zinc-950">{MERCHANT_IDENTITY.legalMerchantName}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-zinc-200/80 space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">Official Website</span>
                <a
                  href={MERCHANT_IDENTITY.websiteUrl}
                  className="font-medium text-violet-700 hover:underline inline-flex items-center gap-1"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{MERCHANT_IDENTITY.websiteUrl}</span>
                </a>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-zinc-200/80 space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">Business Description</span>
                <span className="font-medium text-zinc-800">{MERCHANT_IDENTITY.businessDescription}</span>
              </div>
            </div>
          </section>

          {/* Verified Support Channels */}
          <section className="space-y-4">
            <h2 className="text-base sm:text-lg font-bold text-zinc-950">
              Official Support Channels
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Email */}
              <div className="p-5 rounded-2xl border border-zinc-200 bg-white space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-violet-50 border border-violet-200 flex items-center justify-center text-violet-700">
                    <Mail className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-zinc-950">Email Support</h3>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    For billing, refunds, legal notices, order verification, and general inquiries.
                  </p>
                </div>
                <a
                  href={`mailto:${MERCHANT_IDENTITY.supportEmail}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 hover:underline break-all"
                >
                  <span>{MERCHANT_IDENTITY.supportEmail}</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>

              {/* Support Ticket Portal */}
              <div className="p-5 rounded-2xl border border-zinc-200 bg-white space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700">
                    <Ticket className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-zinc-950">Support Ticket Portal</h3>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    Signed-in customers can open and track engineering or billing support tickets directly from their dashboard.
                  </p>
                </div>
                <Link
                  to={MERCHANT_IDENTITY.supportPortalPath}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:underline"
                >
                  <span>Open Support Ticket</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
              </div>

              {/* WhatsApp Desk */}
              <div className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-zinc-950">{MERCHANT_IDENTITY.whatsappDisplay}</h3>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    Direct messaging support for quick order activation help and API setup assistance.
                  </p>
                </div>
                <a
                  href={MERCHANT_IDENTITY.whatsappSupportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
                >
                  <span>Message on WhatsApp</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            </div>
          </section>

          {/* Response & Order Support Guidelines */}
          <section className="p-5 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-2 text-xs text-zinc-600">
            <div className="flex items-center gap-2 font-bold text-zinc-950">
              <Clock className="w-4 h-4 text-violet-600" />
              <span>When Contacting Support About an Order</span>
            </div>
            <p className="leading-relaxed">
              To help us resolve billing, activation, or refund inquiries quickly, please include your <strong>registered account email</strong> and your <strong>Order ID</strong> (found under Dashboard → Orders &amp; Receipts). Billing and refund inquiries are reviewed within 24 business hours.
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
      <SupportWidget />
    </div>
  );
};

export default ContactPage;
