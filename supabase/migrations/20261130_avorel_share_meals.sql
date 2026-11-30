-- Share a finished meal by an unguessable token. Only logged-in users can open a shared link.
alter table public.avorel_sessions add column if not exists share_token uuid;
create unique index if not exists avorel_sessions_share_token_idx on public.avorel_sessions(share_token) where share_token is not null;

create or replace function public.avorel_get_shared(p_token uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'session', jsonb_build_object(
      'id', s.id, 'title', s.title, 'dish', s.dish, 'intro', s.intro, 'stove', s.stove, 'servings', s.servings,
      'skill', s.skill, 'spice', s.spice, 'time_pref', s.time_pref, 'cookware', s.cookware,
      'ingredients', s.ingredients, 'total_steps', s.total_steps, 'created_at', s.created_at),
    'steps', coalesce((select jsonb_agg(jsonb_build_object('idx', t.idx, 'title', t.title, 'instruction', t.instruction, 'speak', t.speak,
      'heat', t.heat, 'timer_seconds', t.timer_seconds, 'tip', t.tip, 'warning', t.warning) order by t.idx)
      from public.avorel_steps t where t.session_id = s.id), '[]'::jsonb),
    'author', (select p.display_name from public.avorel_profiles p where p.id = s.user_id),
    'is_owner', s.user_id = (select auth.uid()))
  from public.avorel_sessions s
  where s.share_token = p_token and s.status = 'finished' and (select auth.uid()) is not null
$$;

create or replace function public.avorel_copy_shared(p_token uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare s public.avorel_sessions; new_id uuid;
begin
  if (select auth.uid()) is null then raise exception 'Please log in first.'; end if;
  select * into s from public.avorel_sessions where share_token = p_token and status = 'finished';
  if not found then raise exception 'This shared meal is no longer available.'; end if;
  insert into public.avorel_sessions (user_id, dish, title, intro, stove, servings, skill, spice, time_pref, cookware, ingredients, total_steps, current_step, status)
  values ((select auth.uid()), s.dish, s.title, s.intro, s.stove, s.servings, s.skill, s.spice, s.time_pref, s.cookware, s.ingredients, s.total_steps, 0, 'planned')
  returning id into new_id;
  insert into public.avorel_steps (session_id, idx, title, instruction, speak, heat, timer_seconds, tip, warning)
  select new_id, idx, title, instruction, speak, heat, timer_seconds, tip, warning from public.avorel_steps where session_id = s.id;
  return new_id;
end $$;

revoke execute on function public.avorel_get_shared(uuid) from public, anon;
revoke execute on function public.avorel_copy_shared(uuid) from public, anon;
grant execute on function public.avorel_get_shared(uuid) to authenticated;
grant execute on function public.avorel_copy_shared(uuid) to authenticated;
