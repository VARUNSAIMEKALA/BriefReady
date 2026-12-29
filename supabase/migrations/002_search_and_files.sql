-- Only owners can read their private objects. Writes go through verified review links.
create policy "Workspace owner reads assets" on storage.objects for select to authenticated
 using (bucket_id='briefready' and (storage.foldername(name))[1]=auth.uid()::text);
create or replace function public.search_project(project_id uuid, query_text text)
returns table(message_id uuid, body text)
language sql stable security invoker set search_path='' as $$
 select (m->>'id')::uuid, m->>'text'
 from public.workspaces w, jsonb_array_elements(w.data->'projects') p,
      jsonb_array_elements(p->'messages') m
 where w.id=auth.uid() and (p->>'id')::uuid=project_id
 and to_tsvector('simple',m->>'text') @@ plainto_tsquery('simple',query_text)
 limit 50
$$;
revoke all on function public.search_project(uuid,text) from public,anon;
grant execute on function public.search_project(uuid,text) to authenticated;
