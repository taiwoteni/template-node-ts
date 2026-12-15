-- Sample table. Replace with the project's first real migration.
create table items (
    id         uuid primary key default gen_random_uuid(),
    name       text        not null check (length(name) between 1 and 200),
    created_at timestamptz not null default now()
);
