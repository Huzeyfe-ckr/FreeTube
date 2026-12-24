-- Vérifie que la base refuse ce qu'elle doit refuser, même si le code web se trompe.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(46);

-- Deux utilisateurs, et une vidéo d'Alice par niveau de visibilité. Les assertions ne portent
-- que sur ces lignes : les tests passent aussi sur une base qui contient déjà la démo.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@test.local', '{"display_name":"Alice Été","handle":"alice"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@test.local', '{"display_name":"Bob","handle":"bob"}'),
  ('00000000-0000-0000-0000-00000000000c', 'bob2@test.local', '{"display_name":"Bob","handle":"bob"}');

insert into videos (id, channel_id, title, status, visibility, tags) values
  ('pub00000000', '00000000-0000-0000-0000-00000000000a', 'Théorie des marées', 'ready', 'public', '{océan}'),
  ('unl00000000', '00000000-0000-0000-0000-00000000000a', 'Non répertoriée', 'ready', 'unlisted', '{}'),
  ('pri00000000', '00000000-0000-0000-0000-00000000000a', 'Privée', 'ready', 'private', '{}');

create function pg_temp.login(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.logout() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- Inscription
select is((select handle from profiles where id = '00000000-0000-0000-0000-00000000000a'), 'alice', 'le profil est créé à l''inscription');
select isnt((select handle from profiles where id = '00000000-0000-0000-0000-00000000000c'), 'bob', 'un identifiant déjà pris est rendu unique');
select is((select count(*)::int from playlists where kind = 'watch_later' and owner_id::text like '00000000-0000-0000-0000-%'), 3, 'chacun reçoit sa liste « à regarder plus tard »');
select isnt((select published_at from videos where id = 'pub00000000'), null, 'une vidéo publique prête est datée');
select is((select published_at from videos where id = 'unl00000000'), null, 'une vidéo non répertoriée n''est pas publiée');

-- Visiteur anonyme
select pg_temp.logout();
select results_eq($$ select id from videos where channel_id = '00000000-0000-0000-0000-00000000000a' $$, array['pub00000000'], 'anon ne liste que les vidéos publiques');
select isnt(get_video('unl00000000'), null, 'le lien direct ouvre une vidéo non répertoriée');
select is(get_video('pri00000000'), null, 'le lien direct n''ouvre pas une vidéo privée');
select throws_ok($$ insert into comments (video_id, author_id, body) values ('pub00000000', '00000000-0000-0000-0000-00000000000a', 'x') $$, '42501', null, 'anon ne peut pas commenter');
select throws_ok($$ select * from video_jobs $$, '42501', null, 'la file de jobs est invisible');
select throws_ok($$ select * from video_views $$, '42501', null, 'le journal des vues est invisible');
select throws_ok($$ select record_view('pub00000000', 'x') $$, '42501', null, 'anon ne peut pas compter une vue');
select throws_ok($$ select claim_video_job('x') $$, '42501', null, 'anon ne peut pas prendre un job');
select is((select count(*)::int from search_videos('theorie des marees')), 1, 'la recherche ignore les accents');
select is((select count(*)::int from search_videos('téorie')), 1, 'la recherche tolère une faute de frappe');
select is((select count(*)::int from search_videos('répertoriée')), 0, 'la recherche ne révèle pas le non répertorié');
select is((select count(*)::int from related_videos('pri00000000')), 0, 'pas de suggestions pour une vidéo inaccessible');

-- Bob, connecté, face aux vidéos d'Alice
select pg_temp.login('00000000-0000-0000-0000-00000000000b');
select results_eq($$ select id from videos where channel_id = '00000000-0000-0000-0000-00000000000a' $$, array['pub00000000'], 'Bob ne liste que les vidéos publiques');
select is_empty($$ update videos set title = 'piraté' where id = 'pub00000000' returning id $$, 'Bob ne modifie pas la vidéo d''Alice');
select is_empty($$ delete from videos where id = 'pub00000000' returning id $$, 'Bob ne supprime pas la vidéo d''Alice');
select throws_ok($$ insert into videos (channel_id, title) values ('00000000-0000-0000-0000-00000000000b', 'x') $$, '42501', null, 'pas d''insertion directe de vidéo');
select throws_ok($$ update profiles set subscriber_count = 1000000 where handle = 'bob' $$, '42501', null, 'Bob ne gonfle pas ses abonnés');
select throws_ok($$ insert into comments (video_id, author_id, body) values ('pub00000000', '00000000-0000-0000-0000-00000000000a', 'x') $$, '42501', null, 'Bob ne commente pas au nom d''Alice');
select throws_ok($$ insert into comments (video_id, author_id, body) values ('pri00000000', '00000000-0000-0000-0000-00000000000b', 'x') $$, '42501', null, 'Bob ne commente pas une vidéo privée');
select throws_ok($$ insert into video_reactions values ('pri00000000', '00000000-0000-0000-0000-00000000000b', 1) $$, '42501', null, 'Bob n''aime pas une vidéo privée');
select throws_ok($$ select finalize_upload('pub00000000') $$, 'P0002', null, 'Bob ne relance pas la vidéo d''Alice');

select lives_ok($$ insert into subscriptions (subscriber_id, channel_id) values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a') $$, 'Bob s''abonne');
select lives_ok($$ select react('pub00000000', -1) $$, 'Bob n''aime pas');
select lives_ok($$ select react('pub00000000', 1) $$, 'Bob change d''avis');
select is((select like_count || '/' || dislike_count from videos where id = 'pub00000000'), '1/0', 'changer d''avis met les deux compteurs à jour');
select lives_ok($$ select react('pub00000000', 0), react('pub00000000', 1) $$, 'Bob retire puis remet son j''aime');
select throws_ok($$ select react('pri00000000', 1) $$, '42501', null, 'react() respecte la RLS');
select lives_ok($$ insert into comments (video_id, author_id, body) values ('pub00000000', '00000000-0000-0000-0000-00000000000b', 'Bravo'), ('unl00000000', '00000000-0000-0000-0000-00000000000b', 'Secret') $$, 'Bob commente');
select is((select count(*)::int from list_comments('unl00000000')), 1, 'le fil d''une vidéo non répertoriée se lit par son lien');
select is((select subscriber_count from profiles where handle = 'alice'), 1, 'compteur d''abonnés');
select is((select like_count || '/' || comment_count from videos where id = 'pub00000000'), '1/1', 'compteurs de likes et de commentaires');

select pg_temp.logout();
select is((select count(*)::int from comments where video_id = 'unl00000000'), 0, 'les commentaires ne révèlent pas une vidéo non répertoriée');

-- Alice
select pg_temp.login('00000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from videos where channel_id = '00000000-0000-0000-0000-00000000000a'), 3, 'Alice voit ses trois vidéos');
select throws_ok($$ update videos set view_count = 999 where id = 'pub00000000' $$, '42501', null, 'Alice ne gonfle pas ses vues');
select throws_ok($$ update videos set thumbnail_path = 'autre/x' where id = 'pub00000000' $$, '22023', null, 'une miniature doit appartenir à la vidéo');
select is((select count(*)::int from notifications), 3, 'Alice est notifiée de l''abonnement et des commentaires');
select is((select status::text from (select (create_upload('Test', 'mp4')).video_id) c join videos v on v.id = c.video_id), null, 'create_upload réserve un identifiant');
select throws_ok($$ select finalize_upload((select id from videos where title = 'Test')) $$, 'P0002', null, 'impossible de finaliser sans fichier');
select lives_ok($$ delete from comments where body = 'Bravo' $$, 'Alice modère ses commentaires');

-- Vues et suppression, côté serveur
reset role;
select is(record_view('pub00000000', 'k') || '/' || record_view('pub00000000', 'k'), 'true/false', 'une vue répétée ne compte qu''une fois');
delete from videos where id = 'pub00000000';
select is((select count(*)::int from video_jobs where kind = 'purge' and video_id = 'pub00000000'), 1, 'supprimer une vidéo planifie la purge des fichiers');

select * from finish();
rollback;
