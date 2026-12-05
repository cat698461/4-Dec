# Supabase 手动接入步骤（浏览器自动化在该站点被隔离，需手动完成）

项目已自动创建：`ai-guestbook`
- Project URL：`https://ghanhxdmzhakuqgxnygj.supabase.co`
- Project ref：`ghanhxdmzhakuqgxnygj`
- 数据库密码已存入上级 `.env.local`（`SUPABASE_DB_PASSWORD`）。

## 1. 创建 messages 留言表（已完成）
1. 打开控制台：https://supabase.com/dashboard/project/ghanhxdmzhakuqgxnygj
2. 左侧菜单进入 **SQL Editor** → **New query**。
3. 把同目录 `messages.sql` 的全部内容粘贴进去。
4. 点 **Run**（或 `Ctrl + Enter`）执行，底部 Results 显示 `Success. No rows returned` 即建表完成。
5. 可在 **Table Editor** 中核对 `messages` 表，应有 6 列：
   `id`、`author`、`content`、`sentiment`、`ai_reply`、`created_at`。

> 注意：除 RLS 策略外，还需给 `anon` 角色基础表授权，否则 REST 会报
> `42501 permission denied for table messages`。`messages.sql` 末尾已包含：
> `grant select, insert on public.messages to anon;`

## 2. 复制 anon（public）密钥
1. 进入 **Project Settings**（齿轮）→ **API Keys**（或 Data API / 认证设置）。
2. 找到 `anon` / `public` 角色的密钥（一长串 JWT），复制。
3. 粘贴到上级 `.env.local`：
   ```
   SUPABASE_ANON_KEY=这里粘贴复制到的 anon 公钥
   ```
> 注意：anon 公钥本就是给前端用的、可公开；但 `SUPABASE_DB_PASSWORD` 和 Service Role 密钥绝不能外泄、不能提交仓库。

## 3. 核对环境变量
`.env.local` 最终应包含：
```
GEMINI_API_KEY=...
SUPABASE_URL=https://ghanhxdmzhakuqgxnygj.supabase.co
SUPABASE_ANON_KEY=<粘贴 anon 公钥>
SUPABASE_DB_PASSWORD=<your-db-password>
```

## 备注
- 练习阶段 SQL 里已放开匿名读写（RLS policy 对 anon 允许 select / insert）；正式上线前应收紧策略。
- 若执行 SQL 时报策略已存在之类的错误，可忽略重复创建部分，或先 `drop policy` 再执行。
