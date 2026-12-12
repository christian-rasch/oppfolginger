-- Norgeskart (adresser.snodriv.no) får sin EGEN nøkkel til Edge Function drivmap-innlogging (10.12.2026).
-- Tabellen tillot bare rad 1 (DrivApp). Nå: én rad per kilde — 1 = DrivApp, 2 = Norgeskart.
-- Selve hemmeligheten lages på Macen og ligger bare i /etc/adresseuttrekk.env på kartserveren (OPPF_INNLOGGING_SECRET);
-- her ligger bare sha256-hashen. Rad 1 røres ikke.
alter table public.oppf_drivmap_nokkel drop constraint if exists oppf_drivmap_nokkel_id_check;
alter table public.oppf_drivmap_nokkel add constraint oppf_drivmap_nokkel_id_check check (id between 1 and 9);
-- Kjøres med den ekte hashen (64 hex-tegn) når hemmeligheten er laget:
-- insert into public.oppf_drivmap_nokkel (id, key_hash) values (2, '<sha256 av hemmeligheten>')
--   on conflict (id) do update set key_hash = excluded.key_hash, updated_at = now();
