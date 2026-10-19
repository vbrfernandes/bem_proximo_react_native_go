-- estrutura
create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    nome text not null,
    tipo_pessoa text not null check (tipo_pessoa in ('fisica', 'juridica')),
    documento text not null unique,
    telefone text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- segurança
alter table public.profiles enable row level security;

-- permissões
create policy "Usuarios podem visualizar o proprio perfil"
on public.profiles
for select
to authenticated
using (auth.uid() = id);

create policy "Usuarios podem criar o proprio perfil"
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

create policy "Usuarios podem atualizar o proprio perfil"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- atualização de cadastro do user
create or replace function public.update_updated_at()
returns trigger
language plpgsql
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create trigger set_profiles_updated_at
before update on public.profiles
for each row
execute function public.update_updated_at();
