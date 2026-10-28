-- Allow social-graph notifications to exist without post/comment targets.
-- Comment-like and post-like notifications retain their existing target requirements.
begin;

alter table public.devcollective_notifications
  drop constraint if exists devcollective_notifications_target_check;

alter table public.devcollective_notifications
  add constraint devcollective_notifications_target_check
  check (
    (type = 'post_like' and post_id is not null and comment_id is null)
    or (type = 'comment_like' and comment_id is not null and post_id is not null)
    or (type = 'comment_reply' and comment_id is not null and post_id is not null)
    or (type in ('follow', 'connection_request', 'connection_accepted')
        and post_id is null and comment_id is null)
  );

commit;
