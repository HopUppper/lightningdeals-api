import React from 'react';
import { Link } from 'react-router-dom';
import {
  RefreshCw,
  CreditCard,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  FileText,
  HelpCircle,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { ElectricNavbar } from '../components/ElectricNavbar';
import { ElectricFooter } from '../components/ElectricFooter';
import { MERCHANT_IDENTITY } from '../config/merchant';

export const RefundPage: React.FC = () => {
  const lastUpdatedDate = 'December 17, 2026';

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#1c1917] flex flex-col font-sans selection:bg-[#6d28d9]/10 selection:text-[#6d28d9]">
      <ElectricNavbar />

      <main className="flex-1 py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-10 bg-white border border-[#e7e5e4] p-6 sm:p-10 lg:p-12 rounded-2xl sm:rounded-3xl shadow-warm">
          
          {/* Header */}
          <div className="border-b border-[#e7e5e4] pb-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 inline-flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
                REFUND &amp; CANCELLATION
              </span>
              <span className="text-xs font-mono text-[#78716c]">Effective Date: {lastUpdatedDate}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1c1917] tracking-tight">
              Refund &amp; Cancellation Policy
            </h1>
            <p className="text-xs sm:text-sm text-[#57534e] leading-relaxed">
              Clear, Fair, and Transparent Commercial Rules for {MERCHANT_IDENTITY.brandName} ({MERCHANT_IDENTITY.domain}) Digital Subscriptions, API Credits, and Token Packages, operated by <strong>{MERCHANT_IDENTITY.legalMerchantName}</strong>.
            </p>
          </div>

          {/* Quick Summary Pill Box */}
          <div className="p-4 rounded-xl bg-[#faf8f5] border border-[#e7e5e4] text-xs text-[#57534e] space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-[#1c1917]">
              <Clock className="w-4 h-4 text-[#6d28d9]" />
              <span>Summary: Digital Service Delivery &amp; Fair Refund Protection</span>
            </div>
            <p className="leading-relaxed">
              Digital API plans are provisioned electronically in your Customer Dashboard upon payment confirmation. In cases of failed API activation, duplicate billing, technical service failure, or unused incorrect purchases reported promptly, we issue full refunds to the original payment method (typically credited within 3–7 business days depending on your bank or payment provider).
            </p>
          </div>

          {/* Policy Sections */}
          <div className="space-y-8 text-xs sm:text-sm text-[#57534e] leading-relaxed">
            
            {/* 1. Digital Product Delivery */}
            <section className="space-y-3">
              <h2 className="text-sm sm:text-base font-bold text-[#1c1917] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#6d28d9]" />
                <span>1. Digital Product Delivery &amp; Nature of Service</span>
              </h2>
              <p>
                LightningAPI.pro provides digital compute allocations and API key credentials (<code className="font-mono text-[#1c1917]">sk_live_...</code>). Because digital compute credentials and proxy network capacity are reserved and provisioned immediately upon transaction confirmation, our refund evaluation is tied to key delivery verification and token consumption records.
              </p>
            </section>

            {/* 2. Qualifying Refund Conditions */}
            <section className="space-y-3">
              <h2 className="text-sm sm:text-base font-bold text-[#1c1917] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>2. Refund Eligibility Conditions</span>
              </h2>
              <p>Customers are eligible for a refund or plan adjustment under the following verified conditions:</p>
              <ul className="list-disc pl-5 space-y-2 text-xs text-[#57534e]">
                <li><strong className="text-[#1c1917]">Failed API Activation:</strong> Your payment was successfully captured, but the platform failed to provision or activate your API key or plan balance.</li>
                <li><strong className="text-[#1c1917]">Duplicate Payments:</strong> You were charged multiple times for the same order reference due to a payment gateway timeout or double submission.</li>
                <li><strong className="text-[#1c1917]">Technical Service Failures:</strong> An assigned key fails authentication or a persistent platform outage prevents normal API access and cannot be resolved by our support team.</li>
                <li><strong className="text-[#1c1917]">Incorrect Purchases (Unused):</strong> You accidentally purchased the wrong plan or billing tier and contact support within 48 hours before any significant API quota or credits have been consumed.</li>
              </ul>
            </section>

            {/* 3. Cancellation & Usage-Based Limitations */}
            <section className="space-y-3">
              <h2 className="text-sm sm:text-base font-bold text-[#1c1917] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span>3. Subscription Cancellation &amp; Usage Limitations</span>
              </h2>
              <p>Because digital API capacity and upstream compute quotas are allocated upon activation:</p>
              <ul className="list-disc pl-5 space-y-2 text-xs text-[#57534e]">
                <li><strong className="text-[#1c1917]">No Unauthorized Auto-Renewal:</strong> Prepaid plans are one-time purchases for their stated validity period and do not automatically charge your payment method upon expiry. You may stop using the service at any time without cancellation penalties.</li>
                <li><strong className="text-[#1c1917]">Substantial Consumption:</strong> Orders where the API key has been actively used and a substantial portion of the token quota or credit balance has already been consumed are generally not eligible for a full refund, except in cases of verified service failure or as required by applicable consumer law.</li>
                <li><strong className="text-[#1c1917]">Policy Violations:</strong> Accounts suspended for verified Terms of Service violations (such as credential reselling, quota tampering, or abusive traffic) are ineligible for refunds.</li>
              </ul>
            </section>

            {/* 4. Plan Tiers & Free Trial Policy */}
            <section className="space-y-3 bg-[#faf8f5] p-5 rounded-2xl border border-[#e7e5e4]">
              <h2 className="text-sm sm:text-base font-bold text-[#1c1917] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#6d28d9]" />
                <span>4. Plan Tiers &amp; Free Trial Policy</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 bg-white rounded-lg border border-[#e7e5e4]">
                  <p className="font-bold text-[#6d28d9]">Production Plans (PRO, MAX, ULTRA)</p>
                  <p className="text-[#57534e]">Full refund for non-delivery or duplicate charge. Non-refundable after active quota utilization.</p>
                </div>
                <div className="p-3 bg-white rounded-lg border border-[#e7e5e4]">
                  <p className="font-bold text-emerald-700">Free 200k Trial Pass</p>
                  <p className="text-[#57534e]">₹0 cost complimentary allocation. Non-financial with no payment required.</p>
                </div>
              </div>
            </section>

            {/* 5. Refund Request Workflow */}
            <section className="space-y-3">
              <h2 className="text-sm sm:text-base font-bold text-[#1c1917] flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#6d28d9]" />
                <span>5. Refund Request Workflow &amp; Banking Timeline</span>
              </h2>
              <p>To submit a refund claim:</p>
              <ol className="list-decimal pl-5 space-y-2 text-xs text-[#57534e]">
                <li>Email <a href="mailto:support@lightningapi.pro" className="text-[#6d28d9] underline font-bold">support@lightningapi.pro</a> or open a ticket from your Customer Dashboard within <strong>48 hours</strong> of the billing event.</li>
                <li>Include your <strong>Order ID</strong> (or payment transaction reference) and registered account email address.</li>
                <li>Our billing team will review system delivery logs and token consumption telemetry within <strong>24 business hours</strong>.</li>
                <li>Upon approval, refunds are issued directly to your original payment method. Banking settlement typically credits within <strong>3–7 business days</strong> depending on your financial institution.</li>
              </ol>
            </section>

            {/* Support Desk */}
            <section className="space-y-3 border-t border-[#e7e5e4] pt-6">
              <h2 className="text-sm sm:text-base font-bold text-[#1c1917] flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#6d28d9]" />
                <span>Assistance &amp; Billing Desk</span>
              </h2>
              <div className="p-4 rounded-xl bg-[#faf8f5] border border-[#e7e5e4] text-xs font-mono space-y-1 text-[#57534e]">
                <p><strong>Brand &amp; Website:</strong> {MERCHANT_IDENTITY.brandName} ({MERCHANT_IDENTITY.websiteUrl})</p>
                <p><strong>Legal Merchant:</strong> {MERCHANT_IDENTITY.legalMerchantName}</p>
                <p><strong>Official Support Email:</strong> <a href={`mailto:${MERCHANT_IDENTITY.supportEmail}`} className="text-[#6d28d9] underline">{MERCHANT_IDENTITY.supportEmail}</a></p>
                <p><strong>Support Ticket Portal:</strong> <Link to={MERCHANT_IDENTITY.supportPortalPath} className="text-[#6d28d9] underline">Dashboard → Support</Link></p>
              </div>
            </section>

          </div>

        </div>
      </main>

      <ElectricFooter />
    </div>
  );
};

export default RefundPage;
