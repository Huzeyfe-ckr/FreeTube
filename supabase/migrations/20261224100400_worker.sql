-- Protocole entre la base et le worker vidéo. Réservé à service_role.
--
-- Un worker « loue » un job pour une durée limitée et prolonge son bail pendant qu'il
-- travaille. S'il plante, le bail expire et un autre worker reprend le job.

create function public.claim_video_job(p_worker text, p_lease_seconds int default 60)
returns setof public.video_jobs
language plpgsql
security definer
set search_path = ''
as $$
declare
  job public.video_jobs;
begin
  -- Jobs abandonnés par un worker mort après leur dernière tentative.
  with dead as (
    update public.video_jobs
    set status = 'failed', finished_at = now(), locked_until = null,
        last_error = coalesce(last_error, 'lease_expired')
    where status = 'running' and locked_until < now() and attempts >= max_attempts
    returning video_id, kind
  )
  update public.videos v
  set status = 'failed', error_message = 'Le traitement a été interrompu. Relance-le depuis le studio.'
  from dead d where d.video_id = v.id and d.kind = 'transcode';

  update public.video_jobs
  set status = 'running', attempts = attempts + 1, locked_by = p_worker,
      locked_until = now() + make_interval(secs => p_lease_seconds)
  where id = (
    select id from public.video_jobs
    where (status = 'pending' and run_after <= now())
       or (status = 'running' and locked_until < now())
    order by run_after, id
    for update skip locked
    limit 1
  )
  returning * into job;

  if job.id is null then
    return;
  end if;
  if job.kind = 'transcode' then
    update public.videos set status = 'processing', processing_progress = 0, error_message = null
    where id = job.video_id;
  end if;
  return next job;
end;
$$;

-- Prolonge le bail et publie l'avancement. Renvoie false si le job ne nous appartient
-- plus (bail repris, vidéo supprimée) : le worker doit alors s'arrêter.
create function public.heartbeat_video_job(
  p_job_id bigint, p_worker text, p_progress int default null, p_lease_seconds int default 60
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  target text;
begin
  update public.video_jobs
  set locked_until = now() + make_interval(secs => p_lease_seconds)
  where id = p_job_id and locked_by = p_worker and status = 'running'
  returning video_id into target;

  if target is null then
    return false;
  end if;
  if p_progress is not null then
    update public.videos set processing_progress = least(greatest(p_progress, 0), 100)
    where id = target and processing_progress is distinct from p_progress;
  end if;
  return true;
end;
$$;

create function public.complete_video_job(p_job_id bigint, p_worker text, p_result jsonb default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  job public.video_jobs;
begin
  update public.video_jobs
  set status = 'done', finished_at = now(), locked_until = null, last_error = null
  where id = p_job_id and locked_by = p_worker and status = 'running'
  returning * into job;

  if job.id is null then
    return false;
  end if;

  if job.kind = 'transcode' then
    update public.videos set
      status = 'ready',
      processing_progress = 100,
      error_message = null,
      media_prefix = p_result ->> 'media_prefix',
      duration_seconds = (p_result ->> 'duration_seconds')::numeric,
      width = (p_result ->> 'width')::int,
      height = (p_result ->> 'height')::int,
      renditions = p_result -> 'renditions',
      storyboard = p_result -> 'storyboard',
      preview_path = p_result ->> 'preview_path',
      thumbnail_candidates = array(select jsonb_array_elements_text(p_result -> 'thumbnails')),
      -- Garde la miniature si l'auteur en a déjà choisi une pendant le traitement.
      thumbnail_path = coalesce(thumbnail_path, p_result -> 'thumbnails' ->> 0)
    where id = job.video_id;
  end if;
  return true;
end;
$$;

create function public.fail_video_job(
  p_job_id bigint, p_worker text, p_error text, p_user_message text, p_retry boolean default true
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  job public.video_jobs;
  outcome text;
begin
  select * into job from public.video_jobs
  where id = p_job_id and locked_by = p_worker and status = 'running'
  for update;
  if job.id is null then
    return 'lost';
  end if;

  outcome := case when p_retry and job.attempts < job.max_attempts then 'retry' else 'failed' end;
  update public.video_jobs set
    status = case when outcome = 'retry' then 'pending' else 'failed' end::public.job_status,
    -- Attente croissante : 20 s, 80 s, …
    run_after = now() + make_interval(secs => 20 * power(4, job.attempts - 1)::int),
    finished_at = case when outcome = 'failed' then now() end,
    locked_until = null,
    last_error = left(p_error, 4000)
  where id = p_job_id;

  if job.kind = 'transcode' then
    update public.videos set
      status = case when outcome = 'retry' then 'queued' else 'failed' end::public.video_status,
      processing_progress = 0,
      error_message = case when outcome = 'failed' then p_user_message end
    where id = job.video_id;
  end if;
  return outcome;
end;
$$;

-- Arrêt propre du worker : rend le job sans consommer de tentative.
create function public.release_video_job(p_job_id bigint, p_worker text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.video_jobs
  set status = 'pending', attempts = greatest(attempts - 1, 0), locked_until = null, run_after = now()
  where id = p_job_id and locked_by = p_worker and status = 'running';
$$;

-- Uploads jamais terminés : la suppression déclenche la purge de leurs fichiers.
create function public.delete_abandoned_uploads(p_older_than interval default '48 hours')
returns int
language sql
security definer
set search_path = ''
as $$
  with deleted as (
    delete from public.videos
    where status = 'uploading' and created_at < now() - p_older_than
    returning 1
  )
  select count(*)::int from deleted;
$$;

revoke all on function
  public.claim_video_job, public.heartbeat_video_job, public.complete_video_job,
  public.fail_video_job, public.release_video_job, public.delete_abandoned_uploads
from public, anon, authenticated;
grant execute on function
  public.claim_video_job, public.heartbeat_video_job, public.complete_video_job,
  public.fail_video_job, public.release_video_job, public.delete_abandoned_uploads
to service_role;
