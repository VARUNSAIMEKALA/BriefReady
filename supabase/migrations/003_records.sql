-- Apply after 002 while writes are paused. Keep the original payload as a private rollback snapshot.
begin;
alter table public.workspaces add column migrated boolean not null default false;
create table public.br_legacy (workspace_id uuid primary key references public.workspaces on delete cascade, snapshot jsonb not null);
insert into public.br_legacy select id,data from public.workspaces;
alter table public.br_legacy enable row level security;
create table public.clients(workspace_id uuid references public.workspaces on delete cascade,id uuid not null,body jsonb not null,position integer, primary key(workspace_id,id));
create table public.projects(workspace_id uuid references public.workspaces on delete cascade,id uuid not null,client_id uuid,body jsonb not null,position integer,primary key(workspace_id,id),foreign key(workspace_id,client_id) references public.clients);
create table public.project_records(
 workspace_id uuid not null, project_id uuid not null,kind text not null check(kind in ('messages','req','history','links','tasks','scenarios','documents','asked')),
 ordinal int not null check(ordinal>0),body jsonb not null,primary key(workspace_id,project_id,kind,ordinal),
 foreign key(workspace_id,project_id) references public.projects on delete cascade);
create unique index br_external on public.project_records(workspace_id,(body->>'external')) where kind='messages' and body->>'external' is not null;
create index br_fts on public.project_records using gin(to_tsvector('simple',body->>'text')) where kind='messages';
create table public.activity(workspace_id uuid references public.workspaces on delete cascade,ordinal int not null,body jsonb not null, primary key(workspace_id,ordinal));
alter table public.processing_jobs add column started_at timestamptz,add column last_error text, add column available_at timestamptz default now();
create table public.whatsapp_routes(phone_id text,sender text,workspace_id uuid not null,project_id uuid not null,primary key(phone_id,sender),foreign key(workspace_id,project_id) references public.projects on delete cascade);
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.activity enable row level security;
alter table public.project_records enable row level security;
alter table public.whatsapp_routes enable row level security;
-- Records have no public policies. All access goes through verified server identities.
create function public.br_save(owner_id uuid,expected bigint,payload jsonb) returns boolean language plpgsql security invoker set search_path=public as $$
declare proj record; header jsonb:=payload-'clients'-'projects'-'events';
begin
 if expected=0 then
 insert into workspaces(id,data,rev,migrated) values(owner_id,header,1,true) on conflict do nothing;
 else
 update workspaces set data=header,rev=expected+1,migrated=true,updated_at=now() where id=owner_id and rev=expected;
 end if;
 if not found then return false; end if;
 insert into clients select owner_id,(v->>'id')::uuid,v,i from jsonb_array_elements(payload->'clients') with ordinality a(v,i) where v <> 'null'::jsonb
 on conflict(workspace_id,id) do update set body=excluded.body,position=excluded.position where (clients.body,clients.position) is distinct from (excluded.body,excluded.position);
 for proj in select (v->>'id')::uuid id,v,i from jsonb_array_elements(payload->'projects') with ordinality a(v,i) where v <> 'null'::jsonb loop
 insert into projects values(owner_id,proj.id,(proj.v->>'clientId')::uuid,proj.v-array['messages','req','history','links','tasks','scenarios','documents','asked'],proj.i)
 on conflict(workspace_id,id) do update set client_id=excluded.client_id,body=excluded.body,position=excluded.position where (projects.body,projects.position) is distinct from (excluded.body,excluded.position);
 delete from project_records where workspace_id=owner_id and project_id=proj.id and proj.v ? kind and ordinal>coalesce(jsonb_array_length(proj.v->kind),0);
 insert into project_records
 select owner_id,proj.id,k,i,v from unnest(array['messages','req','history','links','tasks','scenarios','documents','asked']) k cross join lateral jsonb_array_elements(proj.v->k) with ordinality a(v,i) where v <> 'null'::jsonb
 on conflict(workspace_id,project_id,kind,ordinal) do update set body=excluded.body where project_records.body is distinct from excluded.body;
 end loop;
 insert into activity select owner_id,jsonb_array_length(payload->'events')-i+1,v from jsonb_array_elements(payload->'events') with ordinality a(v,i) where v <> 'null'::jsonb
 on conflict(workspace_id,ordinal) do update set body=excluded.body where activity.body is distinct from excluded.body;
 return true;
end $$;
create function public.br_read(owner_id uuid) returns jsonb language sql stable security invoker set search_path=public as $$
 select case when not migrated then data||jsonb_build_object('rev',rev) else data||jsonb_build_object(
 '_stored',true,'rev',rev,'clients',coalesce((select jsonb_agg(body order by position) from clients where workspace_id=owner_id),'[]'),
 'events',coalesce((select jsonb_agg(body order by ordinal desc) from activity where workspace_id=owner_id),'[]'),
 'projects',coalesce((select jsonb_agg(p.body||'{"req":[],"messages":[],"links":[],"history":[],"tasks":[],"scenarios":[],"documents":[],"asked":[]}'::jsonb||coalesce((select jsonb_object_agg(kind,items) from (select kind,jsonb_agg(body order by ordinal) items from project_records where workspace_id=owner_id and project_id=p.id group by kind) grouped),'{}') order by p.position) from projects p where p.workspace_id=owner_id),'[]')) end from workspaces where id=owner_id
$$;
revoke all on function public.br_save(uuid,bigint,jsonb),public.br_read(uuid) from public,anon,authenticated;
grant execute on function public.br_save(uuid,bigint,jsonb),public.br_read(uuid) to service_role;
grant all on public.clients,public.projects,public.project_records,public.activity,public.whatsapp_routes to service_role;
create or replace function public.search_project(project_id uuid,query_text text) returns table(message_id uuid,body text) language sql stable security invoker set search_path=public as $$
select (r.body->>'id')::uuid,r.body->>'text' from project_records r where r.workspace_id=auth.uid() and r.project_id=$1 and r.kind='messages' and to_tsvector('simple',r.body->>'text') @@ plainto_tsquery('simple',$2) limit 50
$$;
create policy owner_messages on public.project_records for select using (workspace_id=auth.uid() and kind='messages');
commit;
