'use client';

import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, MoreHorizontal, Pencil, ThumbsUp, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { Avatar } from '@/components/avatar';
import { useViewer } from '@/components/providers';
import { Button } from '@/components/ui/button';
import { Menu, MenuItem } from '@/components/ui/menu';
import { RichText } from '@/components/video/rich-text';
import { TimeAgo } from '@/components/video/video-card';
import { cx } from '@/lib/cx';
import { formatCompact } from '@/lib/format';
import { channelPath } from '@/lib/urls';
import { useRequireViewer } from '@/lib/use-require-viewer';
import {
  COMMENT_PAGE,
  deleteComment,
  editComment,
  likeComment,
  listComments,
  postComment,
  type Comment,
} from './api';
import { CommentForm } from './comment-form';

type CommentItemProps = { comment: Comment; videoId: string; ownerId: string };

export function CommentItem({ comment, videoId, ownerId }: CommentItemProps) {
  const viewer = useViewer();
  const requireViewer = useRequireViewer();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<'read' | 'edit' | 'reply'>('read');
  const [liked, setLiked] = useState(comment.liked);
  const [showReplies, setShowReplies] = useState(false);

  const likes = comment.like_count + Number(liked) - Number(comment.liked);
  const isAuthor = viewer?.id === comment.author_id;
  const canDelete = isAuthor || viewer?.id === ownerId;
  const reload = () => queryClient.invalidateQueries({ queryKey: ['comments', videoId] });

  const toggleLike = () =>
    requireViewer(async ({ id }) => {
      setLiked(!liked);
      try {
        await likeComment(comment.id, id, !liked);
      } catch (error) {
        setLiked(liked);
        toast.error((error as Error).message);
      }
    });

  return (
    <article className="flex gap-4">
      <Link href={channelPath(comment.author_handle)} tabIndex={-1} aria-hidden="true">
        <Avatar
          name={comment.author_name}
          path={comment.author_avatar_path}
          className={comment.parent_id ? 'size-6 text-xs' : 'size-10'}
        />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-xs">
          <Link
            href={channelPath(comment.author_handle)}
            className={cx(
              'text-[0.8125rem] font-medium',
              comment.author_id === ownerId && 'rounded-full bg-accent px-2 text-accent-ink',
            )}
          >
            @{comment.author_handle}
          </Link>
          <span className="text-muted">
            <TimeAgo iso={comment.created_at} />
            {comment.edited_at && ' (modifié)'}
          </span>
        </p>

        {mode === 'edit' ? (
          <div className="mt-2">
            <CommentForm
              label="Modifier le commentaire"
              submit="Enregistrer"
              initial={comment.body}
              autoFocus
              onCancel={() => setMode('read')}
              onSubmit={async (body) => {
                await editComment(comment.id, body);
                setMode('read');
                await reload();
              }}
            />
          </div>
        ) : (
          <p className="mt-1 text-sm break-words whitespace-pre-line">
            <RichText text={comment.body} />
          </p>
        )}

        <div className="mt-1 -ml-2 flex items-center">
          <Button
            size="sm"
            variant="ghost"
            className="!px-2"
            onClick={toggleLike}
            aria-pressed={liked}
            aria-label={`J'aime ce commentaire, ${likes}`}
          >
            <ThumbsUp className={cx('size-4', liked && 'fill-accent')} aria-hidden="true" />
            {likes > 0 && <span className="tabular-nums">{formatCompact(likes)}</span>}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="!text-xs"
            onClick={() => requireViewer(() => setMode('reply'))}
          >
            Répondre
          </Button>
          {canDelete && (
            <Menu
              align="start"
              className="!min-w-40"
              trigger={
                <button
                  type="button"
                  className="rounded-full p-1.5 hover:bg-raised"
                  aria-label="Actions du commentaire"
                >
                  <MoreHorizontal className="size-4.5" aria-hidden="true" />
                </button>
              }
            >
              {isAuthor && (
                <MenuItem onSelect={() => setMode('edit')}>
                  <Pencil className="size-4" aria-hidden="true" /> Modifier
                </MenuItem>
              )}
              <MenuItem
                className="text-danger"
                onSelect={async () => {
                  try {
                    await deleteComment(comment.id);
                    await reload();
                    toast.success('Commentaire supprimé');
                  } catch (error) {
                    toast.error((error as Error).message);
                  }
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" /> Supprimer
              </MenuItem>
            </Menu>
          )}
        </div>

        {mode === 'reply' && viewer && (
          <div className="mt-2">
            <CommentForm
              label={`Répondre à ${comment.author_name}`}
              submit="Répondre"
              autoFocus
              onCancel={() => setMode('read')}
              onSubmit={async (body) => {
                await postComment({ videoId, authorId: viewer.id, parentId: comment.id, body });
                setMode('read');
                setShowReplies(true);
                await reload();
              }}
            />
          </div>
        )}

        {!comment.parent_id && comment.reply_count > 0 && (
          <Button
            size="sm"
            variant="ghost"
            className="-ml-3 text-link hover:!bg-pastel-lilac"
            aria-expanded={showReplies}
            onClick={() => setShowReplies(!showReplies)}
          >
            <ChevronDown
              className={cx('size-4 transition-transform', showReplies && 'rotate-180')}
              aria-hidden="true"
            />
            {comment.reply_count} {comment.reply_count === 1 ? 'réponse' : 'réponses'}
          </Button>
        )}
        {showReplies && <Replies parentId={comment.id} videoId={videoId} ownerId={ownerId} />}
      </div>
    </article>
  );
}

function Replies({
  parentId,
  videoId,
  ownerId,
}: {
  parentId: string;
  videoId: string;
  ownerId: string;
}) {
  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['comments', videoId, 'replies', parentId],
    queryFn: ({ pageParam }) => listComments(videoId, { parentId, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) =>
      last.length < COMMENT_PAGE ? undefined : pages.flat().length,
  });
  return (
    <div className="mt-3 space-y-4">
      {data?.pages.flat().map((reply) => (
        <CommentItem key={reply.id} comment={reply} videoId={videoId} ownerId={ownerId} />
      ))}
      {hasNextPage && (
        <Button
          size="sm"
          variant="ghost"
          loading={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          Plus de réponses
        </Button>
      )}
    </div>
  );
}
