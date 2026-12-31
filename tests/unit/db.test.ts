import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { it, expect } from "vitest";
import { workspacePatch } from "../../src/lib/patch";
import { init, create, ingest } from "../../src/lib/engine";
it("migrates legacy data without loss, enforces revision checks and RLS in embedded Postgres", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(
      "create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create publication supabase_realtime;create schema storage;create table storage.buckets(id text,name text,public boolean);",
    );
    await pg.exec(
      readFileSync("supabase/migrations/001_workspace.sql", "utf8"),
    );
    await pg.exec(
      "create table storage.objects(bucket_id text,name text);create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;",
    );
    await pg.exec(
      readFileSync("supabase/migrations/002_search_and_files.sql", "utf8"),
    );
    const id = crypto.randomUUID(),
      w = init();
    create(w, "Private", "Client", "Need login");
    await pg.query("insert into auth.users values($1)", [id]);
    await pg.query("insert into workspaces(id,data,rev) values($1,$2,1)", [
      id,
      JSON.stringify(w),
    ]);
    await pg.exec(readFileSync("supabase/migrations/003_records.sql", "utf8"));
    await pg.exec(
      readFileSync("supabase/migrations/004_reminders.sql", "utf8"),
    );
    const read = async () =>
      (await pg.query("select br_read($1)-'_stored' as w", [id])).rows[0];
    expect(await read()).toEqual(
      JSON.parse(JSON.stringify({ w: { ...w, rev: 1 } })),
    );
    const save = async () =>
      (
        await pg.query("select br_save($1,1,$2) as saved", [
          id,
          JSON.stringify({ ...w, rev: 2 }),
        ])
      ).rows[0];
    expect(await save()).toEqual({ saved: true });
    expect(await save()).toEqual({ saved: false });
    expect(await read()).toEqual(
      JSON.parse(JSON.stringify({ w: { ...w, rev: 2 } })),
    );
    const next = structuredClone(w);
    next.rev = 3;
    ingest(
      next,
      next.projects[0],
      "Add gallery",
      "Gmail",
      false,
      "message-key",
    );
    const patch = workspacePatch(next, w);
    expect(patch.projects[0]?.messages?.[0]).toBeNull();
    await pg.query("select br_save($1,2,$2)", [id, JSON.stringify(patch)]);
    expect(await read()).toEqual(JSON.parse(JSON.stringify({ w: next })));
    const third = structuredClone(next);
    third.rev = 4;
    third.projects[0].unread = false;
    const delta = workspacePatch(third, next);
    expect(delta.projects[0]?.history).toBeUndefined();
    await pg.query("select br_save($1,3,$2)", [id, JSON.stringify(delta)]);
    expect(await read()).toEqual(JSON.parse(JSON.stringify({ w: third })));
    const follow = structuredClone(third);
    follow.profile.auto = "yes";
    follow.projects[0].mode = "Assisted follow-up";
    follow.projects[0].followup = { due: 1, attempts: 0, message: "Question?" };
    await pg.query("select br_save($1,4,$2)", [id, JSON.stringify(follow)]);
    await pg.exec("set role service_role");
    const notify = async () =>
      (await pg.query("select br_notify_due() as sent")).rows[0];
    expect(await notify()).toEqual({ sent: 1 });
    expect(await notify()).toEqual({ sent: 0 });
    const updated = (await read()) as { w: typeof follow };
    expect(updated.w.events[0].label).toContain("Clarification reminder");
    expect(updated.w.projects[0].messages).toEqual(follow.projects[0].messages);
    expect(updated.w.rev).toBe(6);
    follow.projects[0].mode = "Manual";
    await pg.query("select br_save($1,6,$2)", [id, JSON.stringify(follow)]);
    expect(await notify()).toEqual({ sent: 0 });
    await pg.exec("reset role");
    const second = crypto.randomUUID(),
      other = init();
    create(other, "Second", "Other", "Private ordering");
    await pg.query("insert into auth.users values ($1)", [second]);
    await pg.query("select br_save($1,0,$2)", [
      second,
      JSON.stringify({ ...other, rev: 1 }),
    ]);
    await pg.exec(
      "grant usage on schema auth to authenticated; grant select on project_records,workspaces,integrations,workspace_members,whatsapp_routes,processing_jobs to authenticated",
    );
    await pg.exec(
      "grant select on projects to authenticated;set role authenticated",
    );
    expect((await pg.query("select * from projects")).rows).toHaveLength(0);
    await expect(read()).rejects.toThrow();
    await expect(notify()).rejects.toThrow();
    for (const [owner, own, foreignProject, ownTerm, foreignTerm] of [
      [id, w.projects[0].id, other.projects[0].id, "login", "ordering"],
      [second, other.projects[0].id, w.projects[0].id, "ordering", "login"],
    ]) {
      await pg.query("select set_config('request.jwt.claim.sub',$1,false)", [
        owner,
      ]);
      expect((await pg.query("select id from workspaces")).rows).toEqual([
        { id: owner },
      ]);
      expect(
        (
          await pg.query(
            "select distinct workspace_id,kind from project_records",
          )
        ).rows,
      ).toEqual([{ workspace_id: owner, kind: "messages" }]);
      expect(
        (await pg.query("select * from search_project($1,$2)", [own, ownTerm]))
          .rows,
      ).toHaveLength(1);
      expect(
        (
          await pg.query("select * from search_project($1,$2)", [
            foreignProject,
            foreignTerm,
          ])
        ).rows,
      ).toEqual([]);
      await expect(
        pg.query("select br_save($1,0,$2)", [owner, JSON.stringify(init())]),
      ).rejects.toThrow();
    }
  } finally {
    await pg.close();
  }
}, 30000);
