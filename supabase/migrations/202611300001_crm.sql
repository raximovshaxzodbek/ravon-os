begin;
create table public.businesses (
 id uuid primary key default gen_random_uuid(),
 code text not null unique, name text not null
);
insert into public.businesses(code,name) values ('ravon-travel','RAVON TRAVEL');
create table public.members (
 business_id uuid references public.businesses not null,
 user_id uuid references auth.users not null,
 role text not null check(role in ('admin','employee')),
 can_create boolean not null default false,
 primary key(business_id,user_id)
);
create table public.customers (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null,
 manager_id uuid not null,
 name text not null check(length(trim(name)) between 1 and 160),
 phone text not null check(phone ~ '^[+][1-9][0-9]{7,14}$'),
 stage text not null default 'new' check(stage in ('new','contact','offer','won','lost')),
 created_at timestamptz not null default now(),
 foreign key(business_id,manager_id) references public.members,
 unique(business_id,phone)
);
create index customers_manager on public.customers(business_id,manager_id);
create table public.activities (
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null references public.customers,
 author_id uuid not null references auth.users,
 note text not null check(length(trim(note)) > 0),
 created_at timestamptz not null default now()
);
create table public.tasks (
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null references public.customers,
 title text not null, due_at timestamptz not null, completed_at timestamptz
);
create index tasks_due on public.tasks(due_at) where completed_at is null;
create table public.deliveries (
 task_id uuid not null references public.tasks, due_at timestamptz not null,
 recipient_id uuid not null references auth.users,
 channel text not null check(channel in ('app','telegram')),
 status text not null default 'pending' check(status in ('pending','processing','sent','failed','cancelled')),
 attempts integer not null default 0, retry_at timestamptz, lease_until timestamptz, read_at timestamptz,
 primary key(task_id,due_at,recipient_id,channel)
);
alter table public.businesses enable row level security;
alter table public.members enable row level security;
alter table public.customers enable row level security;
alter table public.activities enable row level security;
alter table public.tasks enable row level security;
alter table public.deliveries enable row level security;
revoke all on public.businesses,public.members,public.customers,public.activities,public.tasks,public.deliveries from public,anon,authenticated;
grant select on public.businesses,public.members,public.customers,public.activities,public.tasks,public.deliveries to authenticated;
grant insert(name,phone,manager_id,business_id) on public.customers to authenticated;
create policy my_membership on public.members for select to authenticated using(user_id=auth.uid());
create policy my_business on public.businesses for select to authenticated using(exists(select from public.members m where m.business_id=id));
create policy customer_scope on public.customers for select to authenticated using(exists(
 select from public.members m where m.business_id=customers.business_id and (m.role='admin' or manager_id=auth.uid())
));
create policy customer_create on public.customers for insert to authenticated with check(exists(
 select from public.members m where m.business_id=customers.business_id and (m.role='admin' or (m.can_create and manager_id=auth.uid()))
));
create policy activity_scope on public.activities for select to authenticated using(exists(select from public.customers c where c.id=customer_id));
create policy task_scope on public.tasks for select to authenticated using(exists(select from public.customers c where c.id=customer_id));
create policy inbox_scope on public.deliveries for select to authenticated using(recipient_id=auth.uid() and channel='app' and status='sent' and exists(select from public.tasks t where t.id=task_id));
commit;
