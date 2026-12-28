// A real Postgres (PGlite) in the browser with just enough of Supabase's surroundings to run the
// SQL files as they are: first Design Challenge Studio's, from its website, then this app's.
import { PGlite } from 'https://cdn.jsdelivr.net/npm/@electric-sql/pglite@0.6.3/dist/index.js';
const FIRST = 'https://kelle1ds.github.io/design-thinking/supabase/';

export async function makeDb() {
  const pg = new PGlite();
  await pg.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth; grant usage on schema auth to anon, authenticated;
    create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb default '{}', email_confirmed_at timestamptz default now(), created_at timestamptz default now());
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    -- Mimic Supabase's older, permissive defaults so the test proves our own revokes work.
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
    grant usage on schema public to anon, authenticated;
    create publication supabase_realtime;
    create schema storage; grant usage on schema storage to anon, authenticated;
    create table storage.buckets (id text primary key, name text unique, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text, owner uuid default auth.uid(), created_at timestamptz default now(), unique (bucket_id, name));
    alter table storage.objects enable row level security; alter table storage.buckets enable row level security;
    grant all on storage.objects, storage.buckets to anon, authenticated;`);
  const run = async url => { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('Could not load ' + url); await pg.exec(await r.text()); };
  for (const f of ['schema', '002_instructor', '003_roles', '004_personal', '005_images']) await run(FIRST + f + '.sql');
  // Everything the other app relies on, so a test can prove that this app's file leaves it alone.
  const shape = async () => JSON.stringify([
    (await pg.query(`select table_name, column_name, data_type, column_default from information_schema.columns where table_schema = 'public' and table_name not like 'studio%' order by 1, 2`)).rows,
    (await pg.query(`select schemaname, tablename, policyname, cmd, qual, with_check from pg_policies where tablename not like 'studio%' and policyname not like 'studio%' order by 1, 2, 3`)).rows,
    (await pg.query(`select n.nspname, p.proname, pg_get_functiondef(p.oid) d, p.proacl::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'private') and p.proname not like 'studio%' order by 1, 2`)).rows,
    (await pg.query(`select c.relname, t.tgname, c.relacl::text from pg_class c left join pg_trigger t on t.tgrelid = c.oid and not t.tgisinternal join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'auth') and c.relkind = 'r' and c.relname not like 'studio%' order by 1, 2`)).rows,
    (await pg.query(`select * from storage.buckets where id <> 'studio'`)).rows]);
  const before = await shape();
  await run('../supabase/001_studio.sql');
  const untouched = before === await shape();
  // Run one statement as a signed-in user (or as anon when uid is null).
  const as = (uid, sql, params = []) => pg.transaction(async tx => {
    await tx.query(`select set_config('request.uid', $1, true)`, [uid || '']);
    await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
    return tx.query(sql, params);
  });
  const user = async (email, name) => (await pg.query(
    `insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [email, { name }])).rows[0].id;
  return { pg, as, user, untouched };
}
