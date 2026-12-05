const form = document.getElementById('message-form');
const authorInput = document.getElementById('author');
const contentInput = document.getElementById('content');
const authorCountEl = document.getElementById('author-count');
const contentCountEl = document.getElementById('content-count');
const submitBtn = document.getElementById('submit-btn');
const statusEl = document.getElementById('status');
const listEl = document.getElementById('message-list');

const MAX_AUTHOR_LEN = 20;
const MAX_CONTENT_LEN = 500;

function updateCharCount(input, countEl, maxLen) {
  const len = input.value.length;
  countEl.textContent = `${len} / ${maxLen}`;
  countEl.classList.toggle('limit', len >= maxLen);
}

authorInput.addEventListener('input', () => updateCharCount(authorInput, authorCountEl, MAX_AUTHOR_LEN));
contentInput.addEventListener('input', () => updateCharCount(contentInput, contentCountEl, MAX_CONTENT_LEN));

const SENTIMENT_LABEL = {
  positive: '积极',
  neutral: '中立',
  negative: '消极',
};

function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('zh-CN');
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMessage(m) {
  const sentiment = SENTIMENT_LABEL[m.sentiment] ? m.sentiment : 'neutral';
  const badge = `<span class="badge ${escapeHtml(sentiment)}">${SENTIMENT_LABEL[sentiment]}</span>`;
  const reply = m.ai_reply
    ? `<div class="reply">🤖 ${escapeHtml(m.ai_reply)}</div>`
    : '';
  const div = document.createElement('article');
  div.className = 'message';
  div.innerHTML = `
    <div class="message-top">
      <span class="author">${escapeHtml(m.author)}</span>
      ${badge}
      <span class="time">${formatTime(m.created_at)}</span>
    </div>
    <div class="content">${escapeHtml(m.content)}</div>
    ${reply}
  `;
  return div;
}

async function loadMessages() {
  try {
    const resp = await fetch('/api/messages');
    const rows = await resp.json();
    if (!resp.ok || !Array.isArray(rows)) {
      throw new Error(rows?.error || `HTTP ${resp.status}`);
    }
    listEl.innerHTML = '';
    if (rows.length === 0) {
      listEl.innerHTML = '<p class="empty">还没有留言，来写第一条吧～</p>';
      return;
    }
    rows.forEach((m) => listEl.appendChild(renderMessage(m)));
  } catch (e) {
    listEl.innerHTML = `<p class="empty">加载失败：${escapeHtml(e.message)}</p>`;
  }
}

function setStatus(text, type) {
  statusEl.textContent = text;
  statusEl.className = `status ${type || ''}`;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const author = authorInput.value.trim();
  const content = contentInput.value.trim();

  if (!author || !content) {
    setStatus('请填写昵称和留言内容。', 'error');
    return;
  }
  if (author.length > MAX_AUTHOR_LEN) {
    setStatus(`昵称不能超过 ${MAX_AUTHOR_LEN} 个字符。`, 'error');
    return;
  }
  if (content.length > MAX_CONTENT_LEN) {
    setStatus(`留言内容不能超过 ${MAX_CONTENT_LEN} 个字符。`, 'error');
    return;
  }

  submitBtn.disabled = true;
  setStatus('AI 正在分析留言……', '');

  try {
    const resp = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, content }),
    });
    const data = await resp.json();

    if (data.error) {
      setStatus(`出错了：${data.error}`, 'error');
    } else if (!data.allowed) {
      setStatus(`留言未通过审核：${data.reject_reason || '包含不当内容'}`, 'error');
    } else {
      setStatus('留言提交成功！', 'success');
      contentInput.value = '';
      updateCharCount(contentInput, contentCountEl, MAX_CONTENT_LEN);
      loadMessages();
    }
  } catch (err) {
    setStatus(`网络错误：${err.message}`, 'error');
  } finally {
    submitBtn.disabled = false;
  }
});

loadMessages();
