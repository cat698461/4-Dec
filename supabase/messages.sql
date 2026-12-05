-- AI 留言簿：messages 留言表
-- 在 Supabase SQL Editor 中执行即可

create table if not exists messages (
  id bigint generated always as identity primary key,
  author text not null,
  content text not null,
  sentiment text,
  ai_reply text,
  created_at timestamptz not null default now()
);

create index if not exists messages_created_at_idx on messages (created_at desc);

-- 练习阶段放开匿名读写；正式环境请收紧 RLS 策略
alter table messages enable row level security;

drop policy if exists "public read messages" on messages;
create policy "public read messages"
  on messages for select
  to anon
  using (true);

drop policy if exists "public insert messages" on messages;
create policy "public insert messages"
  on messages for insert
  to anon
  with check (true);

-- 基础表授权：RLS 策略之外，anon 角色还需要显式的 select/insert 权限
grant select, insert on public.messages to anon;
