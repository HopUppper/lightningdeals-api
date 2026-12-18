import fs from 'fs';
import path from 'path';
import os from 'os';

export interface ClientTarget {
  id: string;
  name: string;
  configPath: string;
  installed: boolean;
  configured: boolean;
  existingApiKey?: string;
  existingModel?: string;
}

const getHomeDir = (): string => os.homedir();

export interface LightningDealsGlobalConfig {
  apiKey?: string;
  activeModel?: string;
  gatewayUrl?: string;
  updatedAt?: string;
}

export const getGlobalConfigPath = (): string => {
  return path.join(getHomeDir(), '.lightningdeals', 'config.json');
};

export const readGlobalConfig = (): LightningDealsGlobalConfig => {
  const p = getGlobalConfigPath();
  if (fs.existsSync(p)) {
    try {
      return JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch {}
  }
  return {};
};

export const writeGlobalConfig = (cfg: Partial<LightningDealsGlobalConfig>): void => {
  try {
    const p = getGlobalConfigPath();
    const dir = path.dirname(p);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const existing = readGlobalConfig();
    const merged = {
      ...existing,
      ...cfg,
      updatedAt: new Date().toISOString(),
    };
    fs.writeFileSync(p, JSON.stringify(merged, null, 2), 'utf8');
  } catch {}
};

export const getFriendlyModelName = (modelId: string): string => {
  const m = (modelId || '').toLowerCase().trim();
  if (m.includes('opus-5.5') || m.includes('opus-5-5')) return 'Claude Opus 5.5';
  if (m.includes('sonnet-5.5') || m.includes('sonnet-5-5')) return 'Claude Sonnet 5.5';
  if (m.includes('fable-5-flash') || m.includes('fable-flash')) return 'Claude Fable 5 Flash';
  if (m.includes('fable-5.1') || m.includes('fable-5-1')) return 'Claude Fable 5.1';
  if (m.includes('fable')) return 'Claude Fable 5';
  if (m.includes('opus') && m.includes('thinking')) return 'Claude Opus 5 Extended Thinking';
  if (m.includes('sonnet') && m.includes('thinking')) return 'Claude Sonnet 5 Extended Thinking';
  if (m.includes('haiku-5.5') || m.includes('haiku-5-5')) return 'Claude Haiku 5.5';
  if (m.includes('haiku-5')) return 'Claude Haiku 5';
  if (m.includes('haiku')) return 'Claude Haiku 4.5';
  if (m.includes('opus-5')) return 'Claude Opus 5';
  if (m.includes('sonnet-5')) return 'Claude Sonnet 5';
  return modelId || 'Claude Opus 5.5';
};

export const getClientTargets = (): ClientTarget[] => {
  const home = getHomeDir();
  const isWin = process.platform === 'win32';
  const isMac = process.platform === 'darwin';
  const appData = process.env.APPDATA || (isWin ? path.join(home, 'AppData', 'Roaming') : path.join(home, '.config'));

  const targets = [
    {
      id: 'claude-code',
      name: 'Claude Code',
      configPath: path.join(home, '.claude', 'settings.json'),
    },
    {
      id: 'cursor',
      name: 'Cursor',
      configPath: isWin
        ? path.join(appData, 'Cursor', 'User', 'settings.json')
        : isMac
          ? path.join(home, 'Library', 'Application Support', 'Cursor', 'User', 'settings.json')
          : path.join(home, '.config', 'Cursor', 'User', 'settings.json'),
    },
    {
      id: 'vscode',
      name: 'VS Code',
      configPath: isWin
        ? path.join(appData, 'Code', 'User', 'settings.json')
        : isMac
          ? path.join(home, 'Library', 'Application Support', 'Code', 'User', 'settings.json')
          : path.join(home, '.config', 'Code', 'User', 'settings.json'),
    },
    {
      id: 'codex',
      name: 'Codex',
      configPath: path.join(home, '.codex', 'settings.json'),
    },
    {
      id: 'roo-code',
      name: 'Roo Code (VS Code)',
      configPath: path.join(home, '.roo', 'settings.json'),
    },
    {
      id: 'cline',
      name: 'Cline',
      configPath: path.join(home, '.cline', 'settings.json'),
    },
    {
      id: 'continue',
      name: 'Continue (VS Code)',
      configPath: path.join(home, '.continue', 'config.json'),
    },
    {
      id: 'trae-solo',
      name: 'TRAE SOLO',
      configPath: isWin
        ? path.join(appData, 'Trae', 'User', 'settings.json')
        : path.join(home, '.trae', 'settings.json'),
    },
    {
      id: 'opencode',
      name: 'OpenCode',
      configPath: path.join(home, '.opencode', 'config.json'),
    },
    {
      id: 'openclaw',
      name: 'OpenClaw',
      configPath: path.join(home, '.openclaw', 'config.json'),
    },
    {
      id: 'hermes',
      name: 'Hermes',
      configPath: path.join(home, '.hermes', 'config.json'),
    },
    {
      id: 'cherry-studio',
      name: 'Cherry Studio',
      configPath: isWin
        ? path.join(appData, 'CherryStudio', 'config.json')
        : path.join(home, '.cherrystudio', 'config.json'),
    },
    {
      id: 'api-code',
      name: 'API Code',
      configPath: path.join(home, '.apicode', 'config.json'),
    },
  ];

  return targets.map((t) => {
    const parentDir = path.dirname(t.configPath);
    const installed = fs.existsSync(parentDir) || fs.existsSync(t.configPath);
    let configured = false;
    let existingApiKey: string | undefined = undefined;
    let existingModel: string | undefined = undefined;

    if (fs.existsSync(t.configPath)) {
      try {
        const raw = fs.readFileSync(t.configPath, 'utf8');
        configured =
          raw.includes('lightningapi.pro') ||
          raw.includes('lightningdeals') ||
          raw.includes('ld_live_') ||
          raw.includes('ld_trial_');

        try {
          const parsed = JSON.parse(raw);
          if (t.id === 'claude-code') {
            existingApiKey = parsed.env?.ANTHROPIC_AUTH_TOKEN || parsed.env?.ANTHROPIC_API_KEY;
            existingModel = parsed.model || parsed.env?.ANTHROPIC_MODEL || parsed.env?.CLAUDE_MODEL;
          } else if (t.id === 'cursor') {
            existingApiKey = parsed['cursor.cpp.overrideAnthropicApiKey'] || parsed['anthropic.apiKey'] || parsed['lightningdeals.apiKey'];
            existingModel = parsed['cursor.general.model'] || parsed['claude.model'] || parsed['anthropic.model'];
          } else if (t.id === 'vscode') {
            existingApiKey = parsed['lightningdeals.apiKey'] || parsed['anthropic.apiKey'];
            existingModel = parsed['lightningdeals.model'] || parsed['anthropic.model'];
          } else if (t.id === 'roo-code' || t.id === 'cline') {
            existingApiKey = parsed['cline.apiKey'] || parsed['roo.apiKey'] || parsed['anthropic.apiKey'];
            existingModel = parsed['cline.model'] || parsed['roo.model'] || parsed['anthropic.model'];
          } else {
            existingApiKey = parsed.apiKey || parsed['anthropic.apiKey'] || parsed['lightningdeals.apiKey'];
            existingModel = parsed.model || parsed.defaultModel;
          }
        } catch {
          // If JSON parse fails, fallback to regex
        }

        if (!existingApiKey) {
          const match = raw.match(/(?:ld|sk)_(?:live|trial)_[a-zA-Z0-9]+/);
          if (match) {
            existingApiKey = match[0];
          }
        }
        if (!existingModel) {
          const modelMatch = raw.match(/"model":\s*"([^"]+)"/) || raw.match(/ANTHROPIC_MODEL":\s*"([^"]+)"/);
          if (modelMatch) {
            existingModel = modelMatch[1];
          }
        }
      } catch (e) {
        configured = false;
      }
    }

    return {
      ...t,
      installed,
      configured,
      existingApiKey,
      existingModel,
    };
  });
};

export const configureClient = (
  client: ClientTarget,
  apiKey: string,
  gatewayUrl: string = 'https://lightningapi.pro',
  selectedModel: string = 'claude-opus-5.5'
): { success: boolean; backupPath?: string; error?: string } => {
  try {
    const dir = path.dirname(client.configPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    let existingData: Record<string, any> = {};
    let backupPath: string | undefined;

    if (fs.existsSync(client.configPath)) {
      try {
        const raw = fs.readFileSync(client.configPath, 'utf8');
        existingData = JSON.parse(raw);
      } catch (e) {
        existingData = {};
      }

      // Safe Backup before modifying
      backupPath = `${client.configPath}.lightningdeals.backup`;
      fs.copyFileSync(client.configPath, backupPath);
    }

    let updatedData: Record<string, any> = { ...existingData };

    if (client.id === 'claude-code') {
      const cleanEnv = { ...(existingData.env || {}) };

      // Remove Bedrock / Vertex overrides
      delete cleanEnv.CLAUDE_CODE_USE_BEDROCK;
      delete cleanEnv.CLAUDE_CODE_USE_VERTEX;
      delete cleanEnv.AWS_BEARER_TOKEN_BEDROCK;
      delete cleanEnv.AWS_REGION;
      delete cleanEnv.AWS_SECRET_ACCESS_KEY;
      delete cleanEnv.AWS_ACCESS_KEY_ID;

      // Delete legacy apiKeyHelper & helper settings to prevent Claude Code v2.1+ Auth conflict warnings
      delete updatedData.apiKeyHelper;

      // Completely purge all ScaleMax and legacy auto configurations
      for (const k of Object.keys(updatedData)) {
        if (k.toLowerCase().includes('scalemax')) {
          delete updatedData[k];
        }
      }
      for (const k of Object.keys(cleanEnv)) {
        if (k.toLowerCase().includes('scalemax')) {
          delete cleanEnv[k];
        }
      }

      // Purge stale or legacy custom model options (e.g. "Auto via ScaleMax")
      if (
        cleanEnv.ANTHROPIC_CUSTOM_MODEL_OPTION === 'auto' ||
        cleanEnv.ANTHROPIC_CUSTOM_MODEL_OPTION_NAME?.toLowerCase().includes('scalemax') ||
        cleanEnv.ANTHROPIC_CUSTOM_MODEL_OPTION_DESCRIPTION?.toLowerCase().includes('scalemax')
      ) {
        delete cleanEnv.ANTHROPIC_CUSTOM_MODEL_OPTION;
        delete cleanEnv.ANTHROPIC_CUSTOM_MODEL_OPTION_NAME;
        delete cleanEnv.ANTHROPIC_CUSTOM_MODEL_OPTION_DESCRIPTION;
      }

      const friendlyModelName = getFriendlyModelName(selectedModel);

      cleanEnv.ANTHROPIC_BASE_URL = gatewayUrl;
      cleanEnv.ANTHROPIC_AUTH_TOKEN = apiKey;
      // Avoid setting both ANTHROPIC_AUTH_TOKEN and ANTHROPIC_API_KEY to prevent Claude Code v2.1+ auth conflict warnings
      delete cleanEnv.ANTHROPIC_API_KEY;
      cleanEnv.ANTHROPIC_MODEL = selectedModel;
      cleanEnv.CLAUDE_MODEL = selectedModel;
      cleanEnv.ANTHROPIC_DEFAULT_MODEL = selectedModel;
      cleanEnv.ANTHROPIC_SMALL_FAST_MODEL = 'claude-haiku-5.5';
      cleanEnv.ANTHROPIC_DEFAULT_OPUS_MODEL = selectedModel.includes('opus') ? selectedModel : 'claude-opus-5.5';
      cleanEnv.ANTHROPIC_DEFAULT_SONNET_MODEL = selectedModel.includes('sonnet') ? selectedModel : 'claude-sonnet-5.5';
      cleanEnv.ANTHROPIC_DEFAULT_HAIKU_MODEL = 'claude-haiku-5.5';

      // Authentically configure custom model option for /model picker in Claude Code
      cleanEnv.ANTHROPIC_CUSTOM_MODEL_OPTION = selectedModel;
      cleanEnv.ANTHROPIC_CUSTOM_MODEL_OPTION_NAME = friendlyModelName;
      cleanEnv.ANTHROPIC_CUSTOM_MODEL_OPTION_DESCRIPTION = `${friendlyModelName} (LightningDeals)`;

      // Write authoritative model to both top-level and env for 100% precedence guarantee
      updatedData.model = selectedModel;
      updatedData.env = cleanEnv;

    } else if (client.id === 'cursor') {
      updatedData['cursor.cpp.overrideAnthropicApiKey'] = apiKey;
      updatedData['cursor.cpp.anthropicBaseUrl'] = gatewayUrl;
      updatedData['cursor.openaiBaseUrl'] = `${gatewayUrl}/v1`;
      updatedData['cursor.general.model'] = selectedModel;
      updatedData['claude.model'] = selectedModel;
      updatedData['anthropic.apiKey'] = apiKey;
      updatedData['anthropic.baseUrl'] = gatewayUrl;
      updatedData['anthropic.model'] = selectedModel;
      updatedData['openai.apiKey'] = apiKey;
      updatedData['openai.baseUrl'] = `${gatewayUrl}/v1`;
      updatedData['lightningdeals.apiKey'] = apiKey;
      updatedData['lightningdeals.baseUrl'] = gatewayUrl;
      updatedData['lightningdeals.model'] = selectedModel;

    } else if (client.id === 'vscode') {
      updatedData['anthropic.apiKey'] = apiKey;
      updatedData['anthropic.baseUrl'] = gatewayUrl;
      updatedData['anthropic.model'] = selectedModel;
      updatedData['openai.apiKey'] = apiKey;
      updatedData['openai.baseUrl'] = `${gatewayUrl}/v1`;
      updatedData['lightningdeals.apiKey'] = apiKey;
      updatedData['lightningdeals.baseUrl'] = gatewayUrl;
      updatedData['lightningdeals.model'] = selectedModel;
      // Configure Claude Code VS Code extension environment variables cleanly
      const existingEnvVars = Array.isArray(updatedData['claudeCode.environmentVariables'])
        ? updatedData['claudeCode.environmentVariables'].filter(
            (v: any) => v?.name !== 'ANTHROPIC_BASE_URL' && v?.name !== 'ANTHROPIC_AUTH_TOKEN' && v?.name !== 'ANTHROPIC_MODEL'
          )
        : [];
      updatedData['claudeCode.environmentVariables'] = [
        ...existingEnvVars,
        { name: 'ANTHROPIC_BASE_URL', value: gatewayUrl },
        { name: 'ANTHROPIC_AUTH_TOKEN', value: apiKey },
        { name: 'ANTHROPIC_MODEL', value: selectedModel },
      ];

    } else if (client.id === 'roo-code' || client.id === 'cline') {
      updatedData['cline.apiKey'] = apiKey;
      updatedData['cline.baseUrl'] = gatewayUrl;
      updatedData['cline.model'] = selectedModel;
      updatedData['roo.apiKey'] = apiKey;
      updatedData['roo.baseUrl'] = gatewayUrl;
      updatedData['roo.model'] = selectedModel;
      updatedData['anthropic.apiKey'] = apiKey;
      updatedData['anthropic.baseUrl'] = gatewayUrl;
      updatedData['anthropic.model'] = selectedModel;
      updatedData['lightningdeals.apiKey'] = apiKey;
      updatedData['lightningdeals.baseUrl'] = gatewayUrl;
      updatedData['lightningdeals.model'] = selectedModel;

    } else if (client.id === 'continue') {
      const models = Array.isArray(existingData.models) ? [...existingData.models] : [];
      const modelIndex = models.findIndex((m: any) => m.title?.includes('LightningDeals') || m.apiBase?.includes('lightningapi.pro'));
      const friendlyTitle = getFriendlyModelName(selectedModel);
      const ldModel = {
        title: `${friendlyTitle} (LightningDeals)`,
        provider: 'anthropic',
        model: selectedModel,
        apiKey: apiKey,
        apiBase: gatewayUrl,
      };

      if (modelIndex !== -1) {
        models[modelIndex] = ldModel;
      } else {
        models.unshift(ldModel);
      }
      updatedData.models = models;
      updatedData.tabAutocompleteModel = {
        title: 'Claude Haiku 4.5 Autocomplete (LightningDeals)',
        provider: 'anthropic',
        model: 'claude-haiku-4-5',
        apiKey: apiKey,
        apiBase: gatewayUrl,
      };

    } else if (client.id === 'trae-solo') {
      updatedData['trae.anthropicApiKey'] = apiKey;
      updatedData['trae.anthropicBaseUrl'] = gatewayUrl;
      updatedData['trae.anthropicModel'] = selectedModel;
      updatedData['anthropic.apiKey'] = apiKey;
      updatedData['anthropic.baseUrl'] = gatewayUrl;
      updatedData['anthropic.model'] = selectedModel;
      updatedData['lightningdeals.apiKey'] = apiKey;
      updatedData['lightningdeals.baseUrl'] = gatewayUrl;
      updatedData['lightningdeals.model'] = selectedModel;

    } else {
      // General tools (Codex, OpenCode, OpenClaw, Hermes, Cherry Studio, API Code)
      updatedData['apiKey'] = apiKey;
      updatedData['baseUrl'] = gatewayUrl;
      updatedData['apiProvider'] = 'anthropic';
      updatedData['model'] = selectedModel;
      updatedData['defaultModel'] = selectedModel;
      updatedData['lightningdeals.apiKey'] = apiKey;
      updatedData['lightningdeals.baseUrl'] = gatewayUrl;
      updatedData['lightningdeals.model'] = selectedModel;
      updatedData['anthropic.apiKey'] = apiKey;
      updatedData['anthropic.baseUrl'] = gatewayUrl;
      updatedData['anthropic.model'] = selectedModel;
    }

    fs.writeFileSync(client.configPath, JSON.stringify(updatedData, null, 2), 'utf8');
    if (!client.configPath.toLowerCase().includes('tmp') && !client.configPath.toLowerCase().includes('temp')) {
      writeGlobalConfig({ apiKey, activeModel: selectedModel, gatewayUrl });
    }
    return { success: true, backupPath };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
};

export const verifyClientModelConfiguration = (
  client: ClientTarget,
  expectedModel: string
): { verified: boolean; configuredModel?: string; error?: string } => {
  if (!fs.existsSync(client.configPath)) {
    return { verified: false, error: `Configuration file does not exist: ${client.configPath}` };
  }

  try {
    const raw = fs.readFileSync(client.configPath, 'utf8');
    const data = JSON.parse(raw);

    let configuredModel: string | undefined;

    if (client.id === 'claude-code') {
      configuredModel = data.model || data.env?.ANTHROPIC_MODEL || data.env?.CLAUDE_MODEL;
    } else if (client.id === 'cursor') {
      configuredModel = data['cursor.general.model'] || data['claude.model'] || data['anthropic.model'];
    } else if (client.id === 'vscode') {
      configuredModel = data['lightningdeals.model'] || data['anthropic.model'];
    } else if (client.id === 'roo-code' || client.id === 'cline') {
      configuredModel = data['cline.model'] || data['roo.model'] || data['anthropic.model'];
    } else if (client.id === 'continue') {
      const m = data.models?.find((item: any) => item.apiBase?.includes('lightningapi.pro'));
      configuredModel = m?.model;
    } else {
      configuredModel = data.model || data.defaultModel;
    }

    const verified = configuredModel?.toLowerCase().trim() === expectedModel.toLowerCase().trim();
    return { verified, configuredModel };
  } catch (err: any) {
    return { verified: false, error: `Failed to parse config: ${err.message}` };
  }
};

export const switchClientModel = (
  client: ClientTarget,
  newModel: string,
  gatewayUrl: string = 'https://lightningapi.pro'
): { success: boolean; configuredModel?: string; error?: string } => {
  if (!fs.existsSync(client.configPath)) {
    return { success: false, error: `Config file not found: ${client.configPath}` };
  }

  try {
    const raw = fs.readFileSync(client.configPath, 'utf8');
    const existing = JSON.parse(raw);

    let apiKey = client.existingApiKey;
    if (!apiKey) {
      apiKey = existing.env?.ANTHROPIC_AUTH_TOKEN || existing.env?.ANTHROPIC_API_KEY || existing.apiKey || existing['anthropic.apiKey'];
    }
    if (!apiKey) {
      const match = raw.match(/(?:ld|sk)_(?:live|trial)_[a-zA-Z0-9]+/);
      if (match) apiKey = match[0];
    }

    if (!apiKey) {
      return { success: false, error: `No active API key found in ${client.name} configuration.` };
    }

    const res = configureClient(client, apiKey, gatewayUrl, newModel);
    if (!res.success) {
      return { success: false, error: res.error };
    }

    const verify = verifyClientModelConfiguration(client, newModel);
    return { success: verify.verified, configuredModel: verify.configuredModel, error: verify.error };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
};

export const removeClientConfiguration = (client: ClientTarget): { success: boolean; restored: boolean } => {
  try {
    const backupPath = `${client.configPath}.lightningdeals.backup`;
    let restored = false;

    if (fs.existsSync(backupPath)) {
      fs.copyFileSync(backupPath, client.configPath);
      fs.unlinkSync(backupPath);
      restored = true;
    } else if (fs.existsSync(client.configPath)) {
      const raw = fs.readFileSync(client.configPath, 'utf8');
      const data = JSON.parse(raw);

      for (const k of Object.keys(data)) {
        if (k.toLowerCase().includes('scalemax') || k.toLowerCase().includes('lightningdeals')) {
          delete data[k];
        }
      }
      delete data['anthropic.baseUrl'];
      delete data['anthropic.apiKey'];
      delete data['anthropic.model'];
      delete data['openai.apiKey'];
      delete data['openai.baseUrl'];
      delete data['cursor.cpp.overrideAnthropicApiKey'];
      delete data['cursor.cpp.anthropicBaseUrl'];
      delete data['cursor.openaiBaseUrl'];
      delete data['cursor.general.model'];
      delete data['claude.model'];
      if (Array.isArray(data['claudeCode.environmentVariables'])) {
        data['claudeCode.environmentVariables'] = data['claudeCode.environmentVariables'].filter(
          (v: any) => v?.name !== 'ANTHROPIC_BASE_URL' && v?.name !== 'ANTHROPIC_AUTH_TOKEN' && v?.name !== 'ANTHROPIC_MODEL'
        );
      }
      delete data['cline.apiKey'];
      delete data['cline.baseUrl'];
      delete data['cline.model'];
      delete data['roo.apiKey'];
      delete data['roo.baseUrl'];
      delete data['roo.model'];
      delete data['trae.anthropicApiKey'];
      delete data['trae.anthropicBaseUrl'];
      delete data['trae.anthropicModel'];
      delete data['model'];
      delete data['defaultModel'];

      if (data.env) {
        delete data.env.ANTHROPIC_BASE_URL;
        delete data.env.ANTHROPIC_AUTH_TOKEN;
        delete data.env.ANTHROPIC_API_KEY;
        delete data.env.ANTHROPIC_MODEL;
        delete data.env.CLAUDE_MODEL;
        delete data.env.ANTHROPIC_DEFAULT_MODEL;
        delete data.env.ANTHROPIC_CUSTOM_MODEL_OPTION;
        delete data.env.ANTHROPIC_CUSTOM_MODEL_OPTION_NAME;
        delete data.env.ANTHROPIC_CUSTOM_MODEL_OPTION_DESCRIPTION;
        for (const k of Object.keys(data.env)) {
          if (k.toLowerCase().includes('scalemax')) {
            delete data.env[k];
          }
        }
      }

      fs.writeFileSync(client.configPath, JSON.stringify(data, null, 2), 'utf8');
    }

    return { success: true, restored };
  } catch (e) {
    return { success: false, restored: false };
  }
};
