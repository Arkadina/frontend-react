export type QuestionCommentType = {
  id: string;
  question_id: number;
  user_id: string | null;
  parent_id: string | null;
  content: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  avatar_url?: string | null;
  username?: string | null;
  likes?: QuestionCommentLikeType[];
  is_highlighted?: boolean;
};

export type QuestionCommentLikeType = {
  created_at: string;
  user_id: string;
  comment_id: string;
};

export type QuestionCommentWithReplyType = QuestionCommentType & {
  replies?: QuestionCommentType[];
};
