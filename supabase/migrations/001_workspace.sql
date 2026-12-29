create table public.workspaces(
 id uuid primary key references auth.users on delete cascade,
 rev bigint not null default 0, data jsonb not null check(jsonb_typeof(data)='object'),
 created_at timestamptz default now(),updated_at timestamptz default now()
);
alter table public.workspaces enable row level security;
create policy owner_read on public.workspaces for select to authenticated using (auth.uid()=id);
alter publication supabase_realtime add table public.workspaces;
create table workspace_members(workspace_id uuid references workspaces on delete cascade,user_id uuid references auth.users on delete cascade, role text not null check(role in ('owner','admin','member','viewer')),primary key(workspace_id,user_id));
alter table workspace_members enable row level security;
create table integrations(workspace_id uuid references workspaces on delete cascade,provider text not null, secret text not null,primary key(workspace_id,provider));
alter table integrations enable row level security;
create table processing_jobs(id uuid default gen_random_uuid() primary key, workspace_id uuid references workspaces on delete cascade, provider text not null, external_id text not null, payload jsonb not null, attempts int default 0, status text default 'queued',created_at timestamptz default now(),unique(workspace_id,provider,external_id));
alter table processing_jobs enable row level security;
create index queued on processing_jobs(status,created_at);
create index project_search on workspaces using gin(to_tsvector('simple',data->'projects'));
insert into storage.buckets(id,name,public) values ('briefready','briefready',false);
