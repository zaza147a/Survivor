begin;
-- Only the signed-in recipient can subscribe. No client may publish directly here.
create policy survivor_inbox_read on realtime.messages for select to authenticated
 using (extension='broadcast' and (select realtime.topic())='survivor-inbox:'||(select auth.uid())::text);
create or replace function survivor_private.direct_message(recipient uuid, message jsonb)
returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null or recipient is null or recipient=auth.uid()
     or jsonb_typeof(message) is distinct from 'object'
     or coalesce(message->>'type','') not in ('ask','accept','cancel','decline','offer','poll')
     or octet_length(message::text)>32768 then raise exception 'invalid message'; end if;
  perform realtime.send(jsonb_build_object('sender',auth.uid(),'message',message),
    'play','survivor-inbox:'||recipient::text,true);
end;
$$;
revoke all on function survivor_private.direct_message from public,anon;
grant execute on function survivor_private.direct_message to authenticated;
create function public.survivor_direct(recipient uuid,message jsonb)
returns void language sql security invoker set search_path='' as $$
 select survivor_private.direct_message(recipient,message);
$$;
revoke all on function public.survivor_direct from public,anon;
grant execute on function public.survivor_direct to authenticated;
commit;
