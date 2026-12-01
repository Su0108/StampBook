-- App push notifications (already applied to the StampBook Supabase project).
-- Kept here for reference / for setting up a fresh project.

create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token text not null unique,
  platform text not null default 'android',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_id_idx on public.push_tokens(user_id);
alter table public.push_tokens enable row level security;
create policy push_tokens_select_own on public.push_tokens
  for select to authenticated using ((select auth.uid()) = user_id);
create policy push_tokens_delete_own on public.push_tokens
  for delete to authenticated using ((select auth.uid()) = user_id);
create policy push_tokens_admin_select on public.push_tokens
  for select to authenticated using (public.is_admin((select auth.uid())));

create or replace function public.register_push_token(p_token text, p_platform text default 'android')
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if coalesce(trim(p_token),'') = '' then raise exception 'token required'; end if;
  insert into public.push_tokens(user_id, token, platform)
  values (auth.uid(), p_token, coalesce(nullif(p_platform,''),'android'))
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end; $$;

create or replace function public.unregister_push_token(p_token text)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
end; $$;

revoke all on function public.register_push_token(text, text) from public, anon;
revoke all on function public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;
grant execute on function public.unregister_push_token(text) to authenticated;

create table if not exists public.push_broadcasts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text not null,
  target_user_id uuid references auth.users(id) on delete set null,
  screen text,
  device_count int not null default 0,
  success_count int not null default 0,
  failure_count int not null default 0,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.push_broadcasts enable row level security;
create policy push_broadcasts_admin_select on public.push_broadcasts
  for select to authenticated using (public.is_admin((select auth.uid())));
