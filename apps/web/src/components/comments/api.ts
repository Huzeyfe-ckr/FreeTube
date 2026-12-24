import type { Database } from '@freetube/shared';
import { supabaseBrowser } from '@/lib/supabase/client';

type Row = Database['public']['Functions']['list_comments']['Returns'][number];
export type Comment = Omit<Row, 'parent_id' | 'edited_at' | 'author_avatar_path'> & {
  parent_id: string | null;
  edited_at: string | null;
  author_avatar_path: string | null;
};
export type CommentSort = 'top' | 'recent';

export const COMMENT_PAGE = 20;

export async function listComments(
  videoId: string,
  options: { parentId?: string; sort?: CommentSort; offset?: number },
) {
  const { data, error } = await supabaseBrowser().rpc('list_comments', {
    p_video_id: videoId,
    p_parent_id: options.parentId,
    p_sort: options.sort,
    p_limit: COMMENT_PAGE,
    p_offset: options.offset,
  });
  if (error) throw error;
  return data as Comment[];
}

const MESSAGES: Record<string, string> = {
  comment_rate_limited: 'Tu commentes trop vite. Attends une minute.',
  comments_disabled: 'Les commentaires sont désactivés sur cette vidéo.',
};

export async function postComment(input: {
  videoId: string;
  authorId: string;
  parentId?: string;
  body: string;
}) {
  const { error } = await supabaseBrowser()
    .from('comments')
    .insert({
      video_id: input.videoId,
      author_id: input.authorId,
      parent_id: input.parentId ?? null,
      body: input.body,
    });
  if (error)
    throw new Error(MESSAGES[error.message] ?? "Le commentaire n'a pas été envoyé. Réessaie.");
}

export async function editComment(id: string, body: string) {
  const { error } = await supabaseBrowser().from('comments').update({ body }).eq('id', id);
  if (error) throw new Error("La modification n'a pas été enregistrée. Réessaie.");
}

export async function deleteComment(id: string) {
  const { error } = await supabaseBrowser().from('comments').delete().eq('id', id);
  if (error) throw new Error("Le commentaire n'a pas été supprimé. Réessaie.");
}

export async function likeComment(commentId: string, userId: string, liked: boolean) {
  const table = supabaseBrowser().from('comment_likes');
  const { error } = liked
    ? await table.insert({ comment_id: commentId, user_id: userId })
    : await table.delete().eq('comment_id', commentId).eq('user_id', userId);
  if (error) throw new Error("Ton j'aime n'a pas été enregistré. Réessaie.");
}
