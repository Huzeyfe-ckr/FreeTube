-- Vérifie le protocole de la file : exclusivité, reprise après panne, tentatives, résultat.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(18);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"handle":"alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local', '{"handle":"bob"}');
insert into subscriptions values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a');
insert into videos (id, channel_id, title, status, visibility)
  values ('vid00000000', '00000000-0000-0000-0000-00000000000a', 'Test', 'queued', 'public');
-- Isole le test des jobs éventuellement présents dans la base locale.
update video_jobs set status = 'done' where status in ('pending', 'running');
insert into video_jobs (kind, video_id) values ('transcode', 'vid00000000');

create temp table job as select * from claim_video_job('w1');
select is((select count(*)::int from job), 1, 'w1 obtient le job');
select is((select count(*)::int from claim_video_job('w2')), 0, 'w2 n''obtient pas le même job');
select is((select status::text from videos where id = 'vid00000000'), 'processing', 'la vidéo passe en traitement');
select ok(heartbeat_video_job((select id from job), 'w1', 40), 'w1 prolonge son bail');
select is((select processing_progress::int from videos where id = 'vid00000000'), 40, 'l''avancement est publié');
select ok(not heartbeat_video_job((select id from job), 'w2', 90), 'w2 ne peut pas prolonger le bail de w1');

update video_jobs set locked_until = now() - interval '1 second' where id = (select id from job);
select is((select attempts::int from claim_video_job('w2')), 2, 'un bail expiré est repris par w2');
select ok(not complete_video_job((select id from job), 'w1', '{}'), 'w1, trop lent, ne peut plus conclure');

select is(fail_video_job((select id from job), 'w2', 'boom', 'Oups'), 'retry', 'une erreur passagère est retentée');
select is((select status::text from videos where id = 'vid00000000'), 'queued', 'la vidéo revient en file');
select is((select count(*)::int from claim_video_job('w2')), 0, 'le nouvel essai attend son délai');
update video_jobs set run_after = now() where id = (select id from job);
select is((select attempts::int from claim_video_job('w3')), 3, 'troisième tentative');
select release_video_job((select id from job), 'w3');
select is((select attempts::int from claim_video_job('w3')), 3, 'un arrêt propre ne consomme pas de tentative');

select ok(complete_video_job((select id from job), 'w3', '{
  "media_prefix":"vid00000000/a","duration_seconds":12.5,"width":1280,"height":720,
  "renditions":[{"name":"720p"}],"storyboard":null,"preview_path":"vid00000000/p.mp4",
  "thumbnails":["vid00000000/thumb-1","vid00000000/thumb-2"]}'), 'w3 conclut');
select is((select status || ' ' || thumbnail_path from videos where id = 'vid00000000'), 'ready vid00000000/thumb-1', 'la vidéo est prête avec une miniature');
select is((select count(*)::int from notifications where type = 'new_video' and video_id = 'vid00000000'), 1, 'l''abonné est prévenu');

update videos set status = 'failed' where id = 'vid00000000';
insert into video_jobs (kind, video_id, attempts) values ('transcode', 'vid00000000', 2);
select is(
  (select fail_video_job(id, 'w1', 'boom', 'Fichier illisible') from claim_video_job('w1')),
  'failed', 'la dernière tentative est définitive');
select is((select error_message from videos where id = 'vid00000000'), 'Fichier illisible', 'l''auteur voit un message clair');

select * from finish();
rollback;
