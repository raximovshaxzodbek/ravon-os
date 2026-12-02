begin;
create table public.trips (
 id uuid primary key default gen_random_uuid(),
 customer_id uuid not null references public.customers,
 segment text not null check(segment in ('umra','travel','domestic')),
 destination text not null check(length(trim(destination)) between 1 and 160),
 group_name text not null default '', guide text not null default '',
 visa_ready boolean not null default false, passport_ready boolean not null default false,
 created_at timestamptz not null default now(),
 unique(id,customer_id)
);
alter table public.trips enable row level security;
revoke all on public.trips from public,anon,authenticated;
grant select on public.trips to authenticated;
grant insert(customer_id,segment,destination,group_name,guide,visa_ready,passport_ready),
 update(group_name,guide,visa_ready,passport_ready) on public.trips to authenticated;
create policy visible_trips on public.trips for all to authenticated
 using(exists(select from public.customers c where c.id=customer_id))
 with check(exists(select from public.customers c where c.id=customer_id));
alter table public.tasks
 add column trip_id uuid,
 add column kind text not null default 'call' check(kind in ('call','office','flight','documents','meeting','return')),
 add column lead_minutes integer not null default 15 check(lead_minutes between 0 and 10080),
 add constraint task_trip_customer foreign key(trip_id,customer_id) references public.trips(id,customer_id);
grant insert(customer_id,trip_id,kind,title,due_at,lead_minutes), update(completed_at,due_at,lead_minutes) on public.tasks to authenticated;
create policy create_planned_task on public.tasks for insert to authenticated
 with check(exists(select from public.customers c where c.id=customer_id));
create policy manage_planned_task on public.tasks for update to authenticated
 using(exists(select from public.customers c where c.id=customer_id))
 with check(exists(select from public.customers c where c.id=customer_id));

-- Private manager-to-chat mapping, provisioned by the administrator.
create table public.telegram_chats (
 user_id uuid primary key references auth.users, chat_id bigint unique not null check(chat_id>0)
);
alter table public.telegram_chats enable row level security;
revoke all on public.telegram_chats from public,anon,authenticated;
create function public.claim_travel_reminder()
returns table(task_id uuid, due_at timestamptz, recipient_id uuid, chat_id text, kind text, attempt integer)
language plpgsql security definer set search_path='' as $$
begin
 insert into public.deliveries(task_id,due_at,recipient_id,channel)
 select t.id,t.due_at,c.manager_id,'telegram' from public.tasks t
 join public.customers c on c.id=t.customer_id join public.telegram_chats g on g.user_id=c.manager_id
 where t.completed_at is null and t.due_at-t.lead_minutes*interval '1 minute' <= now()
 on conflict do nothing;
 return query
 with candidate as (
 select d.task_id,d.due_at,d.recipient_id,g.chat_id,t.kind from public.deliveries d
 join public.tasks t on t.id=d.task_id and t.due_at=d.due_at
 join public.customers c on c.id=t.customer_id and c.manager_id=d.recipient_id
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
revoke all on function public.claim_travel_reminder() from public,anon,authenticated;
grant execute on function public.claim_travel_reminder() to service_role;
grant select,update on public.deliveries to service_role;
commit;
