-- TIK SCAN PRO — Base de conhecimento persistente da Central Inteligente
-- Execute no Supabase SQL Editor.

create table if not exists public.support_knowledge_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.support_knowledge_entries (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 120),
  category text not null default 'Geral',
  keywords text[] not null default '{}',
  answer text not null check (char_length(answer) between 3 and 5000),
  is_published boolean not null default false,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists support_knowledge_entries_published_idx
  on public.support_knowledge_entries (is_published, created_at desc);

create or replace function public.is_support_knowledge_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.support_knowledge_admins a
    where a.user_id = auth.uid()
  );
$$;

revoke all on function public.is_support_knowledge_admin() from public;
grant execute on function public.is_support_knowledge_admin() to anon, authenticated;

grant select on public.support_knowledge_entries to anon, authenticated;
grant insert, update, delete on public.support_knowledge_entries to authenticated;

alter table public.support_knowledge_admins enable row level security;
alter table public.support_knowledge_entries enable row level security;

-- A tabela de administradores não recebe políticas para usuários finais.
-- O cadastro inicial do administrador é feito pelo proprietário no SQL Editor.

drop policy if exists "published knowledge is readable" on public.support_knowledge_entries;
create policy "published knowledge is readable"
  on public.support_knowledge_entries
  for select
  to anon, authenticated
  using (is_published = true or public.is_support_knowledge_admin());

drop policy if exists "admins can insert knowledge" on public.support_knowledge_entries;
create policy "admins can insert knowledge"
  on public.support_knowledge_entries
  for insert
  to authenticated
  with check (public.is_support_knowledge_admin() and created_by = auth.uid());

drop policy if exists "admins can update knowledge" on public.support_knowledge_entries;
create policy "admins can update knowledge"
  on public.support_knowledge_entries
  for update
  to authenticated
  using (public.is_support_knowledge_admin())
  with check (public.is_support_knowledge_admin());

drop policy if exists "admins can delete knowledge" on public.support_knowledge_entries;
create policy "admins can delete knowledge"
  on public.support_knowledge_entries
  for delete
  to authenticated
  using (public.is_support_knowledge_admin());

-- Depois de aplicar o SQL, autorize o usuário administrador:
-- 1) Abra a Central no painel admin; ela mostrará o UID da sessão Supabase.
-- 2) Substitua o texto abaixo pelo UID real e execute esta instrução separadamente:
-- insert into public.support_knowledge_admins (user_id)
-- values ('COLE_AQUI_O_UID_REAL_DO_ADMIN'::uuid)
-- on conflict (user_id) do nothing;
