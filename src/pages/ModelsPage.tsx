import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Cpu, Layers, ShieldCheck, BookOpen } from 'lucide-react';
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
        <section className="py-12 sm:py-16 border-b-2 border-[#18181B] bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-8">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-[#F5F3FF] text-[#6D28D9] border border-[#DDD6FE]">
                <Cpu className="w-3.5 h-3.5 text-[#6D28D9]" />
                <span>AI Model Directory</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#18181B]">
                Explore the Models
              </h1>
              <p className="text-sm sm:text-base text-[#52525B] leading-relaxed max-w-xl">
                Discover the AI models available through LightningAPI. Compare capabilities, context windows and compatibility before choosing your preferred model.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono text-[#52525B]">
                <span className="px-2.5 py-1 rounded-full bg-[#FAF9F7] border border-zinc-200 inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#6D28D9]" />
                  <span>Anthropic &amp; OpenAI Protocols</span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#FAF9F7] border border-zinc-200 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Live Backend Catalog</span>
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

        {/* Provider-Wise Model Directory */}
        <section className="py-10 sm:py-14">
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
