import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Zap, ShieldCheck, Building2, Mail, Globe } from 'lucide-react';
import { MERCHANT_IDENTITY } from '../config/merchant';

export const SiteFooter: React.FC = () => {
  const [systemStatus, setSystemStatus] = useState<'OPERATIONAL' | 'DEGRADED'>('OPERATIONAL');

  useEffect(() => {
    fetch('/api/system/status')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.status) {
          const isOp = data.status.toLowerCase() === 'operational' || data.overallStatus === 'operational';
          setSystemStatus(isOp ? 'OPERATIONAL' : 'DEGRADED');
        }
      })
      .catch(() => setSystemStatus('OPERATIONAL'));
  }, []);

  return (
    <footer className="border-t border-zinc-200 bg-white pt-16 pb-12 text-xs text-zinc-500 font-sans">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Main Footer Directory Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-8">
          
          {/* Brand & Mission (Col 1 & 2 on mobile) */}
          <div className="col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5 group w-fit">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 text-white shadow-xs">
                <Zap className="w-3.5 h-3.5 fill-current text-white" />
              </div>
              <div className="flex items-baseline">
                <span className="text-base font-bold text-zinc-950 tracking-tight font-display">
                  LightningAPI
                </span>
                <span className="font-semibold text-xs text-zinc-400 ml-0.5">
                  .pro
                </span>
              </div>
            </Link>

            <p className="text-zinc-500 leading-relaxed max-w-sm text-xs">
              {MERCHANT_IDENTITY.businessDescription} Unified AI API Gateway delivering multi-provider model access with drop-in IDE and SDK compatibility.
            </p>

            {/* Merchant & Business Identity (Always visible, never hidden) */}
            <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200/90 space-y-1.5 max-w-sm text-[11px] text-zinc-600">
              <div className="flex items-center gap-1.5 font-semibold text-zinc-950">
                <Building2 className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                <span>{MERCHANT_IDENTITY.brandName}</span>
              </div>
              <p className="text-zinc-800 font-medium">
                Operated by: <span className="font-bold text-zinc-950">{MERCHANT_IDENTITY.legalMerchantName}</span>
              </p>
              <p className="text-zinc-500">{MERCHANT_IDENTITY.businessDescription}</p>
              <div className="pt-1 flex flex-col gap-1 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-zinc-600">
                  <Globe className="w-3 h-3 text-zinc-400 shrink-0" />
                  <span>Website: </span>
                  <a href={MERCHANT_IDENTITY.websiteUrl} className="text-zinc-900 font-medium hover:text-violet-700 transition-colors">
                    {MERCHANT_IDENTITY.domain}
                  </a>
                </span>
                <span className="inline-flex items-center gap-1.5 text-zinc-600">
                  <Mail className="w-3 h-3 text-zinc-400 shrink-0" />
                  <span>Contact: </span>
                  <a href={`mailto:${MERCHANT_IDENTITY.supportEmail}`} className="text-zinc-900 font-medium hover:text-violet-700 transition-colors">
                    {MERCHANT_IDENTITY.supportEmail}
                  </a>
                </span>
              </div>
            </div>

            {/* Operational Telemetry Badge */}
            <div className="pt-1">
              <Link
                to="/status"
                className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-zinc-50 border border-zinc-200 text-xs font-medium text-emerald-700 hover:bg-emerald-50/50 transition-colors shadow-2xs"
              >
                <span className={`w-2 h-2 rounded-full ${systemStatus === 'DEGRADED' ? 'bg-amber-500' : 'bg-emerald-600 animate-pulse'}`} />
                <span>{systemStatus === 'DEGRADED' ? 'Partial System Degradation' : 'All Systems Operational'}</span>
              </Link>
            </div>
          </div>

          {/* Col 3: Gateway Resources */}
          <div className="space-y-3">
            <span className="text-[11px] font-mono font-bold tracking-wider text-zinc-950 uppercase">
              Gateway
            </span>
            <ul className="space-y-2">
              <li>
                <Link to="/models" className="hover:text-zinc-950 transition-colors">
                  Supported Models
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-zinc-950 transition-colors">
                  Capacity Plans
                </Link>
              </li>
              <li>
                <Link to="/trial" className="hover:text-zinc-950 transition-colors">
                  Free 200k Trial
                </Link>
              </li>
              <li>
                <Link to="/check-key" className="hover:text-zinc-950 transition-colors">
                  Verify Key Balance
                </Link>
              </li>
              <li>
                <Link to="/status" className="hover:text-zinc-950 transition-colors">
                  Gateway Telemetry
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Developers */}
          <div className="space-y-3">
            <span className="text-[11px] font-mono font-bold tracking-wider text-zinc-950 uppercase">
              Developers
            </span>
            <ul className="space-y-2">
              <li>
                <Link to="/docs" className="hover:text-zinc-950 transition-colors">
                  Documentation
                </Link>
              </li>
              <li>
                <Link to="/docs#claude-cli" className="hover:text-zinc-950 transition-colors">
                  Claude Code Guide
                </Link>
              </li>
              <li>
                <Link to="/docs#cursor" className="hover:text-zinc-950 transition-colors">
                  Cursor & Windsurf Setup
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-zinc-950 transition-colors">
                  5-Hour Rolling Engine
                </Link>
              </li>
              <li>
                <Link to="/builder" className="hover:text-zinc-950 transition-colors">
                  Website Builder
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 5: Company & Legal */}
          <div className="space-y-3">
            <span className="text-[11px] font-mono font-bold tracking-wider text-zinc-950 uppercase">
              Company & Legal
            </span>
            <ul className="space-y-2">
              <li>
                <Link to="/about" className="hover:text-zinc-950 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-zinc-950 transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-zinc-950 transition-colors">
                  How It Works &amp; Delivery
                </Link>
              </li>
              <li>
                <Link to="/why-us" className="hover:text-zinc-950 transition-colors">
                  Why LightningAPI
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-zinc-950 transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-zinc-950 transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-zinc-950 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/refund" className="hover:text-zinc-950 transition-colors">
                  Refund &amp; Cancellation Policy
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="hover:text-zinc-950 transition-colors">
                  Disclaimer
                </Link>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar: Copyright & Privacy SLA */}
        <div className="border-t border-zinc-200 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-zinc-400">
          <p>
            © {new Date().getFullYear()} {MERCHANT_IDENTITY.brandName} ({MERCHANT_IDENTITY.domain}) · Operated by {MERCHANT_IDENTITY.legalMerchantName}. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Zero Prompt Logging SLA</span>
            </span>
            <span>·</span>
            <span>Encrypted In-Stream Routing (TLS 1.3)</span>
            <span>·</span>
            <span>Drop-In Anthropic &amp; OpenAI Compatible</span>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default SiteFooter;