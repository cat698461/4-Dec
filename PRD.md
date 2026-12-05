# AI 留言簿（Guestbook）PRD 产品需求文档

## 1. 项目背景与目标
开发一个 Web 版 AI 留言簿（Guestbook）。访客在页面填写昵称和留言提交后，系统**实时调用外部 AI API** 对留言做情感分析、内容风控，并自动生成一条简短回复，留言与分析结果存入 Supabase 数据库。

> 区分两类 AI：
> - **开发阶段**：使用 Anti-Gravity 等 AI 辅助生成代码。
> - **运行阶段**：已发布的留言簿程序在运行时调用 Gemini API 实时分析留言。

## 2. 用户与范围
- **用户角色**：普通访客，仅填写昵称 + 留言内容。
- **本期不实现**：注册/登录、留言修改、留言删除、点赞、评论楼中楼等功能（简化练习）。

## 3. 功能需求

### 3.1 提交留言
- 表单包含两个输入项：**昵称（nickname / author）**、**留言内容（content）**。
- 提交前前端做基础校验：昵称与内容不能为空；内容长度限制由前端提示。
- 提交后先交由 AI 做风控判断，通过后才写入数据库。

### 3.2 留言列表
- 留言按**创建时间倒序**排列（最新发布的排在最前）。
- 每条留言展示：昵称、留言内容、情感标签、AI 回复、发布时间。

### 3.3 AI 情感分析
- 对每条留言判定情感，取值三选一：
  - `positive`（积极）
  - `neutral`（中立）
  - `negative`（消极）
- 情感结果以标签（Badge）形式自动附加到留言上。

### 3.4 内容风控
- 若留言包含以下任一情况，**拒绝保存**，并向前端返回拒绝原因：
  - 辱骂 / 人身攻击 / 恶意言论
  - 垃圾广告 / 推广引流
  - 泄露个人隐私信息（手机号、住址、身份证号、微信号等）
- 被拦截的留言不写入数据库，不生成 AI 回复。

### 3.5 AI 自动回复
- 对通过风控的留言，AI 生成一条不超过 **30 个汉字**的友好简短回复，附加在留言下方。
- 被拦截的留言不生成回复。

## 4. AI 接口约定

### 4.1 模型
- 模型：`gemini-3.5-flash-lite`（Gemini 3.5 Flash Lite，低成本、适合高频分类审核）。
- 可选替代：DeepSeek、Qwen、Claude、ChatGPT 等支持 API 的大模型。

### 4.2 输入
- 访客昵称 + 留言文本。

### 4.3 输出（必须为严格 JSON，不返回多余文字或 Markdown）

```json
{
  "allowed": true,
  "reject_reason": "",
  "sentiment": "positive",
  "ai_reply": "谢谢你的留言，欢迎常来分享！"
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `allowed` | boolean | 是否允许保存。含辱骂/广告/隐私信息时为 `false` |
| `reject_reason` | string | 拒绝原因；`allowed` 为 `true` 时为空字符串 `""` |
| `sentiment` | string | `positive` / `neutral` / `negative` |
| `ai_reply` | string | 不超过 30 个汉字的友好回复；被拦截时为空字符串 `""` |

### 4.4 系统指令（System Instruction）
见 `ai-studio-samples/system-instruction.txt`，开发时原样作为系统指令传入。

## 5. 数据库设计（Supabase）

数据库服务使用 **Supabase**。留言表名：`messages`。一条留言对应一行记录（record）。

| 列名 | 类型 | 约束 / 默认值 | 说明 |
| --- | --- | --- | --- |
| `id` | `bigint` / `uuid` | 主键，自增或默认 `gen_random_uuid()` | 帖子 ID |
| `author` | `text` | 非空 | 作者昵称 |
| `content` | `text` | 非空 | 留言内容 |
| `sentiment` | `text` | 可空 | 情感分析结果：`positive` / `neutral` / `negative` |
| `ai_reply` | `text` | 可空 | AI 自动生成的一行回复 |
| `created_at` | `timestamptz` | 默认 `now()` | 留言创建时间 |

### 5.1 建表 SQL（可直接在 Supabase SQL Editor 执行）

```sql
create table messages (
  id bigint generated always as identity primary key,
  author text not null,
  content text not null,
  sentiment text,
  ai_reply text,
  created_at timestamptz not null default now()
);

-- 列表按最新时间倒序查询时可配合索引
create index messages_created_at_idx on messages (created_at desc);

-- 匿名访问最小权限：允许插入与读取（练习阶段可放开，正式环境需配合 RLS 策略）
alter table messages enable row level security;

create policy "允许公开读取留言"
  on messages for select
  to anon
  using (true);

create policy "允许公开提交留言"
  on messages for insert
  to anon
  with check (true);
```

## 6. 技术栈
- 前端 / 全栈：由 Anti-Gravity 根据本 PRD 生成（Web 应用）。
- 数据库：Supabase（PostgreSQL）。
- AI 服务：Gemini API（`gemini-3.5-flash-lite`）。
- 敏感配置（API 密钥、Supabase URL / 密钥）统一存放于 `.env.local`，并在 `.gitignore` 中排除，禁止硬编码进源码、禁止提交 GitHub。

## 7. 验收标准
1. 访客输入昵称 + 留言可提交；空内容被前端拦截。
2. 正常留言写入 `messages`，列表按时间倒序展示。
3. 每条正常留言带有正确的情感标签（积极/中立/消极）和一条不超过 30 字的 AI 回复。
4. 含辱骂、广告、隐私信息的留言被拒绝保存，页面展示对应拒绝原因，数据库中无记录。
5. AI 返回可被程序稳定解析为 JSON，字段完整。
6. 密钥等敏感信息不出现在前端代码与 Git 仓库中。
