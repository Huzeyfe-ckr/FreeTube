'use client';

import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Avatar } from '@/components/avatar';
import { useViewer } from '@/components/providers';
import { Button } from '@/components/ui/button';
import { cx } from '@/lib/cx';
import { formatNumber } from '@/lib/format';
import { useRequireViewer } from '@/lib/use-require-viewer';
import { COMMENT_PAGE, listComments, postComment, type CommentSort } from './api';
import { CommentForm } from './comment-form';
import { CommentItem } from './comment-item';

type CommentsProps = { videoId: string; ownerId: string; count: number; enabled: boolean };

export function Comments({ videoId, ownerId, count, enabled }: CommentsProps) {
  const viewer = useViewer();
  const requireViewer = useRequireViewer();
  const queryClient = useQueryClient();
  const [sort, setSort] = useState<CommentSort>('top');

  const query = useInfiniteQuery({
    queryKey: ['comments', videoId, 'threads', sort],
    queryFn: ({ pageParam }) => listComments(videoId, { sort, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) =>
      last.length < COMMENT_PAGE ? undefined : pages.flat().length,
    enabled,
  });
  // Un nouveau commentaire décale les pages : on retire les doublons.
  const comments = [...new Map(query.data?.pages.flat().map((c) => [c.id, c])).values()];

  if (!enabled) {
    return (
      <p className="rounded-xl bg-raised p-4 text-muted">
        Les commentaires sont désactivés sur cette vidéo.
      </p>
    );
  }

  return (
    <section aria-label="Commentaires">
      <div className="mb-6 flex items-center gap-6">
        <h2 className="text-xl font-bold">
          {count === 0
            ? 'Commentaires'
            : `${formatNumber(count)} ${count === 1 ? 'commentaire' : 'commentaires'}`}
        </h2>
        <div className="flex gap-2 text-sm" role="group" aria-label="Trier les commentaires">
          {(['top', 'recent'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={sort === value}
              onClick={() => setSort(value)}
              className={cx(
                'rounded-lg px-3 py-1.5 font-medium',
                sort === value ? 'bg-ink text-canvas' : 'bg-raised hover:bg-line',
              )}
            >
              {value === 'top' ? 'Populaires' : 'Récents'}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-8 flex gap-4">
        {viewer ? (
          <>
            <Avatar name={viewer.display_name} path={viewer.avatar_path} className="size-10" />
            <CommentForm
              label="Ajouter un commentaire"
              submit="Commenter"
              onSubmit={async (body) => {
                await postComment({ videoId, authorId: viewer.id, body });
                setSort('recent'); // Pour que l'auteur voie son commentaire en premier.
                await queryClient.invalidateQueries({ queryKey: ['comments', videoId] });
              }}
            />
          </>
        ) : (
          <Button
            variant="outline"
            className="w-full !justify-start !font-normal !text-muted"
            onClick={() => requireViewer(() => {})}
          >
            Connecte-toi pour commenter
          </Button>
        )}
      </div>

      {query.isPending && <p className="text-muted">Chargement des commentaires…</p>}
      {query.isError && (
        <p className="flex items-center gap-3 text-muted">
          Les commentaires n&apos;ont pas pu se charger.
          <Button size="sm" onClick={() => void query.refetch()}>
            Réessayer
          </Button>
        </p>
      )}
      {query.isSuccess && comments.length === 0 && (
        <p className="text-muted">Personne n&apos;a encore commenté. Lance la discussion.</p>
      )}
      <div className="space-y-6">
        {comments.map((comment) => (
          <CommentItem key={comment.id} comment={comment} videoId={videoId} ownerId={ownerId} />
        ))}
      </div>
      {query.hasNextPage && (
        <Button
          className="mt-6"
          loading={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          Afficher plus de commentaires
        </Button>
      )}
    </section>
  );
}
