-- Oppfølginger — innlogging fra DrivApp-panelet (29.11.2026). Hører til Edge Function «drivmap-innlogging».
-- Trygt å kjøre flere ganger. Rører ingen eksisterende data.
--
-- DrivApp-serveren viser seg fram med en delt hemmelighet (hodet x-drivmap-secret). Her ligger BARE sha256-hashen av den,
-- samme mønster som oppf_snarvei_nokkel: selve hemmeligheten finnes bare i DrivApp (OPPFOLGINGER_LOGIN_SECRET).
-- Én rad (id = 1). Bytte hemmelighet = ny hash i raden (se nederst). Tom tabell = funksjonen svarer nei til alle.
-- Ingen policyer med vilje: bare service role (Edge Function) kan lese; appen og innloggede brukere kommer ikke til.
create table if not exists public.oppf_drivmap_nokkel (
  id         smallint primary key default 1 check (id = 1),
  key_hash   text not null,                   -- sha256(hex) av hemmeligheten
  updated_at timestamptz not null default now()
);
alter table public.oppf_drivmap_nokkel enable row level security;
revoke all on public.oppf_drivmap_nokkel from anon, authenticated;

-- Sette/bytte hemmelighet (hashen lages lokalt:  printf %s "<hemmelighet>" | shasum -a 256):
-- insert into public.oppf_drivmap_nokkel (id, key_hash) values (1, '<sha256-hex>')
--   on conflict (id) do update set key_hash = excluded.key_hash, updated_at = now();
