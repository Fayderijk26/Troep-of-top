-- Koppelcodes: log op een ander apparaat of in de beginscherm-app in zonder e-mail.
-- Eén keer uitvoeren na v2.sql. Alleen de Edge Function koppelcode (service role) komt bij deze tabel.
create table public.link_codes (
  user_id uuid primary key references auth.users on delete cascade,
  code_hash text not null unique,
  expires_at timestamptz not null
);
alter table public.link_codes enable row level security;
revoke all on public.link_codes from public, anon, authenticated;
grant select, insert, update, delete on public.link_codes to service_role;
