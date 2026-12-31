-- Process internal notifications only. Serialize with br_save on the workspace row.
begin;
create index br_reminder_candidates on public.projects(workspace_id)
 where body ? 'followup' and body->'followup'->>'attempts'='0';

create function public.br_notify_due() returns integer
 language plpgsql security invoker set search_path=pg_catalog,public as $$
declare
  item record;
  count_ready integer:=0;
  now_ms bigint:=(extract(epoch from statement_timestamp())*1000)::bigint;
begin
  for item in
    select w.id as owner_id, p.id as pid
    from public.projects p
    join public.workspaces w on w.id=p.workspace_id
    join public.clients c on c.workspace_id=w.id and c.id=p.client_id
    where w.data->'profile'->>'auto'='yes'
      and c.body->>'archived'='false' and p.body->>'archived'='false'
      and p.body->>'mode'='Assisted follow-up'
      and p.body ? 'followup' and p.body->'followup'->>'attempts'='0'
      and (p.body->'followup'->>'due')::bigint<=now_ms
    order by (p.body->'followup'->>'due')::bigint, w.id,p.id
    limit 50 for update of w skip locked
  loop
    update public.projects set body=jsonb_set(body,'{followup,attempts}','1')
      where workspace_id=item.owner_id and id=item.pid and body->'followup'->>'attempts'='0'
      and body->>'mode'='Assisted follow-up' and body->>'archived'='false'
      and (body->'followup'->>'due')::bigint<=now_ms;
    if found then
      insert into public.activity(workspace_id,ordinal,body)
        select item.owner_id,coalesce(max(ordinal),0)+1,
          jsonb_build_object('pid',item.pid,'at',now_ms,'read',false,'label','Clarification reminder · review the draft')
        from public.activity where workspace_id=item.owner_id;
      update public.workspaces set rev=rev+1, updated_at=now() where id=item.owner_id;
      count_ready:=count_ready+1;
    end if;
  end loop;
  return count_ready;
end $$;
revoke all on function public.br_notify_due() from public, anon, authenticated;
grant execute on function public.br_notify_due() to service_role;
grant select, insert, update, delete on public.workspaces, public.processing_jobs, public.workspace_members, public.integrations to service_role;
grant select on public.project_records to authenticated;
commit;
