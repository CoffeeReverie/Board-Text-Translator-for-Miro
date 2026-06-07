const state = {
  entries: [],
  sourceItems: new Map(),
  fillColorSelections: new Map([
    ['sticky_note', 'light_green'],
    ['text', '#ffffff'],
    ['shape', '#8fd14f'],
    ['card', '#2d9bf0'],
    ['app_card', '#2d9bf0']
  ]),
  textColorSelections: new Map([
    ['text', '#1a1a1a'],
    ['shape', '#1a1a1a'],
    ['card', '#ffffff'],
    ['app_card', '#ffffff']
  ])
};

const SETTINGS_KEY = 'board-text-translator-for-miro-settings-v1';

const selectors = {
  status: document.querySelector('#runtime-status'),
  refreshButton: document.querySelector('#refresh-button'),
  exportButton: document.querySelector('#export-button'),
  importButton: document.querySelector('#import-button'),
  importFile: document.querySelector('#import-file'),
  translateButton: document.querySelector('#translate-button'),
  summary: document.querySelector('#summary'),
  previewList: document.querySelector('#preview-list'),
  errorReport: document.querySelector('#error-report'),
  sourceLanguage: document.querySelector('#source-language'),
  targetLanguage: document.querySelector('#target-language'),
  provider: document.querySelector('#provider'),
  endpoint: document.querySelector('#endpoint'),
  model: document.querySelector('#model'),
  apiKey: document.querySelector('#api-key'),
  customPrompt: document.querySelector('#custom-prompt'),
  placement: document.querySelector('#placement'),
  colorGroups: document.querySelector('#color-groups')
};

const SUPPORTED_TEXT_TYPES = new Set([
  'sticky_note',
  'text',
  'shape',
  'card',
  'app_card'
]);

const LANGUAGES = [
  ['auto', '自动检测'],
  ['Chinese Simplified', '简体中文'],
  ['Chinese Traditional', '繁体中文'],
  ['English', '英语'],
  ['Japanese', '日语'],
  ['Korean', '韩语'],
  ['French', '法语'],
  ['German', '德语'],
  ['Spanish', '西班牙语'],
  ['Portuguese', '葡萄牙语'],
  ['Italian', '意大利语'],
  ['Russian', '俄语'],
  ['Arabic', '阿拉伯语'],
  ['Hindi', '印地语'],
  ['Thai', '泰语'],
  ['Vietnamese', '越南语'],
  ['Indonesian', '印尼语'],
  ['Turkish', '土耳其语'],
  ['Dutch', '荷兰语'],
  ['Polish', '波兰语']
].map(([value, label]) => ({ value, label }));

const PROVIDERS = [
  {
    id: 'openai',
    label: 'OpenAI',
    protocol: 'openai-compatible',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4.1-mini'
  },
  {
    id: 'anthropic-openrouter',
    label: 'Anthropic Claude（经 OpenRouter）',
    protocol: 'openai-compatible',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'anthropic/claude-sonnet-4.5'
  },
  {
    id: 'google-gemini',
    label: 'Google Gemini',
    protocol: 'openai-compatible',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model: 'gemini-2.5-flash'
  },
  {
    id: 'mistral',
    label: 'Mistral AI',
    protocol: 'openai-compatible',
    baseUrl: 'https://api.mistral.ai/v1',
    model: 'mistral-small-latest'
  },
  {
    id: 'groq',
    label: 'Groq',
    protocol: 'openai-compatible',
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile'
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    protocol: 'openai-compatible',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4.1-mini'
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    protocol: 'openai-compatible',
    baseUrl: 'https://api.deepseek.com',
    model: 'deepseek-v4-flash'
  },
  {
    id: 'qwen-cn',
    label: '通义千问 / DashScope（中国大陆）',
    protocol: 'openai-compatible',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-plus'
  },
  {
    id: 'qwen-intl',
    label: '通义千问 / DashScope（国际）',
    protocol: 'openai-compatible',
    baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-plus'
  },
  {
    id: 'zhipu',
    label: '智谱 GLM / Z.ai',
    protocol: 'openai-compatible',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4-flash'
  },
  {
    id: 'moonshot',
    label: 'Moonshot / Kimi',
    protocol: 'openai-compatible',
    baseUrl: 'https://api.moonshot.ai/v1',
    model: 'moonshot-v1-8k'
  },
  {
    id: 'minimax',
    label: 'MiniMax',
    protocol: 'openai-compatible',
    baseUrl: 'https://api.minimax.chat/v1',
    model: 'MiniMax-Text-01'
  },
  {
    id: 'volcengine-cn',
    label: '火山方舟 / Doubao（中国大陆）',
    protocol: 'openai-compatible',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    model: 'doubao-seed-1-6-flash'
  },
  {
    id: 'tencent-hunyuan-cn',
    label: '腾讯混元（中国大陆）',
    protocol: 'openai-compatible',
    baseUrl: 'https://api.hunyuan.cloud.tencent.com/v1',
    model: 'hunyuan-turbos-latest'
  },
  {
    id: 'baidu-qianfan-cn',
    label: '百度千帆（中国大陆）',
    protocol: 'openai-compatible',
    baseUrl: 'https://qianfan.baidubce.com/v2',
    model: 'ernie-4.5-turbo-128k'
  },
  {
    id: 'siliconflow-cn',
    label: 'SiliconFlow（中国大陆）',
    protocol: 'openai-compatible',
    baseUrl: 'https://api.siliconflow.cn/v1',
    model: 'Qwen/Qwen3-32B'
  },
  {
    id: 'together',
    label: 'Together AI',
    protocol: 'openai-compatible',
    baseUrl: 'https://api.together.xyz/v1',
    model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo'
  },
  {
    id: 'ollama',
    label: 'Ollama / 本地模型',
    protocol: 'ollama',
    baseUrl: 'http://localhost:11434',
    model: 'qwen2.5:7b'
  },
  {
    id: 'custom-openai-compatible',
    label: '自定义 OpenAI-compatible',
    protocol: 'openai-compatible',
    baseUrl: '',
    model: ''
  }
];

const TYPE_LABELS = new Map([
  ['sticky_note', 'Sticky Notes'],
  ['text', 'Text'],
  ['shape', 'Shape'],
  ['card', 'Card'],
  ['app_card', 'App Card']
]);

const STICKY_COLORS = [
  ['gray', '灰色', '#d9d9d9'],
  ['light_yellow', '浅黄', '#fff9b1'],
  ['yellow', '黄色', '#f5d128'],
  ['orange', '橙色', '#ff9d48'],
  ['light_green', '浅绿', '#d5f692'],
  ['green', '绿色', '#8fd14f'],
  ['dark_green', '深绿', '#0ca789'],
  ['cyan', '青色', '#12cdd4'],
  ['light_pink', '浅粉', '#ffd3e0'],
  ['pink', '粉色', '#ff90bb'],
  ['violet', '紫色', '#b384ff'],
  ['red', '红色', '#f24726'],
  ['light_blue', '浅蓝', '#a6ccf5'],
  ['blue', '蓝色', '#2d9bf0'],
  ['dark_blue', '深蓝', '#4262ff'],
  ['black', '黑色', '#1a1a1a']
].map(([value, label, hex]) => ({ value, label, hex }));

const MIRO_HEX_COLORS = [
  ['#ffffff', '白色'],
  ['#1a1a1a', '黑色'],
  ['#e6e6e6', '浅灰'],
  ['#808080', '灰色'],
  ['#f24726', '红色'],
  ['#fdf445', '浅黄'],
  ['#fac70d', '黄色'],
  ['#cee741', '浅绿'],
  ['#8fd14f', '绿色'],
  ['#10a689', '深绿'],
  ['#15cdd4', '青色'],
  ['#2d9bf0', '蓝色'],
  ['#414bb2', '深蓝'],
  ['#da0063', '洋红'],
  ['#652cb3', '紫色'],
  ['#9610ac', '紫罗兰']
].map(([value, label]) => ({ value, label, hex: value }));

function setStatus(message) {
  selectors.status.textContent = message;
}

function fillSelect(select, options, selectedValue) {
  const fragment = document.createDocumentFragment();
  for (const option of options) {
    const node = document.createElement('option');
    node.value = option.value || option.id;
    node.textContent = option.label;
    fragment.append(node);
  }
  select.replaceChildren(fragment);
  select.value = selectedValue;
}

function getProviderPreset() {
  return PROVIDERS.find((provider) => provider.id === selectors.provider.value) || PROVIDERS[0];
}

function applyProviderPreset() {
  const preset = getProviderPreset();
  selectors.endpoint.value = preset.baseUrl;
  selectors.model.value = preset.model;
}

function serializeColorMap(map) {
  return Object.fromEntries(map.entries());
}

function restoreColorMap(targetMap, value) {
  if (!value || typeof value !== 'object') {
    return;
  }

  for (const [key, color] of Object.entries(value)) {
    targetMap.set(key, color);
  }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      sourceLanguage: selectors.sourceLanguage.value,
      targetLanguage: selectors.targetLanguage.value,
      provider: selectors.provider.value,
      endpoint: selectors.endpoint.value,
      model: selectors.model.value,
      apiKey: selectors.apiKey.value,
      customPrompt: selectors.customPrompt.value,
      placement: selectors.placement.value,
      fillColors: serializeColorMap(state.fillColorSelections),
      textColors: serializeColorMap(state.textColorSelections)
    }));
  } catch {
    // Storage can be unavailable in some embedded contexts.
  }
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return false;
    }

    const settings = JSON.parse(raw);
    if (settings.sourceLanguage && hasLanguageOption(settings.sourceLanguage)) {
      selectors.sourceLanguage.value = settings.sourceLanguage;
    }
    if (settings.targetLanguage && hasLanguageOption(settings.targetLanguage)) {
      selectors.targetLanguage.value = settings.targetLanguage;
    }
    if (settings.provider && PROVIDERS.some((provider) => provider.id === settings.provider)) {
      selectors.provider.value = settings.provider;
    }
    if (!settings.endpoint && !settings.model) {
      applyProviderPreset();
    }
    selectors.endpoint.value = settings.endpoint || selectors.endpoint.value;
    selectors.model.value = settings.model || selectors.model.value;
    selectors.apiKey.value = settings.apiKey || '';
    selectors.customPrompt.value = settings.customPrompt || '';
    selectors.placement.value = settings.placement || selectors.placement.value;
    restoreColorMap(state.fillColorSelections, settings.fillColors);
    restoreColorMap(state.textColorSelections, settings.textColors);
    return true;
  } catch {
    return false;
  }
}

function bindSettingsCache() {
  [
    selectors.sourceLanguage,
    selectors.targetLanguage,
    selectors.endpoint,
    selectors.model,
    selectors.apiKey,
    selectors.customPrompt,
    selectors.placement
  ].forEach((element) => {
    element.addEventListener('change', saveSettings);
    element.addEventListener('input', saveSettings);
  });
}

function hasLanguageOption(value) {
  return LANGUAGES.some((language) => language.value === value);
}

function countMatches(text, pattern) {
  return (text.match(pattern) || []).length;
}

function detectLatinLanguage(text) {
  const normalized = ` ${text.toLowerCase()} `;
  const scores = new Map([
    ['English', countMatches(normalized, /\b(the|and|of|to|in|for|with|this|that|is|are|you|we)\b/g)],
    ['French', countMatches(normalized, /\b(le|la|les|des|pour|avec|est|une|que|dans|vous|nous)\b/g)],
    ['German', countMatches(normalized, /\b(der|die|das|und|ist|mit|für|nicht|ein|eine|wir|sie)\b/g)],
    ['Spanish', countMatches(normalized, /\b(el|la|los|las|de|para|con|que|una|por|como|este)\b/g)],
    ['Portuguese', countMatches(normalized, /\b(o|a|os|as|de|para|com|que|uma|por|como|este)\b/g)],
    ['Italian', countMatches(normalized, /\b(il|lo|la|gli|le|di|per|con|che|una|come|questo)\b/g)],
    ['Dutch', countMatches(normalized, /\b(de|het|een|en|van|voor|met|dat|niet|wij|jij|dit)\b/g)],
    ['Polish', countMatches(normalized, /\b(i|oraz|dla|jest|nie|ten|ta|to|przez|jak|czy|się)\b/g)],
    ['Turkish', countMatches(normalized, /\b(ve|bir|bu|için|ile|de|da|mi|ne|olarak|biz|siz)\b/g)],
    ['Indonesian', countMatches(normalized, /\b(dan|yang|untuk|dengan|ini|itu|adalah|kami|anda|dari|ke)\b/g)]
  ]);

  if (/[ăâêôơưđ]/i.test(text)) {
    scores.set('Vietnamese', (scores.get('Vietnamese') || 0) + 8);
  }

  let bestLanguage = 'English';
  let bestScore = 0;
  for (const [language, score] of scores.entries()) {
    if (score > bestScore) {
      bestLanguage = language;
      bestScore = score;
    }
  }

  return bestScore > 0 ? bestLanguage : 'English';
}

function detectSourceLanguage(entries) {
  const text = entries.map((entry) => entry.text).join('\n');
  if (!text.trim()) {
    return 'auto';
  }

  const counts = new Map([
    ['Japanese', countMatches(text, /[\u3040-\u30ff]/g)],
    ['Korean', countMatches(text, /[\uac00-\ud7af]/g)],
    ['Arabic', countMatches(text, /[\u0600-\u06ff]/g)],
    ['Hindi', countMatches(text, /[\u0900-\u097f]/g)],
    ['Thai', countMatches(text, /[\u0e00-\u0e7f]/g)],
    ['Russian', countMatches(text, /[\u0400-\u04ff]/g)]
  ]);

  const cjkCount = countMatches(text, /[\u3400-\u9fff]/g);
  if (cjkCount > 0) {
    const traditionalCount = countMatches(text, /[個們這為與對開關後會時來說標題實體輸入輸出]/g);
    counts.set('Chinese Traditional', traditionalCount >= Math.max(2, cjkCount * 0.08) ? cjkCount : 0);
    counts.set('Chinese Simplified', traditionalCount < Math.max(2, cjkCount * 0.08) ? cjkCount : 0);
  }

  let bestLanguage = 'auto';
  let bestScore = 0;
  for (const [language, score] of counts.entries()) {
    if (score > bestScore) {
      bestLanguage = language;
      bestScore = score;
    }
  }

  if (bestScore >= 2 && hasLanguageOption(bestLanguage)) {
    return bestLanguage;
  }

  if (/[a-z]/i.test(text)) {
    return detectLatinLanguage(text);
  }

  return 'auto';
}

function applyDetectedSourceLanguage() {
  const detected = detectSourceLanguage(state.entries);
  if (hasLanguageOption(detected)) {
    selectors.sourceLanguage.value = detected;
  }
  return detected;
}

function withTimeout(promise, ms, message) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      window.setTimeout(() => reject(new Error(message)), ms);
    })
  ]);
}

function stripHtml(value) {
  const node = document.createElement('div');
  node.innerHTML = String(value || '');
  return (node.textContent || node.innerText || '').trim();
}

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function toMiroHtml(value) {
  const lines = String(value || '').split(/\r?\n/).map((line) => escapeHtml(line));
  return `<p>${lines.join('<br>')}</p>`;
}

function removeLinks(value) {
  return String(value || '')
    .replace(/https?:\/\/[^\s<>"')\]}]+/gi, '')
    .replace(/www\.[^\s<>"')\]}]+/gi, '')
    .replace(/\b[A-Za-z0-9.-]+\.(?:com|cn|net|org|io|ai|co|edu|gov|me|app|dev|shop|store|site|xyz|info)(?:\/[^\s<>"')\]}]*)?/gi, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function containsTargetLanguage(text, targetLanguage) {
  const checks = {
    'Chinese Simplified': /[\u3400-\u9fff]/,
    'Chinese Traditional': /[\u3400-\u9fff]/,
    English: /[A-Za-z]/,
    Japanese: /[\u3040-\u30ff]/,
    Korean: /[\uac00-\ud7af]/,
    Russian: /[\u0400-\u04ff]/,
    Arabic: /[\u0600-\u06ff]/,
    Hindi: /[\u0900-\u097f]/,
    Thai: /[\u0e00-\u0e7f]/
  };

  return checks[targetLanguage]?.test(text) || false;
}

function containsNonTargetLanguage(text, targetLanguage) {
  if (!text.trim()) {
    return false;
  }

  if (targetLanguage === 'Chinese Simplified' || targetLanguage === 'Chinese Traditional') {
    return /[A-Za-z\u3040-\u30ff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff\u0900-\u097f\u0e00-\u0e7f]/.test(text);
  }

  if (targetLanguage === 'English') {
    return /[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff\u0900-\u097f\u0e00-\u0e7f]/.test(text);
  }

  return containsTargetLanguage(text, targetLanguage) ? /[A-Za-z\u3400-\u9fff]/.test(text) : true;
}

function isOnlyTargetLanguage(text, targetLanguage) {
  const cleanText = removeLinks(text);
  return Boolean(cleanText.trim()) &&
    containsTargetLanguage(cleanText, targetLanguage) &&
    !containsNonTargetLanguage(cleanText, targetLanguage);
}

function prepareEntriesForTranslation() {
  const directTranslations = new Map();
  const entriesForModel = [];
  const errors = [];
  const targetLanguage = selectors.targetLanguage.value || 'Chinese Simplified';

  for (const entry of state.entries) {
    const textWithoutLinks = removeLinks(entry.text);
    if (!textWithoutLinks) {
      continue;
    }

    if (isOnlyTargetLanguage(textWithoutLinks, targetLanguage)) {
      directTranslations.set(entry.id, textWithoutLinks);
      continue;
    }

    entriesForModel.push({
      id: entry.id,
      type: entry.type,
      text: textWithoutLinks
    });
  }

  return { directTranslations, entriesForModel, errors };
}

function getPlainText(item) {
  if (item.type === 'card' || item.type === 'app_card') {
    return [item.title, item.description].map(stripHtml).filter(Boolean).join('\n');
  }

  return stripHtml(item.content);
}

function getCategory(item) {
  if (item.type === 'sticky_note') {
    return 'sticky';
  }

  if (item.type === 'text') {
    return 'text';
  }

  return 'other';
}

function getCategoryLabel(category) {
  return {
    sticky: 'Sticky Notes',
    text: 'Text',
    other: '其他'
  }[category];
}

function getTypeLabel(type) {
  return TYPE_LABELS.get(type) || type;
}

function getOrderedTypes() {
  const present = new Set(state.entries.map((entry) => entry.type));
  return [
    'sticky_note',
    'text',
    ...Array.from(present)
      .filter((type) => type !== 'sticky_note' && type !== 'text')
      .sort((a, b) => getTypeLabel(a).localeCompare(getTypeLabel(b)))
  ];
}

function getPaletteForType(type) {
  return type === 'sticky_note' ? STICKY_COLORS : MIRO_HEX_COLORS;
}

function supportsFillColor(type) {
  return ['sticky_note', 'text', 'shape', 'card', 'app_card'].includes(type);
}

function supportsTextColor(type) {
  return ['text', 'shape'].includes(type);
}

function getColorSelectionMap(role) {
  return role === 'text' ? state.textColorSelections : state.fillColorSelections;
}

function getSelectedColor(type, role = 'fill') {
  return getColorSelectionMap(role).get(type) || getPaletteForType(type)[0].value;
}

function setSelectedColor(type, role, value) {
  getColorSelectionMap(role).set(type, value);
  saveSettings();
  renderColorSettings();
}

function uniqueById(items) {
  return Array.from(new Map(items.map((item) => [item.id, item])).values());
}

async function expandFrames(items) {
  const expanded = [...items];

  for (const frame of items.filter((item) => item.type === 'frame')) {
    if (typeof frame.getChildren === 'function') {
      try {
        expanded.push(...await withTimeout(
          frame.getChildren(),
          3000,
          '读取 Frame 子项超时。'
        ));
        continue;
      } catch {
        // Fall back to childrenIds below.
      }
    }

    if (Array.isArray(frame.childrenIds)) {
      for (const id of frame.childrenIds) {
        try {
          expanded.push(await withTimeout(
            miro.board.getById(id),
            3000,
            '读取 Frame 子项超时。'
          ));
        } catch {
          // The child may have been deleted or may be unsupported for direct retrieval.
        }
      }
    }
  }

  return uniqueById(expanded);
}

function toEntry(item, index) {
  return {
    id: item.id,
    order: index + 1,
    type: item.type,
    category: getCategory(item),
    text: getPlainText(item)
  };
}

function updateSummary() {
  selectors.summary.replaceChildren();
  const counts = state.entries.reduce((acc, entry) => {
    acc.set(entry.type, (acc.get(entry.type) || 0) + 1);
    return acc;
  }, new Map());

  const fragment = document.createDocumentFragment();
  for (const type of getOrderedTypes()) {
    if (type !== 'sticky_note' && type !== 'text' && !counts.has(type)) {
      continue;
    }

    const card = document.createElement('div');
    card.className = 'summary-card';

    const count = document.createElement('span');
    count.textContent = counts.get(type) || 0;

    const label = document.createElement('small');
    label.textContent = getTypeLabel(type);

    card.append(count, label);
    fragment.append(card);
  }

  selectors.summary.append(fragment);
  selectors.exportButton.disabled = state.entries.length === 0;
  selectors.importButton.disabled = state.entries.length === 0;
  selectors.translateButton.disabled = state.entries.length === 0;
}

function renderColorSettings() {
  selectors.colorGroups.replaceChildren();
  const fragment = document.createDocumentFragment();

  const appendSwatchGroup = (type, role, titleText) => {
    const group = document.createElement('section');
    group.className = 'color-group';

    const title = document.createElement('div');
    title.className = 'color-group-title';
    title.textContent = titleText;

    const swatches = document.createElement('div');
    swatches.className = 'swatches';

    for (const color of getPaletteForType(type)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'swatch';
      button.style.setProperty('--swatch', color.hex);
      button.dataset.value = color.value;
      button.title = `${color.label} (${color.value})`;
      button.setAttribute('aria-label', `${titleText} ${color.label}`);

      if (getSelectedColor(type, role) === color.value) {
        button.classList.add('is-selected');
      }

      button.addEventListener('click', () => setSelectedColor(type, role, color.value));
      swatches.append(button);
    }

    group.append(title, swatches);
    fragment.append(group);
  };

  for (const type of getOrderedTypes()) {
    if (!state.entries.some((entry) => entry.type === type)) {
      continue;
    }

    if (supportsFillColor(type)) {
      appendSwatchGroup(type, 'fill', `${getTypeLabel(type)} 填充颜色`);
    }

    if (supportsTextColor(type)) {
      appendSwatchGroup(type, 'text', `${getTypeLabel(type)} 字体颜色`);
    }
  }

  selectors.colorGroups.append(fragment);
}

function renderPreview() {
  selectors.previewList.replaceChildren();

  if (!state.entries.length) {
    const empty = document.createElement('p');
    empty.textContent = '还没有可处理的文本条目。';
    selectors.previewList.append(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const entry of state.entries) {
    const node = document.createElement('article');
    node.className = 'entry';

    const title = document.createElement('strong');
    title.textContent = `${getCategoryLabel(entry.category)} #${entry.order} (${getTypeLabel(entry.type)})`;

    const text = document.createElement('p');
    text.textContent = entry.text;

    node.append(title, text);
    fragment.append(node);
  }
  selectors.previewList.append(fragment);
}

function clearErrorReport() {
  selectors.errorReport.hidden = true;
  selectors.errorReport.textContent = '';
}

function showErrorReport(errors) {
  selectors.errorReport.hidden = errors.length === 0;
  selectors.errorReport.textContent = errors.length
    ? ['部分条目处理失败：', ...errors.map((error, index) => `${index + 1}. ${error}`)].join('\n')
    : '';
}

async function scanSelection() {
  if (!window.miro?.board) {
    setStatus('请在 Miro board 内打开这个面板。');
    return;
  }

  setStatus('正在扫描当前选择...');
  try {
    const selectedItems = await withTimeout(
      miro.board.getSelection(),
      3000,
      '请在 Miro board 内打开这个面板后再扫描。'
    );
    const expandedItems = await expandFrames(selectedItems);
    const supportedItems = expandedItems.filter((item) => SUPPORTED_TEXT_TYPES.has(item.type));

    state.sourceItems = new Map(supportedItems.map((item) => [item.id, item]));
    state.entries = supportedItems
      .map(toEntry)
      .filter((entry) => entry.text.length > 0);

    const detectedLanguage = applyDetectedSourceLanguage();
    saveSettings();
    updateSummary();
    renderColorSettings();
    renderPreview();
    setStatus(state.entries.length
      ? `扫描完成：${state.entries.length} 个可翻译条目。源语言：${selectors.sourceLanguage.selectedOptions[0]?.textContent || detectedLanguage}。`
      : '当前选择里没有可读取的文本条目。');
  } catch (error) {
    setStatus(error.message);
  }
}

function formatTxt() {
  const blocks = [];
  blocks.push('# Board Text Translator for Miro 条目导出');
  blocks.push('# 请在每个“译文”块的 <<<TRANSLATION 和 TRANSLATION>>> 之间填写译文。');
  blocks.push('# 请保留 id / type / index 行，以便导入时准确匹配 Miro 对象。');
  blocks.push('');

  for (const type of getOrderedTypes()) {
    const entries = state.entries.filter((entry) => entry.type === type);
    if (!entries.length) {
      continue;
    }

    blocks.push(`## ${getTypeLabel(type)}`);
    for (const [index, entry] of entries.entries()) {
      blocks.push(`### ${index + 1}`);
      blocks.push(`id: ${entry.id}`);
      blocks.push(`type: ${entry.type}`);
      blocks.push(`index: ${index + 1}`);
      blocks.push('原文:');
      blocks.push('<<<SOURCE');
      blocks.push(entry.text);
      blocks.push('SOURCE>>>');
      blocks.push('译文:');
      blocks.push('<<<TRANSLATION');
      blocks.push('');
      blocks.push('TRANSLATION>>>');
      blocks.push('');
    }
    blocks.push('');
  }

  return blocks.join('\n').trimEnd();
}

function exportTxt() {
  const blob = new Blob([formatTxt()], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  link.href = url;
  link.download = `miro-text-export-${timestamp}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

function parseImportedTranslations(text) {
  const translations = new Map();
  const errors = [];
  const itemRegex = /###\s*(\d+)[\s\S]*?^id:\s*(.+?)\s*$[\s\S]*?^type:\s*(.+?)\s*$[\s\S]*?^译文:\s*[\r\n]+<<<TRANSLATION\r?\n([\s\S]*?)\r?\nTRANSLATION>>>/gm;
  let match;

  while ((match = itemRegex.exec(text)) !== null) {
    const [, index, id, type, translation] = match;
    const trimmedTranslation = translation.trim();
    if (!trimmedTranslation) {
      errors.push(`${getTypeLabel(type.trim())} #${index}: 译文为空。`);
      continue;
    }

    translations.set(id.trim(), trimmedTranslation);
  }

  if (!translations.size && !errors.length) {
    errors.push('没有识别到可导入的译文。请确认文件来自“导出条目”，并已填写 <<<TRANSLATION 和 TRANSLATION>>> 之间的内容。');
  }

  return { translations, errors };
}

async function createItemsFromTranslations(translations, initialErrors = []) {
  const errors = [...initialErrors];
  const currentIds = new Set(state.entries.map((entry) => entry.id));
  let created = 0;

  for (const id of translations.keys()) {
    if (!currentIds.has(id)) {
      errors.push(`导入文件中的 id ${id}: 当前扫描结果中找不到对应条目。`);
    }
  }

  for (const entry of state.entries) {
    const source = state.sourceItems.get(entry.id);
    const translatedText = translations.get(entry.id);

    if (!source) {
      errors.push(`${getTypeLabel(entry.type)} #${entry.order}: 找不到原对象。`);
      continue;
    }

    if (!translatedText) {
      errors.push(`${getTypeLabel(entry.type)} #${entry.order}: 缺少译文，已跳过。`);
      continue;
    }

    try {
      await createTranslatedItem(source, translatedText);
      created += 1;
    } catch (error) {
      errors.push(`${getTypeLabel(entry.type)} #${entry.order}: ${error.message}`);
    }
  }

  return { created, errors };
}

function importTranslations() {
  if (!state.entries.length) {
    setStatus('请先扫描需要写入译文的条目。');
    return;
  }

  selectors.importFile.value = '';
  selectors.importFile.click();
}

async function handleImportFile(event) {
  const file = event.target.files?.[0];
  if (!file) {
    return;
  }

  selectors.importButton.disabled = true;
  selectors.translateButton.disabled = true;
  clearErrorReport();
  setStatus('正在导入译文...');

  try {
    const text = await file.text();
    const { translations, errors: parseErrors } = parseImportedTranslations(text);
    const { created, errors } = await createItemsFromTranslations(translations, parseErrors);

    if (errors.length) {
      showErrorReport(errors);
      setStatus(`导入完成，已创建 ${created} 个译文对象，${errors.length} 个条目跳过或失败。请查看下方错误报告。`);
    } else {
      clearErrorReport();
      setStatus(`导入完成，已创建 ${created} 个译文对象。`);
    }
  } catch (error) {
    setStatus(`导入失败：${error.message}`);
  } finally {
    selectors.importButton.disabled = state.entries.length === 0;
    selectors.translateButton.disabled = state.entries.length === 0;
  }
}

function buildTranslatePayload(entries) {
  const provider = getProviderPreset();

  return {
    provider: provider.protocol,
    endpoint: selectors.endpoint.value.trim(),
    model: selectors.model.value.trim(),
    apiKey: selectors.apiKey.value.trim(),
    customPrompt: selectors.customPrompt.value.trim(),
    sourceLanguage: selectors.sourceLanguage.value || 'auto',
    targetLanguage: selectors.targetLanguage.value || 'Chinese Simplified',
    entries
  };
}

function getTranslatedPosition(item, minGap = 8) {
  const width = item.width || 180;
  const height = item.height || 120;
  const translatedWidth = width;
  const translatedHeight = height;
  const horizontalOffset = (width / 2) + (translatedWidth / 2) + minGap;
  const verticalOffset = (height / 2) + (translatedHeight / 2) + minGap;

  if (selectors.placement.value === 'left') {
    return { x: item.x - horizontalOffset, y: item.y };
  }

  if (selectors.placement.value === 'top') {
    return { x: item.x, y: item.y - verticalOffset };
  }

  if (selectors.placement.value === 'bottom') {
    return { x: item.x, y: item.y + verticalOffset };
  }

  return { x: item.x + horizontalOffset, y: item.y };
}

function applySingleDimension(props, item) {
  if (item.width) {
    props.width = item.width;
    return props;
  }

  if (item.height) {
    props.height = item.height;
  }

  return props;
}

function cloneBaseProps(item, content) {
  const position = getTranslatedPosition(item);

  return applySingleDimension({
    content,
    x: position.x,
    y: position.y,
    rotation: item.rotation,
    style: item.style ? { ...item.style } : undefined,
    shape: item.shape
  }, item);
}

async function createTranslatedItem(source, translatedText) {
  const content = toMiroHtml(translatedText);

  if (source.type === 'sticky_note') {
    const props = cloneBaseProps(source, content);
    props.style = {
      ...(props.style || {}),
      fillColor: getSelectedColor(source.type, 'fill')
    };
    return miro.board.createStickyNote(props);
  }

  if (source.type === 'text') {
    const props = cloneBaseProps(source, content);
    props.style = {
      ...(props.style || {}),
      fillColor: getSelectedColor(source.type, 'fill'),
      color: getSelectedColor(source.type, 'text')
    };
    return miro.board.createText(props);
  }

  if (source.type === 'shape') {
    const props = cloneBaseProps(source, content);
    props.style = {
      ...(props.style || {}),
      fillColor: getSelectedColor(source.type, 'fill'),
      color: getSelectedColor(source.type, 'text'),
      fillOpacity: 1
    };
    return miro.board.createShape(props);
  }

  if (source.type === 'card') {
    const position = getTranslatedPosition(source);
    const props = {
      title: translatedText.split(/\r?\n/)[0] || translatedText,
      description: translatedText,
      x: position.x,
      y: position.y,
      style: {
        ...(source.style || {}),
        cardTheme: getSelectedColor(source.type, 'fill'),
        fillBackground: true
      }
    };

    if (source.width) {
      props.width = source.width;
    }

    return miro.board.createCard(props);
  }

  if (source.type === 'app_card') {
    const position = getTranslatedPosition(source);
    const props = {
      title: translatedText.split(/\r?\n/)[0] || translatedText,
      description: translatedText,
      x: position.x,
      y: position.y,
      style: {
        ...(source.style || {}),
        cardTheme: getSelectedColor(source.type, 'fill'),
        fillBackground: true
      }
    };

    if (source.width) {
      props.width = source.width;
    }

    return miro.board.createAppCard(props);
  }

  throw new Error(`Unsupported item type: ${source.type}`);
}

async function translateAndDuplicate() {
  if (!state.entries.length) {
    return;
  }

  if (
    selectors.sourceLanguage.value !== 'auto' &&
    selectors.sourceLanguage.value === selectors.targetLanguage.value
  ) {
    setStatus('源语言和目标语言相同，请修改后再翻译。');
    return;
  }

  selectors.translateButton.disabled = true;
  clearErrorReport();
  setStatus('正在准备翻译内容...');

  try {
    const {
      directTranslations,
      entriesForModel,
      errors: prepareErrors
    } = prepareEntriesForTranslation();
    const translations = new Map(directTranslations);

    if (entriesForModel.length) {
      setStatus(`正在请求翻译：${entriesForModel.length} 个条目...`);
      const response = await fetch('/translate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(buildTranslatePayload(entriesForModel))
      });

      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || '翻译请求失败。');
      }

      for (const item of data.translations) {
        translations.set(item.id, removeLinks(item.text));
      }
    }

    const { created, errors } = await createItemsFromTranslations(translations, prepareErrors);

    if (errors.length) {
      console.warn('Board Text Translator for Miro copy errors:', errors);
      showErrorReport(errors);
      setStatus(`翻译完成，已创建 ${created} 个复制体，${errors.length} 个失败。请查看下方错误报告。`);
    } else {
      clearErrorReport();
      setStatus(`翻译完成，已创建 ${created} 个复制体。`);
    }
  } catch (error) {
    setStatus(error.message);
  } finally {
    selectors.translateButton.disabled = state.entries.length === 0;
  }
}

selectors.refreshButton.addEventListener('click', scanSelection);
selectors.exportButton.addEventListener('click', exportTxt);
selectors.importButton.addEventListener('click', importTranslations);
selectors.importFile.addEventListener('change', handleImportFile);
selectors.translateButton.addEventListener('click', translateAndDuplicate);
selectors.provider.addEventListener('change', () => {
  applyProviderPreset();
  saveSettings();
});
fillSelect(selectors.sourceLanguage, LANGUAGES, 'auto');
fillSelect(selectors.targetLanguage, LANGUAGES.filter((language) => language.value !== 'auto'), 'Chinese Simplified');
fillSelect(selectors.provider, PROVIDERS, 'openai');
applyProviderPreset();
loadSettings();
bindSettingsCache();
selectors.exportButton.disabled = true;
selectors.importButton.disabled = true;
selectors.translateButton.disabled = true;
updateSummary();
renderColorSettings();
renderPreview();

scanSelection();
