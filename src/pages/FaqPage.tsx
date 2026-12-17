import React from 'react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { AxFaqSection } from '../components/homepage/AxFaqSection';
import { SupportWidget } from '../components/SupportWidget';
import { Link } from 'react-router-dom';
import { HelpCircle, ArrowRight, MessageSquare } from 'lucide-react';

export const FaqPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#18181B] flex flex-col font-sans antialiased selection:bg-violet-500/15 selection:text-violet-900">
      <SiteHeader />

      <main className="flex-1">
        {/* Editorial Header */}
        <section className="py-12 sm:py-16 border-b-2 border-[#18181B] bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-[#F5F3FF] text-[#6D28D9] border border-[#DDD6FE]">
                <HelpCircle className="w-3.5 h-3.5 text-[#6D28D9]" />
                <span>Knowledge Base &amp; Guidance</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#18181B]">
                Frequently Asked Questions
              </h1>
              <p className="text-sm sm:text-base text-[#52525B] leading-relaxed max-w-xl">
                Clear answers about 5-hour rolling token windows, API credit plans, token packs, SDK compatibility, and billing.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link to="/pricing" className="ax-pill-accent px-5 py-2.5 text-sm">
                <span>Explore Plans</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/docs" className="ax-pill-secondary px-5 py-2.5 text-sm">
                <MessageSquare className="w-4 h-4" />
                <span>Documentation</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Unified AX FAQ Accordion */}
        <AxFaqSection />
      </main>

      <SiteFooter />
      <SupportWidget />
    </div>
  );
};

export default FaqPage;
