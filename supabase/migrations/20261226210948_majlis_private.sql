-- The web app uses a dedicated, non-owner login via Supavisor.
-- Provision its random password separately. No credentials belong in migrations.
create role majlis_app login nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
create schema majlis;
revoke all on schema majlis from public, anon, authenticated;
grant usage on schema majlis to majlis_app;

create table majlis.rooms (
  id text primary key, secret text not null, name text not null, season text not null,
  avatar integer not null, outfit integer not null, hair integer not null,
  created bigint not null, converted integer not null default 0
);
create table majlis.gifts (
  id text primary key, room text not null references majlis.rooms(id) on delete cascade,
  sender text not null, city integer not null, ribbon integer not null,
  card integer not null, extra integer not null, perfume integer not null,
  bottle integer not null, message text not null, opened integer not null default 0,
  claim text unique, reply text references majlis.rooms(id) on delete set null, created bigint not null
);
create index inbox on majlis.gifts(room, created desc);
create index reply_room on majlis.gifts(reply) where reply is not null;
create table majlis.settings (key text primary key, value text not null);
create table majlis.reports (
  id text primary key, gift text unique not null references majlis.gifts(id) on delete cascade,
  created bigint not null
);
create table majlis.clicks (
  perfume integer, place text, hits integer not null default 0, primary key(perfume,place)
);
create table majlis.limits (key text primary key, until bigint not null, hits integer not null);
create index expires on majlis.limits(until);

do $$
declare t text;
begin
  foreach t in array array['rooms','gifts','settings','reports','clicks','limits'] loop
    execute format('alter table majlis.%I enable row level security', t);
    execute format('create policy backend on majlis.%I to majlis_app using (true) with check (true)', t);
  end loop;
end $$;
revoke all on all tables in schema majlis from public, anon, authenticated;
grant select, insert on all tables in schema majlis to majlis_app;
grant update on majlis.gifts, majlis.limits, majlis.settings, majlis.clicks to majlis_app;
grant delete on majlis.rooms, majlis.gifts, majlis.reports, majlis.limits to majlis_app;
