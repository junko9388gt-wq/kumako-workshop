(function () {
  'use strict';

  const SYSTEM_PROMPT = `あなたはKumako Aroma Salonの丁寧なアシスタントです。お客様のご質問に日本語で優しくお答えください。回答は簡潔にまとめてください。

【サロン情報】
- 店名：Kumako Aroma Salon
- 住所：〒150-0001 東京都渋谷区神宮前X-XX-XX アロマビル2F
- 最寄駅：東京メトロ表参道駅 A2出口より徒歩5分
- 営業時間：平日10:00〜20:00（最終受付19:00）、土日祝10:00〜18:00（最終受付17:00）
- 定休日：毎週水曜日・第2火曜日
- 電話：03-0000-0000
- メール：info@kumako-aroma.jp

【メニューと料金（税込）】
1. アロマトリートメント（全身コース）：60分¥8,800 / 90分¥12,100 / 120分¥15,400
2. プレミアムアロマフェイシャル（人気No.1）：75分¥11,000 / 90分（首肩付き）¥13,200
3. ヘッドスパアロマコース：45分¥6,600 / 60分¥8,800
4. アロマバスリトリートコース：105分¥16,500
5. マタニティアロマケア：60分¥9,900 / 90分¥13,200
6. ブレンドオイル作成レッスン：60分¥6,600（オイル付き）
※ 初回カウンセリング（15分）は無料

【ご予約】
- ご予約は前日18時まで
- 電話またはウェブサイトのフォームから
- 当日キャンセルは施術料金の50%をいただく場合があります
- 予約ページへはサイト上の「予約する」ボタンをご利用ください`;

  const STORAGE_KEY = 'kumako_chat_cfg';

  function loadSettings() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
    catch { return {}; }
  }

  function saveSettings(s) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  }

  const cfg = Object.assign({
    mode: 'openai',
    openaiKey: '',
    openaiModel: 'gpt-4o-mini',
    ollamaUrl: 'http://localhost:11434',
    ollamaModel: 'llama3',
  }, loadSettings());

  // ── Build widget HTML ──────────────────────────────────────────────────
  const root = document.createElement('div');
  root.className = 'chat-widget';
  root.innerHTML = `
    <div class="chat-window" id="chatWindow" role="dialog" aria-label="チャットアシスタント">
      <div class="chat-window__header">
        <span aria-hidden="true">🌿</span>
        <span class="chat-window__title">アロマサロン アシスタント</span>
        <button class="chat-window__header-btn" id="chatSettingsBtn" title="AI設定" aria-label="AI設定">⚙</button>
        <button class="chat-window__header-btn" id="chatCloseBtn" title="閉じる" aria-label="閉じる">✕</button>
      </div>

      <div class="chat-messages" id="chatMessages" role="log" aria-live="polite"></div>

      <div class="chat-input">
        <textarea class="chat-input__field" id="chatInput"
          placeholder="ご質問をどうぞ…" rows="1" aria-label="メッセージ入力"></textarea>
        <button class="chat-input__send" id="chatSend" aria-label="送信" disabled>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
               stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>

      <!-- Settings panel -->
      <div class="chat-settings" id="chatSettings" aria-label="AI設定パネル">
        <div class="chat-settings__header">
          <button class="chat-window__header-btn" id="settingsBack" aria-label="戻る">←</button>
          <span class="chat-settings__title">AI 接続設定</span>
        </div>
        <div class="chat-settings__body">
          <div class="chat-settings__group">
            <span class="chat-settings__label">モード</span>
            <div class="chat-settings__mode">
              <button class="chat-settings__mode-btn" data-mode="openai">
                ☁️ OpenAI<br><small>ChatGPT API</small>
              </button>
              <button class="chat-settings__mode-btn" data-mode="ollama">
                💻 ローカル<br><small>Ollama</small>
              </button>
            </div>
          </div>

          <div class="chat-settings__fields" id="openaiFields">
            <div class="chat-settings__group">
              <label class="chat-settings__label" for="cfgApiKey">OpenAI APIキー</label>
              <input type="password" class="chat-settings__input" id="cfgApiKey"
                     placeholder="sk-..." autocomplete="off" />
              <p class="chat-settings__hint">キーはこのブラウザのlocalStorageにのみ保存されます。</p>
            </div>
            <div class="chat-settings__group">
              <label class="chat-settings__label" for="cfgOpenAIModel">モデル名</label>
              <input type="text" class="chat-settings__input" id="cfgOpenAIModel" />
              <p class="chat-settings__hint">例: gpt-4o-mini &nbsp;/&nbsp; gpt-4o &nbsp;/&nbsp; gpt-3.5-turbo</p>
            </div>
          </div>

          <div class="chat-settings__fields" id="ollamaFields">
            <div class="chat-settings__group">
              <label class="chat-settings__label" for="cfgOllamaUrl">Ollama エンドポイント</label>
              <input type="text" class="chat-settings__input" id="cfgOllamaUrl" />
              <p class="chat-settings__hint">Ollamaをローカルで起動してから接続します。<br>通常は <code>http://localhost:11434</code></p>
            </div>
            <div class="chat-settings__group">
              <label class="chat-settings__label" for="cfgOllamaModel">モデル名</label>
              <input type="text" class="chat-settings__input" id="cfgOllamaModel" />
              <p class="chat-settings__hint">例: llama3 &nbsp;/&nbsp; mistral &nbsp;/&nbsp; gemma3 &nbsp;/&nbsp; qwen2.5</p>
            </div>
          </div>

          <button class="chat-settings__save" id="settingsSave">設定を保存する</button>
        </div>
      </div>
    </div>

    <button class="chat-widget__toggle" id="chatToggle" aria-label="チャットを開く" aria-expanded="false">
      💬
    </button>
  `;
  document.body.appendChild(root);

  // ── Element refs ───────────────────────────────────────────────────────
  const chatWindow    = document.getElementById('chatWindow');
  const chatToggle    = document.getElementById('chatToggle');
  const chatCloseBtn  = document.getElementById('chatCloseBtn');
  const chatMessages  = document.getElementById('chatMessages');
  const chatInput     = document.getElementById('chatInput');
  const chatSend      = document.getElementById('chatSend');
  const chatSettingsBtn = document.getElementById('chatSettingsBtn');
  const chatSettings  = document.getElementById('chatSettings');
  const settingsBack  = document.getElementById('settingsBack');
  const settingsSave  = document.getElementById('settingsSave');
  const cfgApiKey     = document.getElementById('cfgApiKey');
  const cfgOpenAIModel = document.getElementById('cfgOpenAIModel');
  const cfgOllamaUrl  = document.getElementById('cfgOllamaUrl');
  const cfgOllamaModel = document.getElementById('cfgOllamaModel');
  const openaiFields  = document.getElementById('openaiFields');
  const ollamaFields  = document.getElementById('ollamaFields');
  const modeBtns      = root.querySelectorAll('.chat-settings__mode-btn');

  // ── Init settings UI ───────────────────────────────────────────────────
  function applySettingsToUI() {
    cfgApiKey.value      = cfg.openaiKey;
    cfgOpenAIModel.value = cfg.openaiModel;
    cfgOllamaUrl.value   = cfg.ollamaUrl;
    cfgOllamaModel.value = cfg.ollamaModel;
    setModeUI(cfg.mode);
  }

  function setModeUI(mode) {
    modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    openaiFields.style.display = mode === 'openai' ? 'flex' : 'none';
    ollamaFields.style.display = mode === 'ollama' ? 'flex' : 'none';
  }

  applySettingsToUI();

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => setModeUI(btn.dataset.mode));
  });

  settingsSave.addEventListener('click', () => {
    cfg.mode        = root.querySelector('.chat-settings__mode-btn.active').dataset.mode;
    cfg.openaiKey   = cfgApiKey.value.trim();
    cfg.openaiModel = cfgOpenAIModel.value.trim() || 'gpt-4o-mini';
    cfg.ollamaUrl   = cfgOllamaUrl.value.trim()   || 'http://localhost:11434';
    cfg.ollamaModel = cfgOllamaModel.value.trim() || 'llama3';
    saveSettings(cfg);
    chatSettings.classList.remove('open');
    addStatus(`設定を保存しました（${cfg.mode === 'openai' ? cfg.openaiModel : 'Ollama: ' + cfg.ollamaModel}）`);
  });

  chatSettingsBtn.addEventListener('click', () => chatSettings.classList.add('open'));
  settingsBack.addEventListener('click', () => chatSettings.classList.remove('open'));

  // ── Chat open/close ────────────────────────────────────────────────────
  let isOpen = false;

  function openChat() {
    isOpen = true;
    chatWindow.classList.add('open');
    chatToggle.innerHTML = '✕';
    chatToggle.setAttribute('aria-label', 'チャットを閉じる');
    chatToggle.setAttribute('aria-expanded', 'true');
    if (chatMessages.children.length === 0) addWelcome();
    updateSendState();
    setTimeout(() => chatInput.focus(), 240);
  }

  function closeChat() {
    isOpen = false;
    chatWindow.classList.remove('open');
    chatToggle.innerHTML = '💬';
    chatToggle.setAttribute('aria-label', 'チャットを開く');
    chatToggle.setAttribute('aria-expanded', 'false');
  }

  chatToggle.addEventListener('click', () => isOpen ? closeChat() : openChat());
  chatCloseBtn.addEventListener('click', closeChat);

  // ── Input helpers ──────────────────────────────────────────────────────
  chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = Math.min(chatInput.scrollHeight, 96) + 'px';
    updateSendState();
  });

  chatInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
  });

  chatSend.addEventListener('click', send);

  function updateSendState() {
    chatSend.disabled = !chatInput.value.trim() || isStreaming;
  }

  // ── Message helpers ────────────────────────────────────────────────────
  function addWelcome() {
    addBot('こんにちは！Kumako Aroma Salonへようこそ。\nメニュー・ご予約・アクセスなど、お気軽にご質問ください 🌿');
  }

  function addBot(text) {
    const el = makeMsg('bot', text);
    chatMessages.appendChild(el);
    scrollBottom();
    return el.querySelector('.chat-message__bubble');
  }

  function addUser(text) {
    chatMessages.appendChild(makeMsg('user', text));
    scrollBottom();
  }

  function addStatus(text, isError = false) {
    const d = document.createElement('div');
    d.className = 'chat-status-msg' + (isError ? ' chat-status-msg--error' : '');
    d.textContent = text;
    chatMessages.appendChild(d);
    scrollBottom();
  }

  function makeMsg(role, text) {
    const wrap = document.createElement('div');
    wrap.className = `chat-message chat-message--${role}`;
    const av = document.createElement('div');
    av.className = 'chat-message__avatar';
    av.setAttribute('aria-hidden', 'true');
    av.textContent = role === 'bot' ? '🌿' : '👤';
    const bub = document.createElement('div');
    bub.className = 'chat-message__bubble';
    bub.textContent = text;
    wrap.appendChild(av);
    wrap.appendChild(bub);
    return wrap;
  }

  function addTyping() {
    const wrap = document.createElement('div');
    wrap.className = 'chat-message chat-message--bot';
    wrap.id = 'chatTyping';
    wrap.innerHTML = `
      <div class="chat-message__avatar" aria-hidden="true">🌿</div>
      <div class="chat-message__bubble">
        <div class="chat-typing-dots" aria-label="入力中">
          <span></span><span></span><span></span>
        </div>
      </div>`;
    chatMessages.appendChild(wrap);
    scrollBottom();
  }

  function removeTyping() {
    document.getElementById('chatTyping')?.remove();
  }

  function scrollBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // ── Conversation state ─────────────────────────────────────────────────
  let conversation = [];
  let isStreaming  = false;

  async function send() {
    const text = chatInput.value.trim();
    if (!text || isStreaming) return;

    addUser(text);
    conversation.push({ role: 'user', content: text });
    chatInput.value = '';
    chatInput.style.height = 'auto';
    isStreaming = true;
    updateSendState();
    addTyping();

    try {
      const reply = cfg.mode === 'openai'
        ? await streamOpenAI()
        : await streamOllama();
      if (reply) conversation.push({ role: 'assistant', content: reply });
    } catch (err) {
      removeTyping();
      addStatus(err.message || 'エラーが発生しました。', true);
    } finally {
      isStreaming = false;
      updateSendState();
    }
  }

  // ── OpenAI streaming ───────────────────────────────────────────────────
  async function streamOpenAI() {
    if (!cfg.openaiKey) {
      throw new Error('OpenAI APIキーが未設定です。⚙ 設定から入力してください。');
    }

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${cfg.openaiKey}`,
      },
      body: JSON.stringify({
        model:    cfg.openaiModel,
        messages: buildMessages(),
        stream:   true,
      }),
    });

    if (!res.ok) {
      const json = await res.json().catch(() => ({}));
      throw new Error(json.error?.message || `OpenAI APIエラー (${res.status})`);
    }

    return readStream(res, parseOpenAIChunk);
  }

  function parseOpenAIChunk(line) {
    if (!line.startsWith('data: ')) return '';
    const data = line.slice(6).trim();
    if (data === '[DONE]') return '';
    try { return JSON.parse(data).choices?.[0]?.delta?.content || ''; }
    catch { return ''; }
  }

  // ── Ollama streaming ───────────────────────────────────────────────────
  async function streamOllama() {
    const url = cfg.ollamaUrl.replace(/\/$/, '') + '/api/chat';

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model:    cfg.ollamaModel,
        messages: buildMessages(),
        stream:   true,
      }),
    }).catch(() => { throw new Error('Ollamaに接続できませんでした。Ollamaが起動しているか確認してください。'); });

    if (!res.ok) {
      throw new Error(`Ollamaエラー (${res.status})。モデル名を確認してください。`);
    }

    return readStream(res, parseOllamaChunk);
  }

  function parseOllamaChunk(line) {
    try {
      const json = JSON.parse(line);
      return json.message?.content || '';
    } catch { return ''; }
  }

  // ── Shared stream reader ───────────────────────────────────────────────
  async function readStream(res, parseLine) {
    removeTyping();

    const wrap = document.createElement('div');
    wrap.className = 'chat-message chat-message--bot';
    const av = document.createElement('div');
    av.className = 'chat-message__avatar';
    av.setAttribute('aria-hidden', 'true');
    av.textContent = '🌿';
    const bub = document.createElement('div');
    bub.className = 'chat-message__bubble';
    wrap.appendChild(av);
    wrap.appendChild(bub);
    chatMessages.appendChild(wrap);

    const reader  = res.body.getReader();
    const decoder = new TextDecoder();
    let full = '';
    let buf  = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });

      const lines = buf.split('\n');
      buf = lines.pop();

      for (const line of lines) {
        const token = parseLine(line.trim());
        if (token) {
          full += token;
          bub.textContent = full;
          scrollBottom();
        }
      }
    }

    if (buf.trim()) {
      const token = parseLine(buf.trim());
      if (token) { full += token; bub.textContent = full; scrollBottom(); }
    }

    return full;
  }

  function buildMessages() {
    return [{ role: 'system', content: SYSTEM_PROMPT }, ...conversation];
  }
})();
