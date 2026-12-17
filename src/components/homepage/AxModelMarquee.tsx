import React from 'react';

const MODEL_NAMES = [
  'Claude Opus 5.5',
  'Claude Sonnet 5.5',
  'Claude Haiku 5.5',
  'GPT-4o',
  'OpenAI o3-mini',
  'Gemini 4 Argon',
  'DeepSeek R1',
  'xAI Grok',
  'Qwen 2.5',
  'Zhipu GLM',
];

export const AxModelMarquee: React.FC = () => {
  const items = [...MODEL_NAMES, ...MODEL_NAMES];

  return (
    <div className="border-b-2 border-[#18181B] bg-[#18181B] py-4 overflow-hidden select-none">
      <div className="ax-marquee-track items-center gap-6">
        {items.map((name, idx) => (
          <div key={`${name}-${idx}`} className="flex items-center gap-6 shrink-0">
            <span className="font-display text-xl sm:text-2xl font-extrabold text-[#FAF9F7] tracking-tight whitespace-nowrap">
              {name}
            </span>
            <span className="text-[#A78BFA] font-display text-xl font-extrabold">/</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AxModelMarquee;
