import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Zap, Clock, CreditCard, Layers } from 'lucide-react';
import { usePlans, PlanItem } from '../../context/PlansContext';
import { useAuth } from '../../context/AuthContext';
import { CheckoutModal } from '../CheckoutModal';

export const AxFeaturedPlans: React.FC = () => {
  const { plans } = usePlans();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);

  const featuredPlans = useMemo(() => {
    const valid = plans.filter((p) => {
      if (p.enabled === false) return false;
      const name = (p.name || '').toLowerCase();
      const slug = (p.slug || '').toLowerCase();
      return !name.includes('trial') && !slug.includes('trial') && p.priceInr > 0;
    });

    // Pick a balanced showcase across categories (up to 6 cards)
    const picked: PlanItem[] = [];
    const seenCategories = new Set<string>();
    for (const p of valid) {
      const cat = p.planCategory || p.planType || 'window';
      if (!seenCategories.has(cat) || p.featured) {
        picked.push(p);
        seenCategories.add(cat);
      }
      if (picked.length >= 6) break;
    }
    return picked.length > 0 ? picked : valid.slice(0, 6);
  }, [plans]);

  const getCategoryLabel = (p: PlanItem) => {
    switch (p.planCategory) {
      case 'claude_max_rolling':
        return { label: 'Claude Max · 5h Rolling', icon: Clock };
      case 'claude_openai_credits':
        return { label: 'Claude + OpenAI · Credits', icon: CreditCard };
      case 'openai_tokens':
        return { label: 'OpenAI · Token Plan', icon: Layers };
      case 'claude_tokens':
        return { label: 'Claude · Token Plan', icon: Layers };
      case 'local_models_tokens':
        return { label: 'Local Models · Token Plan', icon: Layers };
      default:
        return { label: 'API Plan', icon: Zap };
    }
  };

  const handlePurchase = (plan: PlanItem) => {
    if (user) {
      setSelectedPlan(plan);
    } else {
      navigate(`/register?plan=${plan.id}&billing=monthly`);
    }
  };

  return (
    <section className="border-b-2 border-[#18181B] bg-[#FAF9F7] py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
              Featured Plans
            </span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#18181B]">
              Transparent plans for every build.
            </h2>
          </div>
          <Link to="/pricing" className="ax-pill-secondary px-5 py-2.5 text-sm shrink-0 w-fit">
            <span>View All Plans</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredPlans.map((plan) => {
            const meta = getCategoryLabel(plan);
            const MetaIcon = meta.icon;
            const isRolling = plan.planCategory === 'claude_max_rolling';
            const showStrike = isRolling && plan.originalPriceInr && plan.originalPriceInr > plan.priceInr;

            return (
              <div key={plan.id} className="ax-card p-5 flex flex-col justify-between relative">
                {plan.featured && (
                  <span className="absolute -top-3 right-4 rounded-full border-2 border-[#18181B] bg-[#F5F3FF] px-3 py-0.5 text-[11px] font-mono font-bold text-[#6D28D9] shadow-[2px_2px_0_0_#18181B]">
                    POPULAR
                  </span>
                )}

                <div className="space-y-4">
                  {/* Card Header */}
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#FAF9F7] border-2 border-[#18181B] flex items-center justify-center text-[#6D28D9] shrink-0">
                      <MetaIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-extrabold text-[#18181B] truncate">
                        {plan.name}
                      </h3>
                      <p className="text-[11px] font-mono font-semibold text-[#52525B] truncate">
                        {meta.label}
                      </p>
                    </div>
                  </div>

                  {/* Description & Specs */}
                  <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed min-h-[2.75rem]">
                    {plan.tagline || 'Digital API access provisioned to your Customer Dashboard.'}
                  </p>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#FAF9F7] border border-zinc-200 p-3 text-xs">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-zinc-500 block">Quota / Type</span>
                      <span className="font-bold text-[#18181B] truncate block">{plan.tokenDisplay}</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase text-zinc-500 block">Validity</span>
                      <span className="font-bold text-[#18181B]">{plan.validityDays} Days</span>
                    </div>
                  </div>
                </div>

                {/* Card Footer: Price + Actions */}
                <div className="mt-5 pt-4 border-t-2 border-dashed border-[#18181B]/20 space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-2xl font-extrabold text-[#18181B] tabular-nums">
                        ₹{Number(plan.priceInr).toLocaleString()}
                      </span>
                      {showStrike && (
                        <span className="text-xs font-mono text-zinc-400 line-through">
                          ₹{Number(plan.originalPriceInr).toLocaleString()}
                        </span>
                      )}
                    </div>
                    <Link
                      to={`/plans/${plan.id}`}
                      className="text-xs font-bold text-[#6D28D9] hover:underline"
                    >
                      View Details
                    </Link>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePurchase(plan)}
                    className="ax-pill-accent w-full py-2.5 text-sm"
                  >
                    <span>Purchase Plan</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedPlan && (
        <CheckoutModal
          onClose={() => setSelectedPlan(null)}
          plan={selectedPlan}
        />
      )}
    </section>
  );
};

export default AxFeaturedPlans;
