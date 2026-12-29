-- Accounts are in neon_auth."user", which Neon Auth looks after. What Shelved
-- itself knows about a person is here. Deleting an account deletes both.
create table profiles (
  user_id uuid primary key references neon_auth."user" (id) on delete cascade,
  -- Part of the address of the profile: /u/username
  username text not null unique check (username ~ '^[a-z0-9_]{3,30}$'),
  bio text not null default '' check (char_length(bio) <= 300),
  created_at timestamptz not null default now()
);

create table lists (
  id text primary key check (id ~ '^[0-9a-f]{16}$'),
  -- Empty for lists that Shelved itself publishes.
  owner_id uuid references neon_auth."user" (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  ranked boolean not null default false,
  -- In the order chosen by the owner. See ListBook in lib/lists.ts.
  books jsonb not null default '[]' check (jsonb_typeof(books) = 'array'),
  -- When false, only people who have the link can find the list.
  on_profile boolean not null default true,
  -- When an admin put it on the lists page. Empty for all other lists.
  published_at timestamptz,
  -- Who made the list, when it comes from somewhere else.
  source_name text,
  source_url text check (source_url like 'https://%'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (owner_id is not null or published_at is not null)
);

create index lists_by_owner on lists (owner_id, updated_at desc);
create index lists_published on lists (published_at desc)
  where published_at is not null;
