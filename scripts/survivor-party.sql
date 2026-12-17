begin;
create policy survivor_receive on realtime.messages for select to authenticated
 using (extension='broadcast' and (select realtime.topic()) ~ '^survivor:[a-f0-9]{32}$');
create policy survivor_send on realtime.messages for insert to authenticated
 with check (extension='broadcast' and (select realtime.topic()) ~ '^survivor:[a-f0-9]{32}$');

grant usage on schema survivor_private to authenticated;
commit;
