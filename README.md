# AI 留言簿（Guestbook）

访客填写昵称 + 留言提交后，后端实时调用 **Gemini** 做情感分析、内容风控并生成一句话回复，通过审核的留言连同结果写入 **Supabase**，前端按时间倒序展示。

## 功能
- 提交留言（昵称 + 内容，前端非空校验）
- AI 情感标签：`positive` 积极 / `neutral` 中立 / `negative` 消极
- 风控拦截：辱骂、广告推广、泄露隐私的留言不入库，返回拒绝原因
- 通过审核的留言附带一条不超过 30 字的 AI 友好回复
- 留言列表按创建时间倒序，展示昵称、情感徽章、内容、AI 回复、时间

## 技术栈
- 后端：Node.js + Express
- 前端：原生 HTML / CSS / JavaScript（`public/`）
- 数据库：Supabase（PostgreSQL，REST 接口）
- AI：Gemini `gemini-3.5-flash-lite`
- 配置：`.env.local`（已在 `.gitignore` 中排除，勿提交仓库）

## 目录结构
```
.
├── server.js                  # Express 后端：Gemini 分析 + Supabase 入库
├── public/
│   ├── index.html             # 留言簿页面
│   ├── style.css              # 样式与情感徽章配色
│   └── app.js                 # 前端提交 / 列表渲染逻辑
├── supabase/
│   ├── messages.sql           # 建表 + RLS 策略 + anon 授权
│   └── SETUP.md               # Supabase 手动接入说明
├── ai-studio-samples/
│   ├── system-instruction.txt # 调试好的系统指令（后端启动时读取）
│   └── quickstart.*           # Gemini 调用示例代码
├── PRD.md                     # 产品需求文档
└── .env.local                 # 本地密钥（不进仓库）
```

## 环境变量（`.env.local`）
```
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.5-flash-lite
SUPABASE_URL=https://<ref>.supabase.co
SUPABASE_ANON_KEY=sb_publishable_...
SUPABASE_DB_PASSWORD=...
```

## 本地运行
```powershell
# 1. 安装依赖
npm install

# 2. 启动后端（同时托管前端静态页面）
npm start

# 3. 浏览器打开
http://localhost:3000
```

## 数据库
留言表 `messages`：`id`、`author`、`content`、`sentiment`、`ai_reply`、`created_at`。
建表与授权语句见 `supabase/messages.sql`，已在 Supabase SQL Editor 执行完成。
> 练习阶段 RLS 放开了匿名读取 / 提交；正式上线前应收紧策略并移除公网可写权限。

## 已验收场景
- 正常积极留言 → 入库，标签「积极」，附带 AI 回复，列表可见。
- 文明的消极留言 → 入库，标签「消极」，附带安抚式回复。
- 辱骂留言 → 被拦截，返回「包含辱骂内容」，数据库无记录。
- 前端表单提交 → 提示“留言提交成功！”，新留言置顶展示，输入框清空。

## 安全备注
- `GEMINI_API_KEY`、`SUPABASE_DB_PASSWORD`、Service Role 密钥只保存在后端 `.env.local`，不下发前端、不提交 Git。
- `SUPABASE_ANON_KEY`（publishable 公钥）本就可用于前端，配合 RLS 使用。
