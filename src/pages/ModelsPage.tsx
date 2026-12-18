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
        {/* Page Introduction — Matches Homepage Hero Vibe */}
        <section className="border-b-2 border-[#18181B] ax-bg-grid py-10 sm:py-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.06] tracking-tight text-[#18181B]">
                Explore the Models
              </h1>
              <p className="text-sm sm:text-base text-[#52525B] leading-relaxed max-w-xl">
                Every model available through LightningAPI. Search, copy API IDs in one click, or pick models to match with a plan.
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs font-medium text-[#52525B]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Live Backend Catalog
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#6D28D9]" />
                  Anthropic &amp; OpenAI SDK Compatible
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/pricing" className="ax-pill-accent px-6 py-3 text-sm">
                <span>Explore Plans</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/docs" className="ax-pill-secondary px-5 py-3 text-sm">
                <BookOpen className="w-4 h-4" />
                <span>Documentation</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Simple Editorial Model Directory */}
        <section className="py-8 sm:py-12 bg-[#F3F2EF]">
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
