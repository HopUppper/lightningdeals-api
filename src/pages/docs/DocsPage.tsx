import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  Zap,
  AlertTriangle,
} from 'lucide-react';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';
import { SupportWidget } from '../../components/SupportWidget';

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
    <div className="rounded-xl border-2 border-[#18181B] bg-[#18181B] text-[#FAF9F7] overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-zinc-800 bg-black/40 text-[11px] font-mono text-zinc-400">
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

const RevealSection: React.FC<{
  id: string;
  children: React.ReactNode;
}> = ({ id, children }) => (
  <motion.section
    id={id}
    initial={{ opacity: 0, y: 18 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.06 }}
    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    className="scroll-mt-24 rounded-2xl border-2 border-[#18181B] bg-white p-5 sm:p-7 shadow-[4px_4px_0_0_#18181B] space-y-5"
  >
    {children}
  </motion.section>
);

const TOC_GROUPS = [
  {
    title: 'Getting Started',
    icon: BookOpen,
    items: [
      { id: 'overview', label: 'Quick Start & CLI' },
      { id: 'base-urls', label: 'Base URLs & Plan Modes' },
      { id: 'authentication', label: 'Authentication & Headers' },
    ],
  },
  {
    title: 'Clients & SDKs',
    icon: Wrench,
    items: [
      { id: 'ide-cli', label: 'IDE & CLI Tool Setup' },
      { id: 'code-examples', label: 'cURL, PowerShell, Python & Node' },
    ],
  },
  {
    title: 'API Reference',
    icon: Code2,
    items: [
      { id: 'ep-messages', label: 'POST /v1/messages' },
      { id: 'ep-chat', label: 'POST /v1/chat/completions' },
      { id: 'ep-responses', label: 'POST /v1/responses (Codex)' },
      { id: 'ep-models', label: 'GET /v1/models & Usage' },
    ],
  },
  {
    title: 'Advanced & Help',
    icon: ShieldCheck,
    items: [
      { id: 'thinking-streaming', label: 'Thinking, Effort & Streaming' },
      { id: 'rate-limits', label: 'Rate Limits & Error Codes' },
      { id: 'troubleshooting', label: 'Troubleshooting Playbook' },
    ],
  },
];

type ClientTab = 'claude-code' | 'codex' | 'opencode' | 'cursor' | 'cline-roo' | 'continue';
type LangTab = 'curl' | 'powershell' | 'python' | 'node';

const CLIENT_GUIDES: Record<
  ClientTab,
  { title: string; path: string; notes: string[]; code: string; label: string }
> = {
  'claude-code': {
    title: 'Claude Code CLI & VS Code Extension',
    path: '~/.claude/settings.json (Windows: %USERPROFILE%\\.claude\\settings.json)',
    notes: [
      'Use origin only (https://lightningapi.pro) — do NOT append /v1.',
      'Set ANTHROPIC_DEFAULT_HAIKU_MODEL so background sub-tasks use a model included in your plan.',
      'Remove any top-level "model": "opus" override if you want ANTHROPIC_MODEL to take precedence, and never set both ANTHROPIC_AUTH_TOKEN and ANTHROPIC_API_KEY.',
    ],
    label: '~/.claude/settings.json',
    code: `{
  "env": {
    "ANTHROPIC_AUTH_TOKEN": "sk_live_YOUR_KEY",
    "ANTHROPIC_BASE_URL": "https://lightningapi.pro",
    "ANTHROPIC_MODEL": "claude-sonnet-5.5",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "claude-opus-5.5",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "claude-sonnet-5.5",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "claude-haiku-5.5",
    "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC": "1"
  }
}`,
  },
  codex: {
    title: 'Codex CLI & Codex VS Code Extension',
    path: '~/.codex/config.toml (or $CODEX_HOME/config.toml)',
    notes: [
      'Keep model_provider, model, and model_reasoning_effort at the top of the file above any [table].',
      'wire_api = "responses" is required for current Codex CLI/IDE versions.',
      'Using experimental_bearer_token with requires_openai_auth = false prevents GUI/IDE "Missing environment variable" errors.',
    ],
    label: '~/.codex/config.toml',
    code: `model_provider = "lightningapi"
model = "gpt-6.1-sol"
model_reasoning_effort = "high"

[model_providers.lightningapi]
name = "LightningAPI"
base_url = "https://lightningapi.pro/v1"
wire_api = "responses"
requires_openai_auth = false
experimental_bearer_token = "sk_live_YOUR_KEY"`,
  },
  opencode: {
    title: 'OpenCode',
    path: '~/.config/opencode/opencode.json',
    notes: [
      'Use https://lightningapi.pro/v1 as baseURL.',
      'If a long file edit triggers "Response still truncated after two output token limit continuations", lower effort from High to Medium so reasoning tokens do not exhaust max_tokens.',
    ],
    label: '~/.config/opencode/opencode.json',
    code: `{
  "$schema": "https://opencode.ai/config.json",
  "provider": {
    "lightningapi": {
      "npm": "@ai-sdk/anthropic",
      "options": {
        "baseURL": "https://lightningapi.pro/v1",
        "apiKey": "sk_live_YOUR_KEY"
      }
    }
  },
  "model": "lightningapi/claude-sonnet-5.5"
}`,
  },
  cursor: {
    title: 'Cursor & Windsurf',
    path: 'Settings → Models → Override OpenAI Base URL',
    notes: [
      'Use https://lightningapi.pro/v1 with your sk_live_ key.',
      'Add exact model IDs from /models (for example claude-sonnet-5.5 or gpt-4o). Note that Cursor updates can occasionally reset custom base URLs.',
    ],
    label: 'Cursor / Windsurf Settings',
    code: `OpenAI Base URL: https://lightningapi.pro/v1
API Key:         sk_live_YOUR_KEY
Custom Model ID: claude-sonnet-5.5`,
  },
  'cline-roo': {
    title: 'Cline & Roo Code (VS Code)',
    path: 'Extension Settings → API Provider',
    notes: [
      'Paste your raw sk_live_ key only — never prefix "Bearer " and never add duplicate custom Authorization or x-api-key headers.',
      'In Cline, switch from Plan (read-only) to Act mode to edit files. In Roo Code, use Code or Debug mode for terminal tools.',
      'For Anthropic provider mode use https://lightningapi.pro (no /v1); for OpenAI-compatible mode use https://lightningapi.pro/v1.',
    ],
    label: 'Cline / Roo Code Provider Config',
    code: `Provider:  Anthropic (or OpenAI Compatible)
Base URL:  https://lightningapi.pro      (or /v1 for OpenAI mode)
API Key:   sk_live_YOUR_KEY
Model ID:  claude-sonnet-5.5`,
  },
  continue: {
    title: 'Continue (VS Code)',
    path: '~/.continue/config.yaml',
    notes: [
      'Set useResponsesApi: false and apiType: openai-compatible with https://lightningapi.pro/v1.',
      'Store your key in ~/.continue/.env as LIGHTNING_API_KEY=sk_live_... and reference it via secrets.',
    ],
    label: '~/.continue/config.yaml',
    code: `name: LightningAPI Config
version: 1.0.0
schema: v1
models:
  - name: Claude Sonnet 5.5
    provider: openai
    model: claude-sonnet-5.5
    apiBase: https://lightningapi.pro/v1
    apiKey: \${{ secrets.LIGHTNING_API_KEY }}
    useResponsesApi: false
    roles: [chat, edit]`,
  },
};

const CODE_EXAMPLES: Record<LangTab, { label: string; code: string }> = {
  curl: {
    label: 'Anthropic Messages (cURL)',
    code: `curl -N https://lightningapi.pro/v1/messages \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: sk_live_YOUR_KEY" \\
  -H "anthropic-version: 2023-06-01" \\
  -d '{
    "model": "claude-sonnet-5.5",
    "max_tokens": 512,
    "stream": true,
    "messages": [{"role": "user", "content": "Hello!"}]
  }'`,
  },
  powershell: {
    label: 'Windows PowerShell (curl.exe + body.json)',
    code: `# PowerShell aliases "curl" to Invoke-WebRequest and strips inner quotes.
# Always use curl.exe with a JSON file:
@'
{
  "model": "claude-sonnet-5.5",
  "max_tokens": 256,
  "stream": true,
  "messages": [{"role": "user", "content": "Reply with OK"}]
}
'@ | Set-Content -Encoding utf8 body.json

curl.exe -N https://lightningapi.pro/v1/messages \`
  -H "Content-Type: application/json" \`
  -H "x-api-key: sk_live_YOUR_KEY" \`
  -H "anthropic-version: 2023-06-01" \`
  --data-binary "@body.json"`,
  },
  python: {
    label: 'Python (OpenAI & Anthropic SDKs)',
    code: `# Option A: Anthropic SDK (no /v1 in base_url)
from anthropic import Anthropic
client = Anthropic(
    api_key="sk_live_YOUR_KEY",
    base_url="https://lightningapi.pro",
)
msg = client.messages.create(
    model="claude-sonnet-5.5",
    max_tokens=512,
    messages=[{"role": "user", "content": "Explain SSE in 2 lines."}],
)
print(msg.content[0].text)

# Option B: OpenAI SDK (include /v1 in base_url)
from openai import OpenAI
oai = OpenAI(
    api_key="sk_live_YOUR_KEY",
    base_url="https://lightningapi.pro/v1",
)
res = oai.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "Explain SSE in 2 lines."}],
)`,
  },
  node: {
    label: 'Node.js / TypeScript',
    code: `import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.LIGHTNING_API_KEY,
  baseURL: 'https://lightningapi.pro', // Origin only for Anthropic SDK
});

const stream = await client.messages.create({
  model: 'claude-sonnet-5.5',
  max_tokens: 1024,
  stream: true,
  messages: [{ role: 'user', content: 'Write a debounce helper in TS.' }],
});

for await (const event of stream) {
  if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
    process.stdout.write(event.delta.text);
  }
}`,
  },
};

export const DocsPage: React.FC = () => {
  const [activeClient, setActiveClient] = useState<ClientTab>('claude-code');
  const [activeLang, setActiveLang] = useState<LangTab>('curl');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('overview');

  useEffect(() => {
    const ids = TOC_GROUPS.flatMap((g) => g.items.map((i) => i.id));
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0.01 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const currentClient = CLIENT_GUIDES[activeClient];
  const currentCode = CODE_EXAMPLES[activeLang];

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#18181B] font-sans antialiased flex flex-col selection:bg-violet-500/15 selection:text-violet-900">
      <SiteHeader />

      {/* Editorial Hero — Matches Homepage, /models, /how-it-works & /pricing */}
      <section className="border-b-2 border-[#18181B] ax-bg-grid py-10 sm:py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-[1.06] tracking-tight text-[#18181B]">
              Documentation
            </h1>
            <p className="text-sm sm:text-base text-[#52525B] leading-relaxed max-w-xl">
              Complete integration guide for Claude Code, Codex, OpenCode, Cursor, Python, and Node—plus API specs, rate-limit headers, and troubleshooting.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link to="/pricing" className="ax-pill-accent px-5 py-2.5 text-xs sm:text-sm">
              <span>Explore Plans</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/check-key" className="ax-pill-secondary px-5 py-2.5 text-xs sm:text-sm">
              <span>Check Key &amp; Run Live Test</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="flex-1 bg-[#F3F2EF]">
        <main id="main-content" className="mx-auto max-w-6xl w-full px-4 sm:px-6 py-8 sm:py-12">
          {/* Mobile TOC Toggle */}
          <div className="lg:hidden mb-6">
            <button
              type="button"
              onClick={() => setMobileTocOpen(!mobileTocOpen)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-white border-2 border-[#18181B] shadow-[3px_3px_0_0_#18181B] text-sm font-bold text-[#18181B] cursor-pointer"
            >
              <span>Documentation Contents</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${mobileTocOpen ? 'rotate-180' : ''}`} />
            </button>
            {mobileTocOpen && (
              <div className="mt-2 p-4 rounded-2xl bg-white border-2 border-[#18181B] shadow-[4px_4px_0_0_#18181B] space-y-3">
                {TOC_GROUPS.map((g) => (
                  <div key={g.title} className="space-y-1">
                    <div className="text-[11px] font-mono font-bold uppercase text-zinc-500">{g.title}</div>
                    {g.items.map((item) => (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        onClick={() => setMobileTocOpen(false)}
                        className="block py-1 text-xs font-semibold text-[#18181B] hover:text-[#6D28D9]"
                      >
                        {item.label}
                      </a>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Sticky Editorial Sidebar TOC */}
            <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-24">
              <div className="rounded-2xl border-2 border-[#18181B] bg-white p-4 shadow-[4px_4px_0_0_#18181B] space-y-5">
                {TOC_GROUPS.map((group) => {
                  const Icon = group.icon;
                  return (
                    <div key={group.title} className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500 px-2">
                        <Icon className="w-3.5 h-3.5 text-[#6D28D9]" />
                        <span>{group.title}</span>
                      </div>
                      <nav className="space-y-0.5">
                        {group.items.map((item) => {
                          const isActive = activeSection === item.id;
                          return (
                            <a
                              key={item.id}
                              href={`#${item.id}`}
                              className={`block px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                isActive
                                  ? 'bg-[#18181B] text-white'
                                  : 'text-[#52525B] hover:bg-[#FAF9F7] hover:text-[#18181B]'
                              }`}
                            >
                              {item.label}
                            </a>
                          );
                        })}
                      </nav>
                    </div>
                  );
                })}
              </div>
            </aside>

            {/* Main Documentation Content */}
            <div className="lg:col-span-9 space-y-6 min-w-0">
              {/* 1. Quick Start & Automated CLI */}
              <RevealSection id="overview">
                <div className="space-y-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                    01 · Quick Start
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Zero-Friction CLI Setup
                  </h2>
                  <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                    The fastest way to configure Claude Code, Cursor, VS Code, or Codex is our interactive CLI wizard. It validates your key, backs up existing files, removes conflicting overrides, and verifies live streaming output.
                  </p>
                </div>

                <CodeBlock
                  label="Run from any terminal (macOS, Linux, or Windows PowerShell)"
                  code={`# 1. Interactive setup wizard (auto-detects installed tools)
npx lightning-deals@latest

# 2. Run live diagnostics & auto-fix conflicting settings.json keys
npx lightning-deals@latest doctor --fix

# 3. Switch default model anytime
npx lightning-deals@latest model claude-sonnet-5.5`}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-zinc-200 space-y-1">
                    <div className="font-bold text-[#18181B]">macOS / Linux Tip</div>
                    <p className="text-[#52525B]">
                      Always run with <code className="font-mono text-[#6D28D9]">@latest</code> so you pull the newest endpoint &amp; model mappings.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-zinc-200 space-y-1">
                    <div className="font-bold text-[#18181B]">Windows PowerShell Tip</div>
                    <p className="text-[#52525B]">
                      If PowerShell blocks <code className="font-mono">.ps1</code> wrappers, run <code className="font-mono text-[#6D28D9]">npx.cmd lightning-deals@latest</code>.
                    </p>
                  </div>
                </div>
              </RevealSection>

              {/* 2. Base URLs & Plan Modes */}
              <RevealSection id="base-urls">
                <div className="space-y-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                    02 · Routing &amp; Plan Modes
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Base URLs &amp; Billing Architectures
                  </h2>
                  <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                    Using the right base URL format for your client avoids 90% of setup errors:
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl border-2 border-[#18181B] bg-[#FAF9F7] space-y-1.5">
                    <div className="font-mono text-[11px] font-bold text-[#6D28D9] uppercase">Anthropic Native Clients</div>
                    <div className="font-mono font-bold text-sm text-[#18181B]">https://lightningapi.pro</div>
                    <p className="text-[#52525B] leading-relaxed">
                      <strong>No <code className="font-mono">/v1</code> suffix.</strong> Claude Code, Claude Desktop, and Anthropic SDKs append <code className="font-mono">/v1/messages</code> automatically.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl border-2 border-[#18181B] bg-[#FAF9F7] space-y-1.5">
                    <div className="font-mono text-[11px] font-bold text-emerald-700 uppercase">OpenAI-Compatible &amp; Codex</div>
                    <div className="font-mono font-bold text-sm text-[#18181B]">https://lightningapi.pro/v1</div>
                    <p className="text-[#52525B] leading-relaxed">
                      <strong>Include <code className="font-mono">/v1</code>.</strong> Required for Codex CLI/IDE, OpenCode, Cursor, Windsurf, Cline, Roo Code, Continue, and OpenAI SDKs.
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 divide-y divide-zinc-200 text-xs overflow-hidden">
                  <div className="p-3.5 bg-[#FAF9F7] font-bold text-[#18181B]">How the 3 Plan Architectures Differ</div>
                  <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <strong className="text-[#18181B]">5-Hour Rolling Window (Claude Max / Codex)</strong>
                      <p className="text-[#52525B]">Quota refills automatically 5 hours after each request ages out. Ideal for daily coding sessions.</p>
                    </div>
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-[#6D28D9] shrink-0">Sliding 5h</span>
                  </div>
                  <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <strong className="text-[#18181B]">API Credit Wallet (Claude + OpenAI)</strong>
                      <p className="text-[#52525B]">Prepaid USD balance deducted per input/output token. No 5-hour cap; 365-day validity.</p>
                    </div>
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 shrink-0">Pay-as-you-go</span>
                  </div>
                  <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <strong className="text-[#18181B]">Consumable Token Packs (OpenAI / Claude / Local)</strong>
                      <p className="text-[#52525B]">Fixed token pool (e.g. 10M, 50M, 100M) dedicated to a specific model family until depleted.</p>
                    </div>
                    <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-zinc-100 border border-zinc-300 text-[#18181B] shrink-0">Fixed Pool</span>
                  </div>
                </div>
              </RevealSection>

              {/* 3. Authentication & Headers */}
              <RevealSection id="authentication">
                <div className="space-y-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                    03 · Authentication
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Headers &amp; Key Hygiene
                  </h2>
                  <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                    Send <strong>one</strong> authentication header per request—never send both <code className="font-mono">Authorization</code> and <code className="font-mono">x-api-key</code> together, as duplicate headers trigger auth conflict warnings or 401 errors in strict clients.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                  <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-zinc-200">
                    <div className="text-zinc-500 text-[10px] uppercase mb-1">OpenAI / Responses / Usage</div>
                    <div className="text-[#18181B] font-bold">Authorization: Bearer sk_live_...</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#FAF9F7] border border-zinc-200">
                    <div className="text-zinc-500 text-[10px] uppercase mb-1">Anthropic /v1/messages</div>
                    <div className="text-[#18181B] font-bold">x-api-key: sk_live_...</div>
                  </div>
                </div>
              </RevealSection>

              {/* 4. IDE & CLI Setup */}
              <RevealSection id="ide-cli">
                <div className="space-y-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                    04 · Client Guides
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    IDE &amp; CLI Configuration
                  </h2>
                  <p className="text-xs sm:text-sm text-[#52525B]">
                    Select your tool below for the exact config path, working snippet, and tool-specific gotchas.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['claude-code', 'Claude Code'],
                      ['codex', 'Codex CLI / IDE'],
                      ['opencode', 'OpenCode'],
                      ['cursor', 'Cursor / Windsurf'],
                      ['cline-roo', 'Cline & Roo Code'],
                      ['continue', 'Continue'],
                    ] as [ClientTab, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveClient(id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        activeClient === id
                          ? 'bg-[#18181B] text-white border-[#18181B]'
                          : 'bg-[#FAF9F7] text-[#52525B] border-zinc-300 hover:border-[#18181B] hover:text-[#18181B]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-base font-extrabold text-[#18181B]">{currentClient.title}</h3>
                    <p className="text-xs font-mono text-[#6D28D9]">{currentClient.path}</p>
                  </div>
                  <ul className="space-y-1.5 text-xs text-[#52525B] list-disc pl-5">
                    {currentClient.notes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                  <CodeBlock label={currentClient.label} code={currentClient.code} />
                </div>
              </RevealSection>

              {/* 5. SDK & Code Examples */}
              <RevealSection id="code-examples">
                <div className="space-y-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                    05 · SDKs &amp; HTTP
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    cURL, PowerShell, Python &amp; Node
                  </h2>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['curl', 'cURL'],
                      ['powershell', 'Windows PowerShell'],
                      ['python', 'Python SDK'],
                      ['node', 'Node / TypeScript'],
                    ] as [LangTab, string][]
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveLang(id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        activeLang === id
                          ? 'bg-[#6D28D9] text-white border-[#18181B]'
                          : 'bg-[#FAF9F7] text-[#52525B] border-zinc-300 hover:border-[#18181B] hover:text-[#18181B]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <CodeBlock label={currentCode.label} code={currentCode.code} />
              </RevealSection>

              {/* 6. API Reference */}
              <RevealSection id="ep-messages">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                  06 · API Reference
                </span>
                <h2 className="font-display text-2xl font-extrabold text-[#18181B]">
                  POST /v1/messages &amp; /v1/messages/count_tokens
                </h2>
                <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                  Full Anthropic Messages API compatibility. Requires <code className="font-mono">model</code>, <code className="font-mono">messages</code>, and <code className="font-mono">anthropic-version: 2023-06-01</code>. Supports <code className="font-mono">stream: true</code>, tool calling, vision (<code className="font-mono">image</code> blocks), and <code className="font-mono">thinking</code>. Use <code className="font-mono">POST /v1/messages/count_tokens</code> to pre-estimate input tokens without deducting credits.
                </p>
              </RevealSection>

              <RevealSection id="ep-chat">
                <h2 className="font-display text-2xl font-extrabold text-[#18181B]">
                  POST /v1/chat/completions
                </h2>
                <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                  Standard OpenAI Chat Completions endpoint supporting <code className="font-mono">stream: true</code>, <code className="font-mono">temperature</code> (0–2), <code className="font-mono">top_p</code>, <code className="font-mono">tools</code> (function calling), <code className="font-mono">stop</code>, and <code className="font-mono">image_url</code> parts for vision models. Provider routing is determined automatically from the <code className="font-mono">model</code> field.
                </p>
              </RevealSection>

              <RevealSection id="ep-responses">
                <h2 className="font-display text-2xl font-extrabold text-[#18181B]">
                  POST /v1/responses (Codex &amp; Reasoning)
                </h2>
                <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                  OpenAI Responses API required by modern Codex CLI/IDE. Accepts <code className="font-mono">model</code>, <code className="font-mono">input</code>, <code className="font-mono">max_output_tokens</code>, <code className="font-mono">reasoning: {'{ effort }'}</code>, and function tools (<code className="font-mono">function_call</code> / <code className="font-mono">function_call_output</code>). Streaming emits <code className="font-mono">response.created</code> → <code className="font-mono">response.output_item.added</code> → <code className="font-mono">response.output_text.delta</code> → <code className="font-mono">response.completed</code>.
                </p>
              </RevealSection>

              <RevealSection id="ep-models">
                <h2 className="font-display text-2xl font-extrabold text-[#18181B]">
                  GET /v1/models &amp; Key Status
                </h2>
                <p className="text-xs sm:text-sm text-[#52525B] leading-relaxed">
                  Pass <code className="font-mono">Authorization: Bearer sk_live_...</code> to <code className="font-mono">GET /v1/models</code> to retrieve only the models authorized for your key—complete with <code className="font-mono">context_window</code>, capabilities, and <code className="font-mono">[1m]</code> twin IDs for Claude Code. Check remaining credits, tokens, or 5-hour rolling reset timers anytime at{' '}
                  <Link to="/check-key" className="text-[#6D28D9] font-bold hover:underline">
                    /check-key
                  </Link>{' '}
                  or <code className="font-mono">GET /api/key-status?key=...</code>.
                </p>
              </RevealSection>

              {/* 7. Thinking, Effort & Streaming */}
              <RevealSection id="thinking-streaming">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                  07 · Advanced Controls
                </span>
                <h2 className="font-display text-2xl font-extrabold text-[#18181B]">
                  Thinking, Reasoning Effort &amp; Streaming
                </h2>
                <div className="space-y-3 text-xs sm:text-sm text-[#52525B] leading-relaxed">
                  <p>
                    <strong className="text-[#18181B]">Reasoning Effort Trade-Off:</strong> Higher effort (<code className="font-mono">high</code> / <code className="font-mono">xhigh</code>) generates more internal thinking tokens before answering. On 5-hour rolling plans and credit wallets, this consumes quota faster and can hit output token limits on very large file writes—use <code className="font-mono">medium</code> for everyday coding.
                  </p>
                  <p>
                    <strong className="text-[#18181B]">Claude Code Adaptive Thinking:</strong> To disable adaptive thinking in Claude Code, use the official <code className="font-mono">CLAUDE_CODE_DISABLE_ADAPTIVE_THINKING=1</code> env var (not <code className="font-mono">CLAUDE_CODE_DISABLE_THINKING</code>).
                  </p>
                  <p>
                    <strong className="text-[#18181B]">Streaming &amp; Cancellation:</strong> SSE streams run unbuffered with a 5-minute request ceiling. Closing the HTTP connection cancels upstream generation immediately (tokens generated up to disconnect are still accounted).
                  </p>
                </div>
              </RevealSection>

              {/* 8. Rate Limits & Error Codes */}
              <RevealSection id="rate-limits">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6D28D9]">
                  08 · Reliability
                </span>
                <h2 className="font-display text-2xl font-extrabold text-[#18181B]">
                  Rate-Limit Headers &amp; Error Codes
                </h2>
                <p className="text-xs sm:text-sm text-[#52525B]">
                  Every response includes <code className="font-mono">X-Request-Id</code> and rate-limit headers (<code className="font-mono">X-RateLimit-Limit-Requests</code>, <code className="font-mono">X-RateLimit-Remaining-Requests</code>, <code className="font-mono">Retry-After</code> on 429/503).
                </p>
                <div className="overflow-x-auto rounded-xl border border-zinc-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF9F7] border-b border-zinc-200 font-mono text-[11px] uppercase text-zinc-500">
                      <tr>
                        <th className="py-2.5 px-3.5">HTTP</th>
                        <th className="py-2.5 px-3.5">Meaning</th>
                        <th className="py-2.5 px-3.5">What to do</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-[#52525B]">
                      <tr><td className="py-2.5 px-3.5 font-mono font-bold text-[#18181B]">400</td><td>Invalid request / Context exceeded</td><td>Check JSON schema, trim history, or use a 1M-context model.</td></tr>
                      <tr><td className="py-2.5 px-3.5 font-mono font-bold text-[#18181B]">401</td><td>Invalid key or duplicate auth headers</td><td>Verify sk_live_ key and send only one auth header.</td></tr>
                      <tr><td className="py-2.5 px-3.5 font-mono font-bold text-[#18181B]">402</td><td>Insufficient credit / token balance</td><td>Top up or purchase a new plan; lower max_tokens if close to zero.</td></tr>
                      <tr><td className="py-2.5 px-3.5 font-mono font-bold text-[#18181B]">403</td><td>Model not in plan or key expired</td><td>Pick an allowed model from GET /v1/models or renew your plan.</td></tr>
                      <tr><td className="py-2.5 px-3.5 font-mono font-bold text-[#18181B]">429</td><td>RPM, concurrency, or 5h window limit</td><td>Wait for Retry-After or check your 5h reset countdown on /check-key.</td></tr>
                      <tr><td className="py-2.5 px-3.5 font-mono font-bold text-[#18181B]">502–504</td><td>Upstream timeout or transient error</td><td>Retry with exponential backoff; do not fire parallel retries.</td></tr>
                    </tbody>
                  </table>
                </div>
              </RevealSection>

              {/* 9. Troubleshooting Playbook */}
              <RevealSection id="troubleshooting">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-[#6D28D9]" />
                  <h2 className="font-display text-2xl font-extrabold text-[#18181B]">
                    Troubleshooting Playbook
                  </h2>
                </div>
                <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 overflow-hidden text-xs sm:text-sm">
                  {[
                    {
                      q: 'Models load in /v1/models, but chat or agent requests fail',
                      a: 'Check 3 things: (1) the selected model belongs to your key’s plan family, (2) you did not paste "Bearer " into an API key input or add duplicate Authorization/x-api-key headers, and (3) your remaining balance covers max_tokens.',
                    },
                    {
                      q: 'Claude Code finishes thinking but shows blank output or Haiku error',
                      a: 'Run `npx lightning-deals@latest doctor --fix` to remove any conflicting top-level "model": "opus" line in ~/.claude/settings.json, and ensure ANTHROPIC_DEFAULT_HAIKU_MODEL is set to claude-haiku-5.5.',
                    },
                    {
                      q: 'OpenCode shows "Response still truncated after two output token limit continuations"',
                      a: 'Switch reasoning effort from High to Medium or split large file writes into smaller steps so reasoning tokens do not consume the output limit.',
                    },
                    {
                      q: 'Codex asks to sign in or says "Missing environment variable"',
                      a: 'Put model_provider and model at the top of ~/.codex/config.toml (above any [table]), set wire_api = "responses" and requires_openai_auth = false, and use experimental_bearer_token.',
                    },
                    {
                      q: 'Cline or Roo Code only plans and says terminal tools are unavailable',
                      a: 'In Cline, switch from Plan to Act mode. In Roo Code, switch from Ask/Architect to Code or Debug mode.',
                    },
                  ].map((item) => (
                    <div key={item.q} className="p-4 bg-white space-y-1">
                      <div className="font-bold text-[#18181B] flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>{item.q}</span>
                      </div>
                      <p className="text-xs text-[#52525B] pl-6 leading-relaxed">{item.a}</p>
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-[#52525B]">
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-[#6D28D9]" />
                    <span>Still stuck? Run <code className="font-mono text-[#18181B]">npx lightning-deals@latest doctor</code> or test your key live.</span>
                  </span>
                  <Link to="/check-key" className="font-bold text-[#6D28D9] hover:underline">
                    Run Live Key Test →
                  </Link>
                </div>
              </RevealSection>
            </div>
          </div>
        </main>
      </div>

      <SiteFooter />
      <SupportWidget />
    </div>
  );
};

export default DocsPage;
