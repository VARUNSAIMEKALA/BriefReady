-- Migration 003: Hardened RLS policies (explicit TO authenticated), job queue leasing columns, and indexes.
begin;

alter table public.processing_jobs
  add column if not exists started_at timestamptz,
  add column if not exists last_error text,
  add column if not exists available_at timestamptz not null default now();

drop policy if exists owner_read on public.workspaces;
create policy owner_read on public.workspaces
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists self_membership_read on public.workspace_members;
create policy self_membership_read on public.workspace_members
  for select
  to authenticated
  using ((select auth.uid()) = user_id or (select auth.uid()) = workspace_id);

drop policy if exists "Workspace owner reads assets" on storage.objects;
create policy "Workspace owner reads assets" on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'briefready'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create index if not exists processing_jobs_workspace_created_idx
  on public.processing_jobs(workspace_id, created_at desc);

create index if not exists integrations_workspace_idx
  on public.integrations(workspace_id);

commit;
