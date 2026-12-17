import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Zap, Building2, Mail, Globe, ArrowRight } from 'lucide-react';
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
    <footer className="border-t-2 border-[#18181B] bg-[#F3F2EF] text-[#18181B] font-sans">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-12">
        {/* Top Editorial CTA Row (AX Product Pass Inspired) */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b-2 border-[#18181B]/15">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#18181B]">
              One unified gateway for your AI applications.
            </h2>
            <p className="text-sm text-[#52525B] leading-relaxed">
              Choose rolling-window capacity, API credits, or consumable token packs with transparent usage monitoring.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/pricing" className="ax-pill-accent px-5 py-2.5 text-sm">
              <span>Explore Plans</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/status"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border-2 border-[#18181B] text-xs font-bold text-[#18181B] hover:bg-[#FAF9F7] transition-colors"
            >
              <span className={`w-2 h-2 rounded-full ${systemStatus === 'DEGRADED' ? 'bg-amber-500' : 'bg-emerald-600 animate-pulse'}`} />
              <span>{systemStatus === 'DEGRADED' ? 'Partial Degradation' : 'All Systems Operational'}</span>
            </Link>
          </div>
        </div>

        {/* Multi-Column Directory + Merchant Identity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 text-sm">
          {/* Merchant Information (2 cols on lg) */}
          <div className="lg:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2 group">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#6D28D9] text-white border-2 border-[#18181B] shadow-[2px_2px_0_0_#18181B]">
                <Zap className="w-4 h-4 fill-current text-white" />
              </div>
              <span className="font-display text-lg font-extrabold tracking-tight text-[#18181B]">
                {MERCHANT_IDENTITY.brandName}
              </span>
            </Link>

            <div className="p-4 rounded-2xl bg-white border-2 border-[#18181B] shadow-[3px_3px_0_0_#18181B] space-y-1.5 max-w-sm text-xs text-[#52525B]">
              <div className="flex items-center gap-1.5 font-bold text-[#18181B]">
                <Building2 className="w-3.5 h-3.5 text-[#6D28D9] shrink-0" />
                <span>{MERCHANT_IDENTITY.brandName}</span>
              </div>
              <p className="text-[#18181B] font-semibold">
                Operated by: <span className="font-extrabold">{MERCHANT_IDENTITY.legalMerchantName}</span>
              </p>
              <p>{MERCHANT_IDENTITY.businessDescription}</p>
              <div className="pt-1 flex flex-col gap-1">
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <span>Website: </span>
                  <a href={MERCHANT_IDENTITY.websiteUrl} className="text-[#18181B] font-semibold hover:text-[#6D28D9] underline">
                    {MERCHANT_IDENTITY.domain}
                  </a>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <span>Support: </span>
                  <a href={`mailto:${MERCHANT_IDENTITY.supportEmail}`} className="text-[#18181B] font-semibold hover:text-[#6D28D9] underline">
                    {MERCHANT_IDENTITY.supportEmail}
                  </a>
                </span>
              </div>
            </div>
          </div>

          {/* Platform */}
          <div className="space-y-3">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#18181B]">
              Platform
            </span>
            <ul className="space-y-2 text-xs sm:text-sm text-[#52525B] font-medium">
              <li><Link to="/models" className="hover:text-[#18181B] transition-colors">Products &amp; Models</Link></li>
              <li><Link to="/pricing" className="hover:text-[#18181B] transition-colors">Plans</Link></li>
              <li><Link to="/docs" className="hover:text-[#18181B] transition-colors">Documentation</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#18181B] transition-colors">How It Works</Link></li>
              <li><Link to="/check-key" className="hover:text-[#18181B] transition-colors">Verify Key</Link></li>
            </ul>
          </div>

          {/* Resources */}
          <div className="space-y-3">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#18181B]">
              Resources
            </span>
            <ul className="space-y-2 text-xs sm:text-sm text-[#52525B] font-medium">
              <li><Link to="/about" className="hover:text-[#18181B] transition-colors">About Us</Link></li>
              <li><Link to="/faq" className="hover:text-[#18181B] transition-colors">FAQ</Link></li>
              <li><Link to="/contact" className="hover:text-[#18181B] transition-colors">Contact</Link></li>
              <li><Link to="/dashboard/support" className="hover:text-[#18181B] transition-colors">Support Portal</Link></li>
              <li><Link to="/status" className="hover:text-[#18181B] transition-colors">System Status</Link></li>
            </ul>
          </div>

          {/* Legal */}
          <div className="space-y-3">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#18181B]">
              Legal
            </span>
            <ul className="space-y-2 text-xs sm:text-sm text-[#52525B] font-medium">
              <li><Link to="/terms" className="hover:text-[#18181B] transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link to="/privacy" className="hover:text-[#18181B] transition-colors">Privacy Policy</Link></li>
              <li><Link to="/refund" className="hover:text-[#18181B] transition-colors">Refund Policy</Link></li>
              <li><Link to="/disclaimer" className="hover:text-[#18181B] transition-colors">Disclaimer</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="border-t-2 border-[#18181B]/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#52525B]">
          <p>
            © {new Date().getFullYear()} {MERCHANT_IDENTITY.brandName} ({MERCHANT_IDENTITY.domain}) · Operated by <strong className="text-[#18181B]">{MERCHANT_IDENTITY.legalMerchantName}</strong>.
          </p>
          <p className="font-mono text-[11px]">
            AI API Gateway &amp; Digital Technology Services
          </p>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
