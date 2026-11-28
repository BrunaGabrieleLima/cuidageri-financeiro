-- Execute no SQL Editor do mesmo projeto Supabase. Nao altera care_*.
begin;
create table if not exists public.fin_user_roles(user_id uuid primary key references auth.users(id) on delete cascade, role text not null check(role in ('admin','curadora','pagador')));
create or replace function public.fin_can_read() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.fin_user_roles where user_id=auth.uid()) $$;
create or replace function public.fin_can_write() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.fin_user_roles where user_id=auth.uid() and role='admin') $$;
revoke all on function public.fin_can_read(),public.fin_can_write() from public;
grant execute on function public.fin_can_read(),public.fin_can_write() to authenticated;
create table if not exists public.fin_expenses(id text primary key, month text not null, description text not null, amount numeric(14,2), source text not null, status text not null default 'A conferir', category text not null default 'A classificar', person text not null default 'Compartilhada');
create table if not exists public.fin_documents(id text primary key, name text not null, path text not null unique, size bigint not null, created_at timestamptz default now());
create table if not exists public.fin_whatsapp_messages(id text primary key, date timestamp not null, author text not null, body text not null, hidden boolean not null default false, attachment text);
create table if not exists public.fin_links(expense_id text references public.fin_expenses(id), document_id text references public.fin_documents(id), primary key(expense_id,document_id));
create table if not exists public.fin_document_names(document_id text references public.fin_documents(id), name text not null, primary key(document_id,name));
do $$ declare t text; begin foreach t in array array['fin_user_roles','fin_expenses','fin_documents','fin_whatsapp_messages','fin_links','fin_document_names'] loop execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from anon, authenticated',t); if t='fin_user_roles' then execute format('grant select on public.%I to authenticated',t); execute format('drop policy if exists fin_self on public.%I',t); execute format('create policy fin_self on public.%I for select to authenticated using (user_id=auth.uid())',t); else execute format('grant select,insert,update on public.%I to authenticated',t); execute format('drop policy if exists fin_read on public.%I',t); execute format('create policy fin_read on public.%I for select to authenticated using (public.fin_can_read())',t); execute format('drop policy if exists fin_write on public.%I',t); execute format('create policy fin_write on public.%I for all to authenticated using (public.fin_can_write()) with check (public.fin_can_write())',t); end if; end loop; end $$;
insert into storage.buckets(id,name,public) values('fin-private','fin-private',false) on conflict(id) do nothing;
drop policy if exists fin_private_read on storage.objects;
create policy fin_private_read on storage.objects for select to authenticated using(bucket_id='fin-private' and public.fin_can_read());
drop policy if exists fin_private_insert on storage.objects;
create policy fin_private_insert on storage.objects for insert to authenticated with check(bucket_id='fin-private' and public.fin_can_write());
commit;
-- Depois de conferir o UUID em Authentication > Users, execute separadamente:
-- insert into public.fin_user_roles(user_id,role) values ('UUID-DO-ADMIN','admin');
