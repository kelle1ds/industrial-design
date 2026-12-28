-- Industrial Design Studio: online projects, votes, comments and pictures.
-- Run this once in the SAME Supabase project as Design Challenge Studio, after its files
-- schema.sql to 005_images.sql: SQL Editor > New query > paste > Run.
--
-- It only adds new tables, which all start with "studio_", and one private picture store.
-- Nothing that Design Challenge Studio uses is changed. The two apps share accounts, teams,
-- classes and instructor approval. Their projects are kept apart.

begin;

create table public.studio_projects (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  chosen text not null default '' check (char_length(chosen) <= 80),
  why text not null default '' check (char_length(why) <= 5000),
  sample boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null
);
create index on public.studio_projects (team_id);

-- One row per card. The last five kinds hold single values: one answer in the brief,
-- one score, one tick. That way two people filling in different boxes never collide.
create table public.studio_entries (
  project_id uuid not null references public.studio_projects (id) on delete cascade,
  kind text not null check (kind in ('plan', 'people', 'market', 'body', 'insights', 'crit', 'look', 'ideas', 'morph',
    'models', 'tests', 'crits', 'loops', 'cmf', 'parts', 'boards', 'brief', 'axes', 'scores', 'combo', 'ticks')),
  id text not null check (char_length(id) between 1 and 170),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 40000),
  deleted boolean not null default false,
  rev bigint not null default 1,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  updated_by uuid default auth.uid() references public.profiles (id) on delete set null,
  primary key (project_id, kind, id)
);

create table public.studio_votes (
  project_id uuid not null references public.studio_projects (id) on delete cascade,
  entry_id text not null check (char_length(entry_id) between 1 and 80),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  active boolean not null default true,
  primary key (project_id, entry_id, user_id)
);

create table public.studio_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.studio_projects (id) on delete cascade,
  kind text not null check (kind in ('project', 'phase', 'plan', 'people', 'market', 'body', 'insights', 'crit', 'look',
    'ideas', 'morph', 'models', 'tests', 'crits', 'loops', 'cmf', 'parts', 'boards')),
  target text not null default '' check (char_length(target) <= 170),
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  from_instructor boolean not null default false,
  done boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);
create index on public.studio_comments (project_id);

-- ---------- Who may see what ----------
-- Members can read and change. The instructor of the team's class can read and comment.

create function private.studio_open(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.studio_projects j where j.id = p and private.is_member(j.team_id));
$$;

create function private.studio_view(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.studio_projects j where j.id = p
    and (private.is_member(j.team_id) or private.teaches(j.team_id)));
$$;

alter table public.studio_projects enable row level security;
alter table public.studio_entries enable row level security;
alter table public.studio_votes enable row level security;
alter table public.studio_comments enable row level security;

create policy "read projects" on public.studio_projects for select to authenticated
  using (private.is_member(team_id) or private.teaches(team_id));
create policy "members add projects" on public.studio_projects for insert to authenticated
  with check (private.is_member(team_id));
create policy "members change projects" on public.studio_projects for update to authenticated
  using (private.is_member(team_id)) with check (private.is_member(team_id));

create policy "read entries" on public.studio_entries for select to authenticated
  using (private.studio_view(project_id));
create policy "members add entries" on public.studio_entries for insert to authenticated
  with check (private.studio_open(project_id));
create policy "members change entries" on public.studio_entries for update to authenticated
  using (private.studio_open(project_id)) with check (private.studio_open(project_id));

create policy "read votes" on public.studio_votes for select to authenticated
  using (private.studio_view(project_id));
create policy "vote as yourself" on public.studio_votes for insert to authenticated
  with check (user_id = (select auth.uid()) and private.studio_open(project_id));
create policy "change your own vote" on public.studio_votes for update to authenticated
  using (user_id = (select auth.uid()) and private.studio_open(project_id))
  with check (user_id = (select auth.uid()) and private.studio_open(project_id));

create policy "read comments" on public.studio_comments for select to authenticated
  using (private.studio_view(project_id));
create policy "write comments" on public.studio_comments for insert to authenticated
  with check (private.studio_view(project_id) and author_id = (select auth.uid()));
create policy "mark comments" on public.studio_comments for update to authenticated
  using (private.studio_view(project_id)) with check (private.studio_view(project_id));

-- Nobody can set an author, a version or "from the instructor" by hand, and nothing can be
-- hard-deleted from the app: deleting only marks a row.
revoke all on public.studio_projects, public.studio_entries, public.studio_votes, public.studio_comments
  from public, anon, authenticated;
grant select on public.studio_projects, public.studio_entries, public.studio_votes, public.studio_comments to authenticated;
grant insert (id, team_id, name, chosen, why, sample) on public.studio_projects to authenticated;
grant update (name, chosen, why, deleted) on public.studio_projects to authenticated;
grant insert (project_id, kind, id, data, deleted) on public.studio_entries to authenticated;
grant update (project_id, kind, id, data, deleted) on public.studio_entries to authenticated;
grant insert (project_id, entry_id, user_id, active) on public.studio_votes to authenticated;
grant update (project_id, entry_id, user_id, active) on public.studio_votes to authenticated;
grant insert (id, project_id, kind, target, body) on public.studio_comments to authenticated;
grant update (done, deleted) on public.studio_comments to authenticated;

-- ---------- Automatic bookkeeping and limits ----------

create function private.studio_entry_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (new.project_id, new.kind, new.id) is distinct from (old.project_id, old.kind, old.id) then
    raise exception 'A card cannot be moved';
  end if;
  if new.data is distinct from old.data or new.deleted is distinct from old.deleted then
    new.rev := old.rev + 1;
    new.updated_by := auth.uid();
    new.updated_at := clock_timestamp();
  end if;
  return new;
end $$;
create trigger studio_entry_changed before update on public.studio_entries
  for each row execute function private.studio_entry_changed();

create function private.studio_vote_changed() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.project_id, new.entry_id, new.user_id) is distinct from (old.project_id, old.entry_id, old.user_id) then
    raise exception 'A vote cannot be moved';
  end if;
  return new;
end $$;
create trigger studio_vote_changed before update on public.studio_votes
  for each row execute function private.studio_vote_changed();

create function private.studio_comment_added() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  if (select count(*) from public.studio_comments c where c.project_id = new.project_id) >= 2000 then
    raise exception 'This project has reached its limit of 2000 comments';
  end if;
  select team_id into t from public.studio_projects where id = new.project_id;
  new.from_instructor := private.teaches(t) and not private.is_member(t);
  return new;
end $$;
create trigger studio_comment_added before insert on public.studio_comments
  for each row execute function private.studio_comment_added();

create function private.studio_comment_changed() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.deleted is distinct from old.deleted and old.author_id is distinct from auth.uid() then
    raise exception 'Only the author can delete a comment';
  end if;
  return new;
end $$;
create trigger studio_comment_changed before update on public.studio_comments
  for each row execute function private.studio_comment_changed();

create function private.studio_limit_projects() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.studio_projects p where p.team_id = new.team_id) >= 50 then
    raise exception 'This team has reached its limit of 50 projects';
  end if;
  return new;
end $$;
create trigger studio_limit_projects before insert on public.studio_projects
  for each row execute function private.studio_limit_projects();

create function private.studio_limit_entries() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.studio_entries e where e.project_id = new.project_id) >= 3000 then
    raise exception 'This project has reached its limit of 3000 cards';
  end if;
  return new;
end $$;
create trigger studio_limit_entries before insert on public.studio_entries
  for each row execute function private.studio_limit_entries();

-- ---------- Pictures ----------
-- Private store, one folder per project: studio/<project id>/<picture id>.jpg
-- Limits: 100 pictures in a project. This app stops adding when both apps together hold 3000.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('studio', 'studio', false, 307200, array['image/jpeg']);

-- The project a picture belongs to, or null if the path is not exactly in the form above.
create function private.studio_pic(path text) returns uuid
language sql immutable set search_path = '' as $$
  select case when path ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.jpg$'
    then split_part(path, '/', 1)::uuid end;
$$;

create function private.studio_room(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select count(*) from storage.objects o where o.bucket_id = 'studio' and o.name like p::text || '/%') < 100
    and (select count(*) from storage.objects o where o.bucket_id in ('studio', 'sketches')) < 3000;
$$;

create policy "studio: see pictures of projects you can read" on storage.objects for select to authenticated
  using (bucket_id = 'studio' and private.studio_view(private.studio_pic(name)));
create policy "studio: members add pictures" on storage.objects for insert to authenticated
  with check (bucket_id = 'studio' and private.studio_open(private.studio_pic(name))
    and private.studio_room(private.studio_pic(name)));
create policy "studio: members remove pictures" on storage.objects for delete to authenticated
  using (bucket_id = 'studio' and private.studio_open(private.studio_pic(name)));

revoke execute on function private.studio_open(uuid), private.studio_view(uuid), private.studio_pic(text),
  private.studio_room(uuid), private.studio_entry_changed(), private.studio_vote_changed(), private.studio_comment_added(),
  private.studio_comment_changed(), private.studio_limit_projects(), private.studio_limit_entries() from public, anon;
grant execute on function private.studio_open(uuid), private.studio_view(uuid), private.studio_pic(text),
  private.studio_room(uuid) to authenticated;

-- ---------- Live updates ----------

alter publication supabase_realtime add table public.studio_projects, public.studio_entries,
  public.studio_votes, public.studio_comments;

commit;
