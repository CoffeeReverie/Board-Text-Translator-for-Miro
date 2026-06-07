# Board Text Translator for Miro

一个 Miro Web SDK app，用于扫描当前选中区域或 Frame 内的文本条目，导出可回填的 TXT，或调用大模型翻译后在原对象旁边创建译文对象。

本项目是一个独立开发的 Miro 第三方应用，与 Miro 官方无从属、赞助或背书关系。

支持的对象类型：

```text
Sticky Notes
Text
Shape
Card
App Card
```

## 本地运行

```powershell
npm start
```

默认地址：

```text
http://localhost:3000/
```

彩色图标：

```text
http://localhost:3000/icon.svg
```

## Miro App 配置

在 Miro Developer Dashboard 中创建或更新 app：

1. 打开 https://miro.com/app/settings/user-profile/apps/
2. 选择和目标 board 相同的 Developer team。
3. 新建 app，或打开已有 app。
4. 将 [miro-app.yaml](./miro-app.yaml) 的内容复制到 manifest/config 中，或逐项确认：
   - `sdkVersion: SDK_V2`
   - `sdkUri: http://localhost:3000/`
   - `scopes: boards:read`, `boards:write`
   - `boardPicker.allowedDomains: localhost`
   - `icons.outline` 有 SVG 内容
5. 保存后点击 `Install app and get OAuth token`。
6. 回到 Miro board，点左下角 Plus / Apps，搜索 `Board Text Translator for Miro` 并打开。

本地开发时 Miro 支持 `http://localhost`。如果 board 里找不到 app，优先检查 app 安装的 team 是否和 board 所在 team 一致。

## 使用方式

1. 在 Miro board 中选中一批对象，或选中一个 Frame。
2. 打开 app 面板，点击“扫描”。
3. 确认统计结果和颜色设置。
4. 可选操作：
   - 点击“导出条目”下载 TXT。
   - 点击“翻译”直接调用模型并写入译文对象。
   - 在导出的 TXT 中填写译文后，点击“导入条目翻译”写入译文对象。

译文位置可设置为右侧、左侧、上方或下方。复制体会贴近原对象边缘，仅保留小间距。

## 翻译规则

程序内翻译时会应用以下规则：

- 链接会在发送给模型前移除，也不会写入译文对象。
- 纯链接条目会静默跳过，不进入错误报告。
- 如果条目已是目标语言，则不调用模型，直接写入清理后的原文。
- 如果条目中同时包含目标语言和其他语言，只翻译非目标语言部分，并保留已有目标语言内容。
- 专有名词保留不翻译，包括地名、商店名、品牌名、产品名、组织名、人名等。
- 如果源语言和目标语言相同，且源语言不是“自动检测”，不会执行翻译。

## 导出与导入

导出的 TXT 会为每个条目生成可回填结构：

```text
### 1
id: ...
type: sticky_note
index: 1
原文:
<<<SOURCE
...
SOURCE>>>
译文:
<<<TRANSLATION
在这里填写译文
TRANSLATION>>>
```

导入前需要先扫描同一批 board 条目。导入时 app 会按 `id` 匹配当前扫描结果：

- 译文为空：跳过并写入错误报告。
- 当前扫描结果中找不到该 `id`：跳过并写入错误报告。
- 某条写入失败：跳过该条并继续处理其他条目。

## 设置缓存

面板会自动保存最后一次使用的设置：

```text
源语言
目标语言
Provider
Base URL
Model
API Key
提示词
译文位置
填充颜色
字体颜色
```

缓存保存在当前浏览器 / Miro app 环境的 `localStorage` 中。请注意，API Key 也会保存在本地环境中。

## 安全说明

- 不要提交 `.env`、服务器日志、导出的 TXT、真实 API Key、Miro OAuth token 或云服务器密钥。
- 生产部署时建议限制服务器日志，避免记录 board 文本、翻译内容、API Key 和 OAuth 信息。
- `/translate` 会校验 Base URL。公网访问时不允许请求 `localhost`、内网地址或非 HTTPS 地址，避免服务被当作开放代理。
- Ollama / 本地模型适合本地开发环境。部署到公网服务器后，用户本机的 Ollama 不会被远程服务器直接访问。

## Provider

Provider 下拉框会自动填入 Base URL 和推荐 Model，用户仍可手动修改。

当前预设包括：

```text
OpenAI
Anthropic Claude（经 OpenRouter）
Google Gemini
Mistral AI
Groq
OpenRouter
DeepSeek
通义千问 / DashScope（中国大陆）
通义千问 / DashScope（国际）
智谱 GLM / Z.ai
Moonshot / Kimi
MiniMax
火山方舟 / Doubao（中国大陆）
腾讯混元（中国大陆）
百度千帆（中国大陆）
SiliconFlow（中国大陆）
Together AI
Ollama / 本地模型
自定义 OpenAI-compatible
```

除 Ollama 外，Provider 按 OpenAI-compatible `/chat/completions` 调用。

### OpenAI-Compatible

面板中通常需要：

```text
Base URL: https://api.openai.com/v1
Model: gpt-4.1-mini
API Key: your-api-key
```

也可以用环境变量给本地代理提供默认值：

```powershell
$env:OPENAI_API_KEY="YOUR_OPENAI_API_KEY"
$env:OPENAI_MODEL="gpt-4.1-mini"
$env:OPENAI_COMPATIBLE_BASE_URL="https://api.openai.com/v1"
npm start
```

### Ollama / 本地模型

先启动 Ollama，然后选择 `Ollama / 本地模型`：

```text
Base URL: http://localhost:11434
Model: qwen2.5:7b
```

环境变量：

```powershell
$env:OLLAMA_BASE_URL="http://localhost:11434"
$env:OLLAMA_MODEL="qwen2.5:7b"
npm start
```

## 颜色设置

颜色设置会根据扫描结果动态显示：

- Sticky Notes：填充颜色。
- Text：填充颜色、字体颜色。
- Shape：填充颜色、字体颜色。
- Card / App Card：填充颜色。

只有扫描到某种类型，才会显示对应统计和颜色设置。

## 当前能力边界

- “框选区域”依赖 Miro 原生选择结果；用户先框选对象，app 再读取 `getSelection()`。
- 选中 Frame 时优先读取 `frame.getChildren()`，并回退到 `childrenIds`。
- 复杂富文本会被转成普通段落文本，复杂样式不保证完全保留。
- Card / App Card 会创建新的卡片对象，但复杂自定义字段暂未复制。
- 语言检测是本地轻量判断，用户可手动修正源语言。

## 参考文档

- Miro Web SDK Reference: https://developers.miro.com/docs/sdk-reference
- Board API: https://developers.miro.com/docs/websdk-reference-board
- Sticky Note: https://developers.miro.com/docs/websdk-reference-sticky-note
- Text: https://developers.miro.com/docs/websdk-reference-text
- Shape: https://developers.miro.com/docs/websdk-reference-shape
- Card: https://developers.miro.com/docs/websdk-reference-card
- Frame: https://developers.miro.com/docs/websdk-reference-frame
- App icon / panel: https://developers.miro.com/docs/add-icon-click-to-your-app
