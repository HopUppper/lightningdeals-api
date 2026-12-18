import React, { useState } from 'react';
import { Play } from 'lucide-react';

const TRACE_NODES = [
  {
    id: 'ide',
    step: '01',
    label: 'Your Tool / SDK',
    latency: '0ms',
    summary: 'Claude Code, Cursor, OpenCode, or your app sends a standard Anthropic or OpenAI request.',
    payload: `POST https://lightningapi.pro/v1/messages\nx-api-key: sk_live_••••••••\nmodel: "claude-sonnet-5.5" · stream: true`,
  },
  {
    id: 'auth',
    step: '02',
    label: 'Key & Quota Check',
    latency: '~2ms',
    summary: 'Gateway hashes your key in memory, checks plan permissions, and verifies active balance or 5h window.',
    payload: `auth_cache: HIT\nplan_type: credit | 5h_rolling | token\nmodel_access: VERIFIED`,
  },
  {
    id: 'bridge',
    step: '03',
    label: 'Protocol Bridge',
    latency: '~4ms',
    summary: 'Maps your model alias to the healthy upstream slot, strips vendor headers, and opens a keep-alive stream.',
    payload: `route: active_pool_slot\nsanitizer: StreamChunkSanitizer (enabled)\ntls: TLS 1.3 strict`,
  },
  {
    id: 'stream',
    step: '04',
    label: 'Live SSE Output',
    latency: '200 OK',
    summary: 'Paired SSE events stream directly to your terminal, and exact input/output tokens are logged to your dashboard.',
    payload: `event: content_block_delta\ndata: {"type":"text_delta","text":"OK"}\nusage: { input_tokens: 129, output_tokens: 28 }`,
  },
];

export const RequestSignalTrace: React.FC = () => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [pulsing, setPulsing] = useState(false);

  const handleRunPulse = () => {
    if (pulsing) return;
    setPulsing(true);
    setActiveIdx(0);
    [1, 2, 3].forEach((idx) => {
      setTimeout(() => {
        setActiveIdx(idx);
        if (idx === 3) setPulsing(false);
      }, idx * 450);
    });
  };

  const active = TRACE_NODES[activeIdx];

  return (
    <div className="rounded-2xl border-2 border-[#18181B] bg-white shadow-[4px_4px_0_0_#18181B] overflow-hidden">
      <div className="px-5 sm:px-6 py-4 bg-[#FAF9F7] border-b-2 border-[#18181B] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-[#18181B]">
            Request Signal Trace
          </h3>
          <p className="text-xs text-[#52525B]">
            Click any stage or trigger a pulse to inspect what happens to a single API call.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRunPulse}
          disabled={pulsing}
          className="ax-pill-secondary px-4 py-1.5 text-xs disabled:opacity-50"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>{pulsing ? 'Tracing...' : 'Trace Request'}</span>
        </button>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {/* 4-Node Hardware Signal Track */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {TRACE_NODES.map((node, idx) => {
            const isActive = idx === activeIdx;
            const isPassed = idx < activeIdx;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`p-3.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                  isActive
                    ? 'border-[#18181B] bg-[#F5F3FF] shadow-[3px_3px_0_0_#18181B]'
                    : isPassed
                    ? 'border-emerald-300 bg-emerald-50/40'
                    : 'border-zinc-200 bg-[#FAF9F7] hover:border-zinc-400'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                  <span className={isActive ? 'text-[#6D28D9] font-bold' : 'text-[#52525B]'}>{node.step}</span>
                  <span className={isActive ? 'text-[#18181B] font-bold' : 'text-zinc-500'}>{node.latency}</span>
                </div>
                <div className="font-display text-sm font-extrabold text-[#18181B]">{node.label}</div>
              </button>
            );
          })}
        </div>

        {/* Stage Readout */}
        <div className="rounded-xl border border-zinc-300 bg-[#18181B] text-[#FAF9F7] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
            <span>STAGE {active.step} · {active.label.toUpperCase()}</span>
            <span className="text-[#A78BFA]">{active.latency}</span>
          </div>
          <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">{active.summary}</p>
          <pre className="p-3 rounded-lg bg-black/50 border border-zinc-800 text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed">
            {active.payload}
          </pre>
        </div>
      </div>
    </div>
  );
};

export default RequestSignalTrace;
