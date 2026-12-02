begin;
alter table public.members
 add column display_name text not null default '',
 add column login_email text not null default '',
 add column active boolean not null default true,
 add column can_edit boolean not null default false,
 add column can_delete boolean not null default false,
 add column can_catalog boolean not null default false;
alter policy my_membership on public.members using(user_id=auth.uid() and active);

-- GoTrue and membership creation share the same transaction. Only Auth Admin
-- can supply raw_app_meta_data. User-editable metadata is never used here.
create function public.provision_ravon_employee() returns trigger
language plpgsql security definer set search_path='' as $$
declare p jsonb := new.raw_app_meta_data->'ravon_employee';
begin
 if p is not null then
  insert into public.members(business_id,user_id,role,display_name,login_email,can_create,can_edit,can_delete,can_catalog)
  values((p->>'business_id')::uuid,new.id,'employee',p->>'name',new.email,
   (p->>'can_create')::boolean,(p->>'can_edit')::boolean,(p->>'can_delete')::boolean,(p->>'can_catalog')::boolean);
 end if;
 return new;
end $$;
revoke all on function public.provision_ravon_employee() from public,anon,authenticated;
create trigger provision_ravon_employee after insert on auth.users for each row execute function public.provision_ravon_employee();
update public.members m set login_email=u.email from auth.users u where m.user_id=u.id and u.email is not null;
grant select,update on public.members to service_role;

alter table public.customers
 add column email text not null default '', add column birth_date date,
 add column city text not null default '', add column address text not null default '',
 add column telegram text not null default '', add column interest text not null default '',
 add column travelers integer not null default 1 check(travelers>0),
 add column desired_date date, add column budget numeric(14,2) check(budget>=0),
 add column currency text not null default 'USD' check(currency in ('UZS','USD')),
 add column notes text not null default '';
grant insert(email,birth_date,city,address,telegram,interest,travelers,desired_date,budget,currency,notes),
 update(name,phone,email,birth_date,city,address,telegram,interest,travelers,desired_date,budget,currency,notes,stage),
 delete on public.customers to authenticated;
create policy edit_customer on public.customers for update to authenticated
 using(exists(select from public.members m where m.business_id=customers.business_id and (m.role='admin' or (m.can_edit and manager_id=auth.uid()))));
create policy delete_customer on public.customers for delete to authenticated
 using(exists(select from public.members m where m.business_id=customers.business_id and (m.role='admin' or (m.can_delete and manager_id=auth.uid()))));
alter table public.activities drop constraint activities_customer_id_fkey, add foreign key(customer_id) references public.customers on delete cascade;
alter table public.tasks drop constraint tasks_customer_id_fkey, add foreign key(customer_id) references public.customers on delete cascade;
alter table public.deliveries drop constraint deliveries_task_id_fkey, add foreign key(task_id) references public.tasks on delete cascade;
alter table public.trips drop constraint trips_customer_id_fkey, add foreign key(customer_id) references public.customers on delete cascade;

create table public.products (
 id uuid primary key default gen_random_uuid(),business_id uuid not null references public.businesses,
 kind text not null check(kind in ('package','flight')),name text not null check(length(trim(name))>0),
 destination text not null check(length(trim(destination))>0), starts date not null,
 price numeric(14,2) not null check(price>0), currency text not null check(currency in ('UZS','USD')),
 seats integer not null check(seats>0),hotel text not null default '', days integer check(days>0),
 origin text not null default '', airline text not null default '',
 check((kind='package' and length(trim(hotel))>0 and days is not null) or
       (kind='flight' and length(trim(origin))>0 and length(trim(airline))>0))
);
alter table public.products enable row level security;
revoke all on public.products from public,anon,authenticated;
grant select,insert on public.products to authenticated;
create policy catalog_read on public.products for select to authenticated using(exists(select from public.members m where m.business_id=products.business_id));
create policy catalog_write on public.products for insert to authenticated with check(exists(select from public.members m where m.business_id=products.business_id and (m.role='admin' or m.can_catalog)));

create table public.offers (
 id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.customers on delete cascade,
 product_id uuid not null references public.products,people integer not null check(people>0),
 status text not null default 'offered' check(status in ('offered','followup','won','lost')),
 created_at timestamptz not null default now(), created_by uuid not null default auth.uid() references auth.users
);
create index offers_customer on public.offers(customer_id);
alter table public.offers enable row level security;
revoke all on public.offers from public,anon,authenticated;
grant select,insert(customer_id,product_id,people),update(status) on public.offers to authenticated;
create policy offer_read on public.offers for select to authenticated using(exists(select from public.customers c where c.id=customer_id));
create policy offer_add on public.offers for insert to authenticated with check(exists(
 select from public.customers c join public.products p on p.business_id=c.business_id
 where c.id=customer_id and p.id=product_id and people<=p.seats));
create policy offer_track on public.offers for update to authenticated using(exists(select from public.customers c where c.id=customer_id));
create or replace function public.claim_travel_reminder()
returns table(task_id uuid, due_at timestamptz, recipient_id uuid, chat_id text, kind text, attempt integer)
language plpgsql security definer set search_path='' as $$
begin
 insert into public.deliveries(task_id,due_at,recipient_id,channel)
 select t.id,t.due_at,c.manager_id,'telegram' from public.tasks t
 join public.customers c on c.id=t.customer_id join public.members m on m.business_id=c.business_id and m.user_id=c.manager_id and m.active
 join public.telegram_chats g on g.user_id=c.manager_id
 where t.completed_at is null and t.due_at-t.lead_minutes*interval '1 minute' <= now()
 on conflict do nothing;
 return query
 with candidate as (
 select d.task_id,d.due_at,d.recipient_id,g.chat_id,t.kind from public.deliveries d
 join public.tasks t on t.id=d.task_id and t.due_at=d.due_at
 join public.customers c on c.id=t.customer_id and c.manager_id=d.recipient_id
 join public.members m on m.business_id=c.business_id and m.user_id=c.manager_id and m.active
 join public.telegram_chats g on g.user_id=c.manager_id
 where d.channel='telegram' and t.completed_at is null and t.due_at-t.lead_minutes*interval '1 minute' <= now()
 and ((d.status='pending' and coalesce(d.retry_at,now())<=now()) or (d.status='processing' and d.lease_until<=now()))
 order by d.due_at limit 1 for update of d skip locked
 ), claimed as (
 update public.deliveries d set status='processing',lease_until=now()+interval '2 minutes',attempts=d.attempts+1
 from candidate x where (d.task_id,d.due_at,d.recipient_id,d.channel)=(x.task_id,x.due_at,x.recipient_id,'telegram')
 returning d.task_id,d.due_at,d.recipient_id,x.chat_id::text,x.kind,d.attempts
 ) select * from claimed;
end $$;
commit;
