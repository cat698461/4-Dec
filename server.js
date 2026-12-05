// AI 留言簿后端：调用 Gemini 分析留言，通过 Supabase REST 入库
require('dotenv').config({ path: __dirname + '/.env.local' });
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!GEMINI_API_KEY || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ 缺少环境变量，请检查 .env.local 中的 GEMINI_API_KEY / SUPABASE_URL / SUPABASE_ANON_KEY');
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 读取系统指令（与 Playground 中调试好的提示词保持一致）
function loadSystemInstruction() {
  try {
    return fs.readFileSync(
      path.join(__dirname, 'ai-studio-samples', 'system-instruction.txt'),
      'utf8'
    );
  } catch {
    return '你是留言簿的内容审核与回复助手。只输出 JSON：allowed, reject_reason, sentiment, ai_reply。';
  }
}
const SYSTEM_INSTRUCTION = loadSystemInstruction();

const VALID_SENTIMENTS = new Set(['positive', 'neutral', 'negative']);

// 调用 Gemini 完成情感分析 + 风控 + 生成回复
async function analyzeMessage(author, content) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
  const body = {
    system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
    contents: [
      {
        role: 'user',
        parts: [{ text: `昵称：${author}；留言：${content}` }],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          allowed: { type: 'BOOLEAN' },
          reject_reason: { type: 'STRING' },
          sentiment: { type: 'STRING', enum: ['positive', 'neutral', 'negative'] },
          ai_reply: { type: 'STRING' },
        },
        required: ['allowed', 'reject_reason', 'sentiment', 'ai_reply'],
      },
    },
  };

  const resp = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Gemini API 错误 ${resp.status}: ${errText}`);
  }

  const data = await resp.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';

  // 去掉可能的 ```json 代码块包裹，再解析 JSON
  const cleaned = text.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(`AI 返回不是有效 JSON：${text}`);
  }

  const allowed = parsed.allowed === true;
  const sentiment = VALID_SENTIMENTS.has(parsed.sentiment) ? parsed.sentiment : 'neutral';

  return {
    allowed,
    reject_reason: allowed ? '' : String(parsed.reject_reason || '内容未通过审核').trim(),
    sentiment,
    ai_reply: allowed ? String(parsed.ai_reply || '').trim() : '',
  };
}

// Supabase REST 通用请求
async function supabaseFetch(path, options = {}) {
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    ...(options.headers || {}),
  };
  const resp = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...options, headers });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Supabase 错误 ${resp.status}: ${errText}`);
  }
  return resp.json();
}

// 获取留言列表（最新优先）
app.get('/api/messages', async (_req, res) => {
  try {
    const rows = await supabaseFetch('messages?select=*&order=created_at.desc');
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 提交留言：先交 AI 分析，通过后入库
app.post('/api/messages', async (req, res) => {
  try {
    const author = String(req.body.author || '').trim();
    const content = String(req.body.content || '').trim();

    if (!author || !content) {
      return res.status(400).json({ error: '昵称和留言内容不能为空' });
    }
    if (author.length > 20) {
      return res.status(400).json({ error: '昵称不能超过 20 个字符' });
    }
    if (content.length > 500) {
      return res.status(400).json({ error: '留言内容不能超过 500 个字符' });
    }

    const ai = await analyzeMessage(author, content);

    // 风控拦截：不入库，返回原因
    if (!ai.allowed) {
      return res.json({ allowed: false, reject_reason: ai.reject_reason });
    }

    const row = {
      author,
      content,
      sentiment: ai.sentiment,
      ai_reply: ai.ai_reply,
    };

    const inserted = await supabaseFetch('messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify(row),
    });

    res.json({ allowed: true, message: Array.isArray(inserted) ? inserted[0] : inserted });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ AI 留言簿已启动: http://localhost:${PORT}`);
});
