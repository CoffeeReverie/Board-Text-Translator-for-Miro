import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const publicDir = join(__dirname, 'public');
const port = Number(process.env.PORT || 3000);

const mimeTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml; charset=utf-8'],
  ['.txt', 'text/plain; charset=utf-8']
]);

function sendJson(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type,authorization'
  });
  res.end(JSON.stringify(body));
}

function isLocalRequest(req) {
  const host = String(req.headers.host || '').split(':')[0].toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

function isPrivateOrLocalHost(hostname) {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '0.0.0.0' ||
    host === '::1'
  ) {
    return true;
  }

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4) {
    return false;
  }

  const octets = ipv4.slice(1).map(Number);
  const [a, b] = octets;
  return (
    octets.some((octet) => octet < 0 || octet > 255) ||
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254)
  );
}

function assertSafeEndpoint(config, req) {
  const defaultEndpoint = config.provider === 'ollama'
    ? 'http://localhost:11434'
    : 'https://api.openai.com/v1';
  const endpoint = new URL(config.endpoint || defaultEndpoint);
  const localRequest = isLocalRequest(req);

  if (endpoint.username || endpoint.password) {
    throw new Error('Base URL must not include credentials.');
  }

  if (!localRequest && endpoint.protocol !== 'https:') {
    throw new Error('Public deployments only allow HTTPS Base URL values.');
  }

  if (!localRequest && isPrivateOrLocalHost(endpoint.hostname)) {
    throw new Error('Public deployments cannot request localhost or private network Base URL values.');
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 2_000_000) {
        reject(new Error('Request body is too large.'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function buildTranslationPrompt(sourceLanguage, targetLanguage, entries, customPrompt) {
  const payload = entries.map((entry) => ({
    id: entry.id,
    text: entry.text
  }));

  const sourceInstruction = sourceLanguage && sourceLanguage !== 'auto'
    ? `The source language is ${sourceLanguage}.`
    : 'Detect the source language automatically for each entry.';

  return [
    `Translate each entry into ${targetLanguage}.`,
    sourceInstruction,
    customPrompt ? `Additional user instructions:\n${customPrompt}` : '',
    'Do not translate text that is already in the target language; keep those target-language fragments unchanged.',
    'If an entry mixes target-language text and other languages, translate only the non-target-language parts and preserve the existing target-language text.',
    'Links and URLs are intentionally removed before this request. Do not add URLs, domains, markdown links, or source references back into the output.',
    'Preserve proper nouns such as place names, store names, brand names, product names, organization names, and person names. Translate only the surrounding ordinary text.',
    'Keep meaning, line breaks, numbering, and placeholders.',
    'Return only JSON in this shape: [{"id":"same id","text":"translated text"}].',
    JSON.stringify(payload)
  ].filter(Boolean).join('\n\n');
}

function parseJsonArray(text) {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\[[\s\S]*\]/);
    if (!match) {
      throw new Error('Provider did not return a JSON array.');
    }
    return JSON.parse(match[0]);
  }
}

function normalizeTranslations(raw, entries) {
  if (!Array.isArray(raw)) {
    throw new Error('Provider response must be a JSON array.');
  }

  const byId = new Map(raw.map((item) => [String(item.id), String(item.text || '')]));
  return entries.map((entry) => ({
    id: entry.id,
    text: byId.get(String(entry.id)) || ''
  }));
}

async function translateWithOpenAICompatible(config, entries) {
  const endpoint = (config.endpoint || process.env.OPENAI_COMPATIBLE_BASE_URL || 'https://api.openai.com/v1')
    .replace(/\/+$/, '');
  const apiKey = config.apiKey || process.env.OPENAI_API_KEY || process.env.OPENAI_COMPATIBLE_API_KEY;
  const model = config.model || process.env.OPENAI_MODEL || 'gpt-4.1-mini';

  if (!apiKey) {
    throw new Error('Missing API key for OpenAI-compatible provider.');
  }

  const response = await fetch(`${endpoint}/chat/completions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature: Number(config.temperature ?? 0.1),
      messages: [
        {
          role: 'system',
          content: 'You are a precise translation engine. Output valid JSON only.'
        },
        {
          role: 'user',
          content: buildTranslationPrompt(
            config.sourceLanguage,
            config.targetLanguage,
            entries,
            config.customPrompt
          )
        }
      ]
    })
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Provider request failed: ${response.status} ${message}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Provider returned an empty response.');
  }

  return normalizeTranslations(parseJsonArray(content), entries);
}

async function translateWithOllama(config, entries) {
  const endpoint = (config.endpoint || process.env.OLLAMA_BASE_URL || 'http://localhost:11434')
    .replace(/\/+$/, '');
  const model = config.model || process.env.OLLAMA_MODEL || 'qwen2.5:7b';

  const response = await fetch(`${endpoint}/api/chat`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      messages: [
        {
          role: 'system',
          content: 'You are a precise translation engine. Output valid JSON only.'
        },
        {
          role: 'user',
          content: buildTranslationPrompt(
            config.sourceLanguage,
            config.targetLanguage,
            entries,
            config.customPrompt
          )
        }
      ]
    })
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Ollama request failed: ${response.status} ${message}`);
  }

  const data = await response.json();
  const content = data.message?.content;
  if (!content) {
    throw new Error('Ollama returned an empty response.');
  }

  return normalizeTranslations(parseJsonArray(content), entries);
}

async function handleTranslate(req, res) {
  try {
    const body = JSON.parse(await readBody(req));
    const entries = Array.isArray(body.entries)
      ? body.entries.filter((entry) => entry?.id && String(entry.text || '').trim())
      : [];

    if (!entries.length) {
      sendJson(res, 400, { error: 'No translatable entries were provided.' });
      return;
    }

    const config = {
      provider: body.provider || 'openai-compatible',
      endpoint: body.endpoint,
      apiKey: body.apiKey,
      model: body.model,
      temperature: body.temperature,
      customPrompt: body.customPrompt,
      sourceLanguage: body.sourceLanguage || 'auto',
      targetLanguage: body.targetLanguage || 'English'
    };

    assertSafeEndpoint(config, req);

    const translations = config.provider === 'ollama'
      ? await translateWithOllama(config, entries)
      : await translateWithOpenAICompatible(config, entries);

    sendJson(res, 200, { translations });
  } catch (error) {
    sendJson(res, 500, { error: error.message });
  }
}

async function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const requestedPath = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  const safePath = normalize(requestedPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = join(publicDir, safePath);

  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  try {
    const content = await readFile(filePath);
    res.writeHead(200, {
      'content-type': mimeTypes.get(extname(filePath)) || 'application/octet-stream',
      'cache-control': 'no-store'
    });
    res.end(content);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}

createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  if (req.method === 'POST' && req.url?.startsWith('/translate')) {
    await handleTranslate(req, res);
    return;
  }

  await serveStatic(req, res);
}).listen(port, () => {
  console.log(`Board Text Translator for Miro running at http://localhost:${port}/`);
});
