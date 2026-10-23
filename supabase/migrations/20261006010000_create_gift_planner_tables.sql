create table public.people (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint people_name_length check (char_length(btrim(name)) between 1 and 80),
  unique (id, owner_id)
);

create table public.occasions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  person_id uuid not null,
  title text not null,
  recurrence text not null,
  event_date date,
  month smallint,
  day smallint,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint occasions_title_length check (char_length(btrim(title)) between 1 and 100),
  constraint occasions_recurrence check (recurrence in ('yearly', 'once')),
  constraint occasions_date_shape check (
    (
      recurrence = 'once'
      and event_date is not null
      and month is null
      and day is null
    )
    or
    (
      recurrence = 'yearly'
      and event_date is null
      and month between 1 and 12
      and (
        (month = 2 and day between 1 and 29)
        or (month in (4, 6, 9, 11) and day between 1 and 30)
        or (month in (1, 3, 5, 7, 8, 10, 12) and day between 1 and 31)
      )
    )
  ),
  foreign key (person_id, owner_id)
    references public.people (id, owner_id)
    on delete cascade,
  unique (id, owner_id, person_id)
);

create table public.gift_ideas (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  person_id uuid not null,
  occasion_id uuid,
  title text not null,
  notes text,
  product_url text,
  estimated_price numeric(10, 2),
  currency text,
  priority text not null default 'normal',
  status text not null default 'idea',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gift_ideas_title_length check (char_length(btrim(title)) between 1 and 120),
  constraint gift_ideas_price check (
    (estimated_price is null and currency is null)
    or (estimated_price >= 0 and currency ~ '^[A-Z]{3}$')
  ),
  constraint gift_ideas_priority check (priority in ('low', 'normal', 'high')),
  constraint gift_ideas_status check (status in ('idea', 'purchased', 'given', 'discarded')),
  constraint gift_ideas_product_url check (product_url is null or product_url ~* '^https?://'),
  foreign key (person_id, owner_id)
    references public.people (id, owner_id)
    on delete cascade,
  foreign key (occasion_id, owner_id, person_id)
    references public.occasions (id, owner_id, person_id)
    on delete set null (occasion_id)
);

create index people_owner_name_idx on public.people (owner_id, name);
create index occasions_owner_person_idx on public.occasions (owner_id, person_id);
create index occasions_owner_once_date_idx on public.occasions (owner_id, event_date)
  where recurrence = 'once';
create index gift_ideas_owner_person_status_idx
  on public.gift_ideas (owner_id, person_id, status);
create index gift_ideas_owner_occasion_idx
  on public.gift_ideas (owner_id, occasion_id)
  where occasion_id is not null;

alter table public.people enable row level security;
alter table public.occasions enable row level security;
alter table public.gift_ideas enable row level security;

revoke all on table public.people, public.occasions, public.gift_ideas from anon, authenticated;
grant select, insert, update, delete
  on table public.people, public.occasions, public.gift_ideas
  to authenticated;

create policy "Users can read their own people"
  on public.people for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "Users can create their own people"
  on public.people for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "Users can update their own people"
  on public.people for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "Users can delete their own people"
  on public.people for delete to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Users can read their own occasions"
  on public.occasions for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "Users can create their own occasions"
  on public.occasions for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "Users can update their own occasions"
  on public.occasions for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "Users can delete their own occasions"
  on public.occasions for delete to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Users can read their own gift ideas"
  on public.gift_ideas for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "Users can create their own gift ideas"
  on public.gift_ideas for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "Users can update their own gift ideas"
  on public.gift_ideas for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "Users can delete their own gift ideas"
  on public.gift_ideas for delete to authenticated
  using ((select auth.uid()) = owner_id);
