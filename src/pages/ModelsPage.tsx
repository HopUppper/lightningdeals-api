import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers, ShieldCheck, BookOpen } from 'lucide-react';
import { SiteHeader } from '../components/SiteHeader';
import { SiteFooter } from '../components/SiteFooter';
import { ModelCatalog } from '../components/ModelCatalog';
import { SupportWidget } from '../components/SupportWidget';

export const ModelsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#18181B] flex flex-col font-sans antialiased selection:bg-violet-500/15 selection:text-violet-900">
      <SiteHeader />

      <main className="flex-1">
        {/* Page Introduction */}
        <section className="py-7 sm:py-9 border-b border-zinc-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#52525B]">
                <span className="px-2.5 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-[#6D28D9] font-semibold inline-flex items-center gap-1.5">
                  <Layers className="w-3 h-3" />
                  <span>Anthropic &amp; OpenAI Protocols</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3 h-3" />
                  <span>Live Backend Catalog</span>
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#18181B]">
                Explore the Models
              </h1>
              <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed max-w-xl">
                Search, compare context windows and capabilities, copy API model IDs, or select models to find compatible plans.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link to="/pricing" className="px-5 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-xs">
                <span>Explore Plans</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/docs" className="px-4 py-2.5 rounded-xl bg-white hover:bg-zinc-50 border border-zinc-200 text-[#18181B] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors">
                <BookOpen className="w-4 h-4" />
                <span>Docs</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Provider-Wise Model Directory */}
        <section className="py-6 sm:py-8">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <ModelCatalog />
          </div>
        </section>
      </main>

      <SiteFooter />
      <SupportWidget />
    </div>
  );
};

export default ModelsPage;
