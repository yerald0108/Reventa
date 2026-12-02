-- Reventa: sincronización automática (Supabase).
-- Ejecuta este archivo UNA vez en el editor SQL del proyecto de Supabase.
-- Además, en Authentication > Providers activa "Allow anonymous sign-ins".
--
-- Modelo: cada pareja de dueños comparte un "grupo" (workspace). Cada teléfono entra
-- con un inicio de sesión anónimo y se une al grupo con un código. Las filas de
-- cada grupo solo las ven sus miembros (RLS) y solo se escriben por funciones que
-- aplican la misma regla de fusión que la app: gana el cambio más reciente.

create extension if not exists pgcrypto;

create table if not exists public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  join_code   text not null unique,
  created_at  timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  joined_at    timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create sequence if not exists public.sync_seq;

-- Un registro de la app (usuario, producto, turno o movimiento) completo en `data`.
create table if not exists public.sync_records (
  workspace_id uuid   not null references public.workspaces (id) on delete cascade,
  entity       text   not null check (entity in ('users', 'products', 'shifts', 'movements')),
  id           uuid   not null,
  updated_at   text   not null,
  device_id    text   not null,
  data         jsonb  not null,
  -- Número de orden asignado por el servidor: los teléfonos piden "lo posterior a X".
  server_seq   bigint not null default nextval('public.sync_seq'),
  primary key (workspace_id, entity, id)
);

create index if not exists sync_records_pull_idx
  on public.sync_records (workspace_id, server_seq);

alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.sync_records      enable row level security;

-- Solo lectura directa; todas las escrituras pasan por las funciones de abajo.
drop policy if exists members_read_own on public.workspace_members;
create policy members_read_own on public.workspace_members
  for select to authenticated using (user_id = auth.uid());

drop policy if exists workspaces_read_members on public.workspaces;
create policy workspaces_read_members on public.workspaces
  for select to authenticated using (
    exists (
      select 1 from public.workspace_members m
      where m.workspace_id = workspaces.id and m.user_id = auth.uid()
    )
  );

drop policy if exists records_read_members on public.sync_records;
create policy records_read_members on public.sync_records
  for select to authenticated using (
    exists (
      select 1 from public.workspace_members m
      where m.workspace_id = sync_records.workspace_id and m.user_id = auth.uid()
    )
  );

-- Crea un grupo y mete a quien lo crea. Devuelve su id y el código para el otro dueño.
create or replace function public.create_workspace()
returns table (id uuid, join_code text)
language plpgsql security definer set search_path = public
as $$
declare
  new_id uuid;
  new_code text;
begin
  if auth.uid() is null then raise exception 'Sesión requerida'; end if;
  new_code := upper(encode(gen_random_bytes(6), 'hex'));
  insert into public.workspaces (join_code) values (new_code) returning workspaces.id into new_id;
  insert into public.workspace_members (workspace_id, user_id) values (new_id, auth.uid());
  return query select new_id, new_code;
end;
$$;

-- Une a quien llama a un grupo existente usando el código.
create or replace function public.join_workspace(p_code text)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  found_id uuid;
begin
  if auth.uid() is null then raise exception 'Sesión requerida'; end if;
  select w.id into found_id from public.workspaces w
   where w.join_code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'));
  if found_id is null then
    perform pg_sleep(1); -- frena adivinar códigos
    raise exception 'Código inválido';
  end if;
  insert into public.workspace_members (workspace_id, user_id)
  values (found_id, auth.uid()) on conflict do nothing;
  return found_id;
end;
$$;

-- Guarda registros de un grupo. Misma regla que la app: solo reemplaza si lo que llega
-- es más reciente (updated_at y, en empate exacto, device_id). Repetir un envío no cambia nada.
create or replace function public.push_records(p_workspace uuid, p_records jsonb)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (
    select 1 from public.workspace_members m
    where m.workspace_id = p_workspace and m.user_id = auth.uid()
  ) then
    raise exception 'No perteneces a este grupo';
  end if;
  if jsonb_typeof(p_records) <> 'array' or jsonb_array_length(p_records) > 1000 then
    raise exception 'Lote inválido';
  end if;

  insert into public.sync_records (workspace_id, entity, id, updated_at, device_id, data)
  select p_workspace, r->>'entity', (r->>'id')::uuid, r->>'updated_at', r->>'device_id', r->'data'
    from jsonb_array_elements(p_records) as r
  on conflict (workspace_id, entity, id) do update
    set updated_at = excluded.updated_at,
        device_id  = excluded.device_id,
        data       = excluded.data,
        server_seq = nextval('public.sync_seq')
    -- collate "C" = comparar por código de carácter, igual que la app (no depende del idioma de la base).
    where excluded.updated_at collate "C" > sync_records.updated_at collate "C"
       or (excluded.updated_at = sync_records.updated_at
           and excluded.device_id collate "C" > sync_records.device_id collate "C");
end;
$$;

revoke all on function public.create_workspace() from public, anon;
revoke all on function public.join_workspace(text) from public, anon;
revoke all on function public.push_records(uuid, jsonb) from public, anon;
grant execute on function public.create_workspace() to authenticated;
grant execute on function public.join_workspace(text) to authenticated;
grant execute on function public.push_records(uuid, jsonb) to authenticated;