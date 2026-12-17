import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Terminal,
  Wrench,
  Code2,
  ShieldCheck,
  Copy,
  Check,
  ArrowRight,
  HelpCircle,
  ChevronDown,
} from 'lucide-react';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';

interface CodeBlockProps {
  code: string;
  label?: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ code, label }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-950 text-zinc-100 overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-zinc-800 bg-zinc-900/70 text-[11px] font-mono text-zinc-400">
        <span>{label || 'Snippet'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-zinc-300 hover:text-white cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto text-zinc-100">
        <code>{code}</code>
      </pre>
    </div>
  );
};

const TOC_GROUPS = [
  {
    title: 'Getting Started',
    icon: BookOpen,
    items: [
      { id: 'overview', label: 'Overview & Quick Start' },
      { id: 'base-urls', label: 'Base URLs & Plan Modes' },
      { id: 'authentication', label: 'Authentication' },
    ],
  },
  {
    title: 'IDE & CLI Setup',
    icon: Wrench,
    items: [
      { id: 'ide-cli', label: 'Claude Code, Codex, Cursor & IDEs' },
    ],
  },
  {
    title: 'SDK & Code Examples',
    icon: Terminal,
    items: [
      { id: 'code-examples', label: 'cURL, PowerShell, Python & Node' },
    ],
  },
  {
    title: 'API Reference',
    icon: Code2,
    items: [
      { id: 'ep-chat', label: 'POST /v1/chat/completions' },
      { id: 'ep-responses', label: 'POST /v1/responses' },
      { id: 'ep-messages', label: 'POST /v1/messages' },
      { id: 'ep-count', label: 'POST /v1/messages/count_tokens' },
      { id: 'ep-models', label: 'GET /v1/models' },
      { id: 'ep-usage', label: 'GET /v1/usage & Key Status' },
    ],
  },
  {
    title: 'Limits & Help',
    icon: ShieldCheck,
    items: [
      { id: 'rate-limits', label: 'Rate Limits & Errors' },
      { id: 'troubleshooting', label: 'Troubleshooting' },
    ],
  },
];

type ClientTab = 'claude-code' | 'codex' | 'cursor' | 'cline' | 'opencode';
type LangTab = 'curl' | 'powershell' | 'python' | 'node';

export const DocsPage: React.FC = () => {
  const [activeClient, setActiveClient] = useState<ClientTab>('claude-code');
  const [activeLang, setActiveLang] = useState<LangTab>('curl');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#18181B] font-sans antialiased flex flex-col">
      <SiteHeader />

      <main id="main-content" className="flex-1 mx-auto max-w-6xl w-full px-4 sm:px-6 py-10 sm:py-14">
        {/* Mobile TOC Toggle */}
        <div className="lg:hidden mb-6">
          <button
            type="button"
            onClick={() => setMobileTocOpen(!mobileTocOpen)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white border border-zinc-200 text-sm font-semibold text-zinc-900"
          >
            <span>Documentation Contents</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${mobileTocOpen ? 'rotate-180' : ''}`} />
          </button>
          {mobileTocOpen && (
            <div className="mt-2 p-4 rounded-xl bg-white border border-zinc-200 space-y-3">
              {TOC_GROUPS.map((g) => (
                <div key={g.title} className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{g.title}</p>
                  {g.items.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={() => setMobileTocOpen(false)}
                      className="block py-1 text-xs font-medium text-zinc-700 hover:text-[#6D28D9]"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-10 items-start">
          {/* Sticky Left TOC */}
          <aside className="hidden lg:block sticky top-24 space-y-5 bg-white border border-zinc-200 rounded-2xl p-4 shadow-[0_1px_2px_rgba(24,24,27,0.04)]">
            {TOC_GROUPS.map((group) => (
              <div key={group.title} className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 px-2 flex items-center gap-1.5">
                  <group.icon className="w-3.5 h-3.5" />
                  <span>{group.title}</span>
                </p>
                {group.items.map((item) => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className="block px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-600 hover:text-[#6D28D9] hover:bg-violet-50/60 transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            ))}
          </aside>

          {/* Main Single-Page Docs Content */}
          <div className="min-w-0 space-y-12">
            {/* 1. OVERVIEW & QUICK START */}
            <section id="overview" className="scroll-mt-24 space-y-6">
              <div className="space-y-3">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-xs font-semibold text-[#6D28D9]">
                  Unified API Documentation
                </span>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-950">
                  LightningAPI Setup &amp; API Reference
                </h1>
                <p className="text-sm sm:text-base text-zinc-600 max-w-2xl leading-relaxed">
                  One gateway for OpenAI-compatible (<code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">/v1/chat/completions</code>,{' '}
                  <code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">/v1/responses</code>) and Anthropic-compatible (
                  <code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">/v1/messages</code>) requests.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-1">
                  <span className="text-xs font-mono font-bold text-[#6D28D9]">01</span>
                  <h3 className="text-sm font-bold text-zinc-950">Get an API Key</h3>
                  <p className="text-xs text-zinc-500">
                    Choose a plan on <Link to="/pricing" className="text-[#6D28D9] font-medium hover:underline">Pricing</Link> and copy your key from Dashboard → API Keys.
                  </p>
                </div>
                <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-1">
                  <span className="text-xs font-mono font-bold text-[#6D28D9]">02</span>
                  <h3 className="text-sm font-bold text-zinc-950">Set Base URL</h3>
                  <p className="text-xs text-zinc-500">
                    Use <code className="font-mono text-[11px]">https://lightningapi.pro/v1</code> for OpenAI SDKs or <code className="font-mono text-[11px]">https://lightningapi.pro</code> for Anthropic clients.
                  </p>
                </div>
                <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-1">
                  <span className="text-xs font-mono font-bold text-[#6D28D9]">03</span>
                  <h3 className="text-sm font-bold text-zinc-950">Start Calling Models</h3>
                  <p className="text-xs text-zinc-500">
                    Pass your key via <code className="font-mono text-[11px]">Authorization: Bearer</code> or <code className="font-mono text-[11px]">x-api-key</code>.
                  </p>
                </div>
              </div>
            </section>

            {/* 2. BASE URLS & PLAN MODES */}
            <section id="base-urls" className="scroll-mt-24 space-y-4 pt-6 border-t border-zinc-200">
              <h2 className="font-display text-2xl font-bold text-zinc-950">Base URLs &amp; Plan Modes</h2>
              <p className="text-sm text-zinc-600">
                Your single LightningAPI key automatically routes to the right models and enforces your purchased plan (5-Hour Rolling Window, API Credits, or Token Packs).
              </p>

              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#FAF9F7] border-b border-zinc-200 text-zinc-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Client / SDK Type</th>
                      <th className="px-4 py-3 font-semibold">Base URL to Enter</th>
                      <th className="px-4 py-3 font-semibold">Why</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    <tr>
                      <td className="px-4 py-3 font-semibold text-zinc-900">OpenAI SDK, Codex, Cursor, Windsurf, OpenCode</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#6D28D9]">https://lightningapi.pro/v1</td>
                      <td className="px-4 py-3 text-xs text-zinc-600">Appends <code className="font-mono">/chat/completions</code> or <code className="font-mono">/responses</code></td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-zinc-900">Anthropic SDK, Claude Code, Cline, Roo Code</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#6D28D9]">https://lightningapi.pro</td>
                      <td className="px-4 py-3 text-xs text-zinc-600">Appends <code className="font-mono">/v1/messages</code> automatically (do not add <code className="font-mono">/v1</code>)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* 3. AUTHENTICATION */}
            <section id="authentication" className="scroll-mt-24 space-y-4 pt-6 border-t border-zinc-200">
              <h2 className="font-display text-2xl font-bold text-zinc-950">Authentication</h2>
              <p className="text-sm text-zinc-600">
                Send your API key using <strong>one</strong> of the headers below (never send both at the same time):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white border border-zinc-200 rounded-xl p-4 space-y-1.5">
                  <span className="text-xs font-semibold text-zinc-900">OpenAI-Compatible &amp; Usage Routes</span>
                  <code className="block font-mono text-xs bg-[#FAF9F7] border border-zinc-200 rounded-lg px-3 py-2 text-[#6D28D9]">
                    Authorization: Bearer sk_live_YOUR_KEY
                  </code>
                </div>
                <div className="bg-white border border-zinc-200 rounded-xl p-4 space-y-1.5">
                  <span className="text-xs font-semibold text-zinc-900">Anthropic Messages Routes</span>
                  <code className="block font-mono text-xs bg-[#FAF9F7] border border-zinc-200 rounded-lg px-3 py-2 text-[#6D28D9]">
                    x-api-key: sk_live_YOUR_KEY
                  </code>
                </div>
              </div>
            </section>

            {/* 4. IDE & CLI INTEGRATIONS */}
            <section id="ide-cli" className="scroll-mt-24 space-y-4 pt-6 border-t border-zinc-200">
              <div>
                <h2 className="font-display text-2xl font-bold text-zinc-950">Connect Your IDE &amp; CLI</h2>
                <p className="text-sm text-zinc-600 mt-1">
                  Pick your tool below for copy-paste configuration.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['claude-code', 'Claude Code CLI'],
                    ['codex', 'Codex CLI'],
                    ['cursor', 'Cursor / Windsurf'],
                    ['cline', 'Cline / Roo Code'],
                    ['opencode', 'OpenCode'],
                  ] as [ClientTab, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveClient(id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      activeClient === id
                        ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {activeClient === 'claude-code' && (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-600">
                    Use <code className="font-mono bg-zinc-100 px-1 rounded">ANTHROPIC_AUTH_TOKEN</code> and bare <code className="font-mono bg-zinc-100 px-1 rounded">https://lightningapi.pro</code> (no <code className="font-mono">/v1</code>). Models support <code className="font-mono">[1m]</code> twins and family aliases (<code className="font-mono">opus</code>, <code className="font-mono">sonnet</code>, <code className="font-mono">haiku</code>).
                  </p>
                  <CodeBlock
                    label="~/.claude/settings.json"
                    code={`{
  "env": {
    "ANTHROPIC_AUTH_TOKEN": "sk_live_YOUR_KEY",
    "ANTHROPIC_BASE_URL": "https://lightningapi.pro",
    "ANTHROPIC_MODEL": "claude-sonnet-5.5",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "claude-haiku-5.5",
    "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1"
  }
}`}
                  />
                </div>
              )}

              {activeClient === 'codex' && (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-600">
                    Codex uses the OpenAI Responses API (<code className="font-mono">/v1/responses</code>) with <code className="font-mono">https://lightningapi.pro/v1</code>.
                  </p>
                  <CodeBlock
                    label="~/.codex/config.toml"
                    code={`model_provider = "lightningapi"
model = "gpt-4o"

[model_providers.lightningapi]
name = "LightningAPI"
base_url = "https://lightningapi.pro/v1"
env_key = "LIGHTNING_API_KEY"
wire_api = "responses"`}
                  />
                </div>
              )}

              {activeClient === 'cursor' && (
                <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-2 text-xs text-zinc-700">
                  <p className="font-semibold text-zinc-950 text-sm">Cursor &amp; Windsurf Settings</p>
                  <ol className="list-decimal pl-5 space-y-1">
                    <li>Open <strong>Settings → Models</strong> (or AI Provider settings).</li>
                    <li>Enable <strong>Override OpenAI Base URL</strong> and set it to <code className="font-mono text-[#6D28D9]">https://lightningapi.pro/v1</code>.</li>
                    <li>Paste your LightningAPI key into the API Key field and add your model ID (e.g. <code className="font-mono">claude-sonnet-5.5</code> or <code className="font-mono">gpt-4o</code>).</li>
                  </ol>
                </div>
              )}

              {activeClient === 'cline' && (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-600">
                    Paste your raw key in the API Key field and leave custom headers empty so duplicate auth headers are never sent.
                  </p>
                  <CodeBlock
                    label="VS Code settings.json (Cline / Roo Code)"
                    code={`{
  "cline.apiProvider": "anthropic",
  "cline.anthropicBaseUrl": "https://lightningapi.pro",
  "cline.apiKey": "sk_live_YOUR_KEY"
}`}
                  />
                </div>
              )}

              {activeClient === 'opencode' && (
                <CodeBlock
                  label="~/.config/opencode/opencode.json"
                  code={`{
  "provider": {
    "lightningapi": {
      "npm": "@ai-sdk/openai-compatible",
      "options": {
        "baseURL": "https://lightningapi.pro/v1",
        "apiKey": "sk_live_YOUR_KEY"
      }
    }
  }
}`}
                />
              )}
            </section>

            {/* 5. SDK & CODE EXAMPLES */}
            <section id="code-examples" className="scroll-mt-24 space-y-4 pt-6 border-t border-zinc-200">
              <div>
                <h2 className="font-display text-2xl font-bold text-zinc-950">Code Examples</h2>
                <p className="text-sm text-zinc-600 mt-1">
                  Quick-start requests across cURL, Windows PowerShell, Python, and Node.js.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['curl', 'cURL (macOS / Linux)'],
                    ['powershell', 'PowerShell (Windows)'],
                    ['python', 'Python SDK'],
                    ['node', 'Node.js / TypeScript'],
                  ] as [LangTab, string][]
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveLang(id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      activeLang === id
                        ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {activeLang === 'curl' && (
                <CodeBlock
                  label="bash"
                  code={`curl https://lightningapi.pro/v1/chat/completions \\
  -H "Authorization: Bearer sk_live_YOUR_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "claude-sonnet-5.5",
    "messages": [{ "role": "user", "content": "Hello!" }]
  }'`}
                />
              )}

              {activeLang === 'powershell' && (
                <CodeBlock
                  label="Windows PowerShell"
                  code={`$headers = @{
  "Authorization" = "Bearer sk_live_YOUR_KEY"
  "Content-Type"  = "application/json"
}
$body = @{
  model    = "claude-sonnet-5.5"
  messages = @(@{ role = "user"; content = "Hello!" })
} | ConvertTo-Json -Depth 4

Invoke-RestMethod -Uri "https://lightningapi.pro/v1/chat/completions" -Method Post -Headers $headers -Body $body`}
                />
              )}

              {activeLang === 'python' && (
                <CodeBlock
                  label="python (pip install openai)"
                  code={`from openai import OpenAI

client = OpenAI(
    api_key="sk_live_YOUR_KEY",
    base_url="https://lightningapi.pro/v1",
)

resp = client.chat.completions.create(
    model="claude-sonnet-5.5",
    messages=[{"role": "user", "content": "Hello!"}],
    stream=False,
)
print(resp.choices[0].message.content)`}
                />
              )}

              {activeLang === 'node' && (
                <CodeBlock
                  label="typescript (npm install openai)"
                  code={`import OpenAI from "openai";

const client = new OpenAI({
  apiKey: "sk_live_YOUR_KEY",
  baseURL: "https://lightningapi.pro/v1",
});

const resp = await client.chat.completions.create({
  model: "gpt-4o",
  messages: [{ role: "user", content: "Hello!" }],
});
console.log(resp.choices[0].message.content);`}
                />
              )}
            </section>

            {/* 6. API REFERENCE */}
            <section className="scroll-mt-24 space-y-6 pt-6 border-t border-zinc-200">
              <h2 className="font-display text-2xl font-bold text-zinc-950">API Reference</h2>

              <div id="ep-chat" className="scroll-mt-24 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-mono font-bold">POST</span>
                  <code className="font-mono text-sm font-bold text-zinc-950">/v1/chat/completions</code>
                  <span className="text-[11px] text-zinc-500 ml-auto">OpenAI-compatible · SSE Streaming &amp; Tools</span>
                </div>
                <p className="text-xs text-zinc-600">
                  Standard chat completions supporting <code className="font-mono">stream: true</code>, <code className="font-mono">tools</code>, <code className="font-mono">temperature</code>, <code className="font-mono">max_tokens</code>, and <code className="font-mono">stop</code>.
                </p>
              </div>

              <div id="ep-responses" className="scroll-mt-24 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-mono font-bold">POST</span>
                  <code className="font-mono text-sm font-bold text-zinc-950">/v1/responses</code>
                  <span className="text-[11px] text-zinc-500 ml-auto">Codex &amp; Responses API</span>
                </div>
                <p className="text-xs text-zinc-600">
                  Supports <code className="font-mono">input</code>, <code className="font-mono">max_output_tokens</code>, <code className="font-mono">stream</code>, and <code className="font-mono">function_call_output</code> with <code className="font-mono">call_id</code>.
                </p>
              </div>

              <div id="ep-messages" className="scroll-mt-24 bg-white border border-zinc-200 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-mono font-bold">POST</span>
                  <code className="font-mono text-sm font-bold text-zinc-950">/v1/messages</code>
                  <span className="text-[11px] text-zinc-500 ml-auto">Anthropic-native · Claude Code</span>
                </div>
                <p className="text-xs text-zinc-600">
                  Accepts <code className="font-mono">x-api-key</code> or <code className="font-mono">Authorization: Bearer</code> plus <code className="font-mono">anthropic-version: 2023-06-01</code>. Streams standard Anthropic SSE events (<code className="font-mono">message_start</code>, <code className="font-mono">content_block_delta</code>, <code className="font-mono">message_stop</code>).
                </p>
              </div>

              <div id="ep-count" className="scroll-mt-24 bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-mono font-bold">POST</span>
                  <code className="font-mono text-sm font-bold text-zinc-950">/v1/messages/count_tokens</code>
                </div>
                <p className="text-xs text-zinc-600">Estimates input token count before sending a generation request (no generation tokens billed).</p>
              </div>

              <div id="ep-models" className="scroll-mt-24 bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-violet-50 text-[#6D28D9] border border-violet-200 text-xs font-mono font-bold">GET</span>
                  <code className="font-mono text-sm font-bold text-zinc-950">/v1/models</code>
                </div>
                <p className="text-xs text-zinc-600">
                  Returns models authorized for your API key. Browse the full directory on <Link to="/models" className="text-[#6D28D9] font-medium hover:underline">Models</Link>.
                </p>
              </div>

              <div id="ep-usage" className="scroll-mt-24 bg-white border border-zinc-200 rounded-2xl p-5 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-violet-50 text-[#6D28D9] border border-violet-200 text-xs font-mono font-bold">GET</span>
                  <code className="font-mono text-sm font-bold text-zinc-950">/v1/usage</code>
                  <span className="text-xs text-zinc-400">or</span>
                  <code className="font-mono text-sm font-bold text-zinc-950">/api/key-status?key=YOUR_KEY</code>
                </div>
                <p className="text-xs text-zinc-600">
                  Returns live remaining credits/tokens, 5-hour rolling window reset timestamp, rate limits, and request counts. You can also check visually on <Link to="/check-key" className="text-[#6D28D9] font-medium hover:underline">Check Key</Link>.
                </p>
              </div>
            </section>

            {/* 7. RATE LIMITS, ERRORS & TROUBLESHOOTING */}
            <section id="rate-limits" className="scroll-mt-24 space-y-4 pt-6 border-t border-zinc-200">
              <h2 className="font-display text-2xl font-bold text-zinc-950">Rate Limits &amp; Errors</h2>
              <p className="text-sm text-zinc-600">
                Responses include <code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">X-RateLimit-Limit-Requests</code>,{' '}
                <code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">X-RateLimit-Remaining-Requests</code>, and{' '}
                <code className="font-mono text-xs bg-zinc-100 px-1.5 py-0.5 rounded">X-RateLimit-Reset-Requests</code>. On <code className="font-mono text-xs">429</code>, respect <code className="font-mono text-xs">Retry-After</code> with exponential backoff.
              </p>

              <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF9F7] border-b border-zinc-200 text-zinc-500">
                    <tr>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Meaning</th>
                      <th className="px-4 py-2.5">Fix</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    <tr>
                      <td className="px-4 py-2.5 font-mono font-bold text-zinc-900">401</td>
                      <td className="px-4 py-2.5 text-zinc-600">Invalid or missing API key</td>
                      <td className="px-4 py-2.5 text-zinc-600">Check key in Dashboard → API Keys; send only one auth header</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono font-bold text-zinc-900">402</td>
                      <td className="px-4 py-2.5 text-zinc-600">Insufficient credits or token balance</td>
                      <td className="px-4 py-2.5 text-zinc-600">Purchase a top-up or new pack on Pricing</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono font-bold text-zinc-900">403</td>
                      <td className="px-4 py-2.5 text-zinc-600">Model not included in your plan or key expired</td>
                      <td className="px-4 py-2.5 text-zinc-600">Call a model supported by your plan category</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono font-bold text-zinc-900">429</td>
                      <td className="px-4 py-2.5 text-zinc-600">RPM / concurrency limit or 5h window cap reached</td>
                      <td className="px-4 py-2.5 text-zinc-600">Wait for Retry-After or 5h rolling window replenish</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-2.5 font-mono font-bold text-zinc-900">502 / 504</td>
                      <td className="px-4 py-2.5 text-zinc-600">Upstream timeout or temporary unavailability</td>
                      <td className="px-4 py-2.5 text-zinc-600">Retry with backoff; check <Link to="/status" className="text-[#6D28D9] hover:underline">Status</Link></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section id="troubleshooting" className="scroll-mt-24 space-y-4 pt-6 border-t border-zinc-200">
              <h2 className="font-display text-2xl font-bold text-zinc-950 flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-[#6D28D9]" />
                <span>Troubleshooting</span>
              </h2>
              <div className="space-y-3">
                {[
                  {
                    q: '404 Not Found when calling /v1/messages or /chat/completions?',
                    a: 'Make sure OpenAI SDKs/Cursor use https://lightningapi.pro/v1 while Claude Code/Anthropic SDKs use https://lightningapi.pro (without /v1).',
                  },
                  {
                    q: '403 Model not authorized for this API key?',
                    a: 'Each plan is scoped to its purchased model family (e.g. Claude, OpenAI, or Local). Check your key scope on /check-key or Dashboard → API Keys.',
                  },
                  {
                    q: '5-Hour rolling window reached 100%?',
                    a: 'Usage from more than 5 hours ago automatically frees up. Check your exact reset countdown on /check-key.',
                  },
                  {
                    q: 'Changes in IDE settings not taking effect?',
                    a: 'Fully restart Cursor, VS Code, or your terminal session after updating environment variables or settings.json.',
                  },
                ].map((item) => (
                  <div key={item.q} className="bg-white border border-zinc-200 rounded-xl p-4 space-y-1">
                    <h3 className="text-sm font-bold text-zinc-950">{item.q}</h3>
                    <p className="text-xs text-zinc-600">{item.a}</p>
                  </div>
                ))}
              </div>

              <div className="pt-2">
                <Link to="/pricing" className="ui-button-brand text-xs px-4 gap-1.5">
                  <span>View Plans &amp; Pricing</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};

export default DocsPage;
