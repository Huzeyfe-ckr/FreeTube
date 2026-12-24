
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "categories": {
                  Row: {
                    "label": string,"position": number,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "label": string,"position"?: number,"slug": string
                  }
                  Update: {
                    "label"?: string,"position"?: number,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"comment_likes": {
                  Row: {
                    "comment_id": string,"created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comment_id": string,"created_at"?: string,"user_id": string
                  }
                  Update: {
                    "comment_id"?: string,"created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comment_likes_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comment_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comment_likes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["channel_id"]
    }
                  ]
                },"comments": {
                  Row: {
                    "author_id": string,"body": string,"created_at": string,"edited_at": string | null,"id": string,"like_count": number,"parent_id": string | null,"reply_count": number,"video_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id": string,"body": string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"like_count"?: number,"parent_id"?: string | null,"reply_count"?: number,"video_id": string
                  }
                  Update: {
                    "author_id"?: string,"body"?: string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"like_count"?: number,"parent_id"?: string | null,"reply_count"?: number,"video_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["channel_id"]
    },{
      foreignKeyName: "comments_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "videos"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "actor_id": string,"comment_id": string | null,"created_at": string,"id": number,"read_at": string | null,"type": Database["public"]['Enums']["notification_type"],"user_id": string,"video_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id": string,"comment_id"?: string | null,"created_at"?: string,"id"?: never,"read_at"?: string | null,"type": Database["public"]['Enums']["notification_type"],"user_id": string,"video_id"?: string | null
                  }
                  Update: {
                    "actor_id"?: string,"comment_id"?: string | null,"created_at"?: string,"id"?: never,"read_at"?: string | null,"type"?: Database["public"]['Enums']["notification_type"],"user_id"?: string,"video_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["channel_id"]
    },{
      foreignKeyName: "notifications_comment_id_fkey"
      columns: ["comment_id"]
isOneToOne: false
      referencedRelation: "comments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["channel_id"]
    },{
      foreignKeyName: "notifications_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "videos"
      referencedColumns: ["id"]
    }
                  ]
                },"playlist_items": {
                  Row: {
                    "added_at": string,"playlist_id": string,"position": number,"video_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "added_at"?: string,"playlist_id": string,"position"?: never,"video_id": string
                  }
                  Update: {
                    "added_at"?: string,"playlist_id"?: string,"position"?: never,"video_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "playlist_items_playlist_id_fkey"
      columns: ["playlist_id"]
isOneToOne: false
      referencedRelation: "playlists"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "playlist_items_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "playlist_items_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "videos"
      referencedColumns: ["id"]
    }
                  ]
                },"playlists": {
                  Row: {
                    "created_at": string,"description": string,"id": string,"kind": Database["public"]['Enums']["playlist_kind"],"owner_id": string,"title": string,"updated_at": string,"visibility": Database["public"]['Enums']["visibility"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["playlist_kind"],"owner_id": string,"title": string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["visibility"]
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["playlist_kind"],"owner_id"?: string,"title"?: string,"updated_at"?: string,"visibility"?: Database["public"]['Enums']["visibility"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "playlists_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "playlists_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["channel_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"banner_path": string | null,"bio": string,"created_at": string,"display_name": string,"handle": string,"id": string,"subscriber_count": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"banner_path"?: string | null,"bio"?: string,"created_at"?: string,"display_name": string,"handle": string,"id": string,"subscriber_count"?: number,"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"banner_path"?: string | null,"bio"?: string,"created_at"?: string,"display_name"?: string,"handle"?: string,"id"?: string,"subscriber_count"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"subscriptions": {
                  Row: {
                    "channel_id": string,"created_at": string,"subscriber_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel_id": string,"created_at"?: string,"subscriber_id": string
                  }
                  Update: {
                    "channel_id"?: string,"created_at"?: string,"subscriber_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_channel_id_fkey"
      columns: ["channel_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_channel_id_fkey"
      columns: ["channel_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["channel_id"]
    },{
      foreignKeyName: "subscriptions_subscriber_id_fkey"
      columns: ["subscriber_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_subscriber_id_fkey"
      columns: ["subscriber_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["channel_id"]
    }
                  ]
                },"video_jobs": {
                  Row: {
                    "attempts": number,"created_at": string,"finished_at": string | null,"id": number,"kind": Database["public"]['Enums']["job_kind"],"last_error": string | null,"locked_by": string | null,"locked_until": string | null,"max_attempts": number,"payload": NonNullable<Json>,"run_after": string,"status": Database["public"]['Enums']["job_status"],"video_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"created_at"?: string,"finished_at"?: string | null,"id"?: never,"kind": Database["public"]['Enums']["job_kind"],"last_error"?: string | null,"locked_by"?: string | null,"locked_until"?: string | null,"max_attempts"?: number,"payload"?: NonNullable<Json>,"run_after"?: string,"status"?: Database["public"]['Enums']["job_status"],"video_id": string
                  }
                  Update: {
                    "attempts"?: number,"created_at"?: string,"finished_at"?: string | null,"id"?: never,"kind"?: Database["public"]['Enums']["job_kind"],"last_error"?: string | null,"locked_by"?: string | null,"locked_until"?: string | null,"max_attempts"?: number,"payload"?: NonNullable<Json>,"run_after"?: string,"status"?: Database["public"]['Enums']["job_status"],"video_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"video_reactions": {
                  Row: {
                    "created_at": string,"user_id": string,"value": number,"video_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string,"value": number,"video_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string,"value"?: number,"video_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "video_reactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "video_reactions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["channel_id"]
    },{
      foreignKeyName: "video_reactions_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "video_reactions_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "videos"
      referencedColumns: ["id"]
    }
                  ]
                },"video_views": {
                  Row: {
                    "created_at": string,"id": number,"time_bucket": number,"video_id": string,"viewer_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"time_bucket": number,"video_id": string,"viewer_key": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"time_bucket"?: number,"video_id"?: string,"viewer_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "video_views_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "video_views_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "videos"
      referencedColumns: ["id"]
    }
                  ]
                },"videos": {
                  Row: {
                    "category_slug": string,"channel_id": string,"comment_count": number,"comments_enabled": boolean,"created_at": string,"description": string,"dislike_count": number,"duration_seconds": number | null,"error_message": string | null,"height": number | null,"id": string,"like_count": number,"media_prefix": string | null,"preview_path": string | null,"processing_progress": number,"published_at": string | null,"renditions": NonNullable<Json>,"search": unknown,"source_path": string | null,"status": Database["public"]['Enums']["video_status"],"storyboard": Json | null,"tags": (string)[],"thumbnail_candidates": (string)[],"thumbnail_path": string | null,"title": string,"updated_at": string,"view_count": number,"visibility": Database["public"]['Enums']["visibility"],"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category_slug"?: string,"channel_id": string,"comment_count"?: number,"comments_enabled"?: boolean,"created_at"?: string,"description"?: string,"dislike_count"?: number,"duration_seconds"?: number | null,"error_message"?: string | null,"height"?: number | null,"id"?: string,"like_count"?: number,"media_prefix"?: string | null,"preview_path"?: string | null,"processing_progress"?: number,"published_at"?: string | null,"renditions"?: NonNullable<Json>,"search"?: never,"source_path"?: string | null,"status"?: Database["public"]['Enums']["video_status"],"storyboard"?: Json | null,"tags"?: (string)[],"thumbnail_candidates"?: (string)[],"thumbnail_path"?: string | null,"title": string,"updated_at"?: string,"view_count"?: number,"visibility"?: Database["public"]['Enums']["visibility"],"width"?: number | null
                  }
                  Update: {
                    "category_slug"?: string,"channel_id"?: string,"comment_count"?: number,"comments_enabled"?: boolean,"created_at"?: string,"description"?: string,"dislike_count"?: number,"duration_seconds"?: number | null,"error_message"?: string | null,"height"?: number | null,"id"?: string,"like_count"?: number,"media_prefix"?: string | null,"preview_path"?: string | null,"processing_progress"?: number,"published_at"?: string | null,"renditions"?: NonNullable<Json>,"search"?: never,"source_path"?: string | null,"status"?: Database["public"]['Enums']["video_status"],"storyboard"?: Json | null,"tags"?: (string)[],"thumbnail_candidates"?: (string)[],"thumbnail_path"?: string | null,"title"?: string,"updated_at"?: string,"view_count"?: number,"visibility"?: Database["public"]['Enums']["visibility"],"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "videos_category_slug_fkey"
      columns: ["category_slug"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "videos_channel_id_fkey"
      columns: ["channel_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "videos_channel_id_fkey"
      columns: ["channel_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["channel_id"]
    }
                  ]
                },"watch_history": {
                  Row: {
                    "progress_seconds": number,"user_id": string,"video_id": string,"watched_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "progress_seconds"?: number,"user_id": string,"video_id": string,"watched_at"?: string
                  }
                  Update: {
                    "progress_seconds"?: number,"user_id"?: string,"video_id"?: string,"watched_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "watch_history_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "watch_history_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["channel_id"]
    },{
      foreignKeyName: "watch_history_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "video_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "watch_history_video_id_fkey"
      columns: ["video_id"]
isOneToOne: false
      referencedRelation: "videos"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "video_cards": {
                  Row: {
                    "category_slug": string,"channel_avatar_path": string | null,"channel_handle": string,"channel_id": string,"channel_name": string,"duration_seconds": number | null,"id": string,"like_count": number,"preview_path": string | null,"published_at": string | null,"tags": (string)[],"thumbnail_path": string | null,"title": string,"view_count": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "videos_category_slug_fkey"
      columns: ["category_slug"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["slug"]
    }
                  ]
                }
          }
          Functions: {
            "claim_video_job":
{ Args: { "p_lease_seconds"?: number,"p_worker": string }; Returns: {
              "attempts": number,
"created_at": string,
"finished_at": string | null,
"id": number,
"kind": Database["public"]['Enums']["job_kind"],
"last_error": string | null,
"locked_by": string | null,
"locked_until": string | null,
"max_attempts": number,
"payload": NonNullable<Json>,
"run_after": string,
"status": Database["public"]['Enums']["job_status"],
"video_id": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "video_jobs"
        isOneToOne: false
        isSetofReturn: true
      } },
"complete_video_job":
{ Args: { "p_job_id": number,"p_result"?: Json,"p_worker": string }; Returns: boolean
                           },
"create_upload":
{ Args: { "p_extension": string,"p_title": string }; Returns: {
              "source_path": string,"video_id": string
            }[]
                           },
"delete_abandoned_uploads":
{ Args: { "p_older_than"?: string }; Returns: number
                           },
"f_unaccent":
{ Args: { "value": string }; Returns: string
                           },
"fail_video_job":
{ Args: { "p_error": string,"p_job_id": number,"p_retry"?: boolean,"p_user_message": string,"p_worker": string }; Returns: string
                           },
"feed_latest":
{ Args: { "p_before"?: string,"p_before_id"?: string,"p_category"?: string,"p_channel_id"?: string,"p_limit"?: number }; Returns: {
              "category_slug": string,
"channel_avatar_path": string | null,
"channel_handle": string,
"channel_id": string,
"channel_name": string,
"duration_seconds": number | null,
"id": string,
"like_count": number,
"preview_path": string | null,
"published_at": string | null,
"tags": (string)[],
"thumbnail_path": string | null,
"title": string,
"view_count": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "video_cards"
        isOneToOne: false
        isSetofReturn: true
      } },
"feed_subscriptions":
{ Args: { "p_before"?: string,"p_before_id"?: string,"p_limit"?: number }; Returns: {
              "category_slug": string,
"channel_avatar_path": string | null,
"channel_handle": string,
"channel_id": string,
"channel_name": string,
"duration_seconds": number | null,
"id": string,
"like_count": number,
"preview_path": string | null,
"published_at": string | null,
"tags": (string)[],
"thumbnail_path": string | null,
"title": string,
"view_count": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "video_cards"
        isOneToOne: false
        isSetofReturn: true
      } },
"feed_trending":
{ Args: { "p_category"?: string,"p_limit"?: number }; Returns: {
              "category_slug": string,
"channel_avatar_path": string | null,
"channel_handle": string,
"channel_id": string,
"channel_name": string,
"duration_seconds": number | null,
"id": string,
"like_count": number,
"preview_path": string | null,
"published_at": string | null,
"tags": (string)[],
"thumbnail_path": string | null,
"title": string,
"view_count": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "video_cards"
        isOneToOne: false
        isSetofReturn: true
      } },
"finalize_upload":
{ Args: { "p_video_id": string }; Returns: undefined
                           },
"get_video":
{ Args: { "p_video_id": string }; Returns: Json
                           },
"heartbeat_video_job":
{ Args: { "p_job_id": number,"p_lease_seconds"?: number,"p_progress"?: number,"p_worker": string }; Returns: boolean
                           },
"list_comments":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_parent_id"?: string,"p_sort"?: string,"p_video_id": string }; Returns: {
              "author_avatar_path": string,"author_handle": string,"author_id": string,"author_name": string,"body": string,"created_at": string,"edited_at": string,"id": string,"like_count": number,"liked": boolean,"parent_id": string,"reply_count": number
            }[]
                           },
"react":
{ Args: { "p_value": number,"p_video_id": string }; Returns: undefined
                           },
"record_view":
{ Args: { "p_video_id": string,"p_viewer_key": string }; Returns: boolean
                           },
"related_videos":
{ Args: { "p_limit"?: number,"p_video_id": string }; Returns: {
              "category_slug": string,
"channel_avatar_path": string | null,
"channel_handle": string,
"channel_id": string,
"channel_name": string,
"duration_seconds": number | null,
"id": string,
"like_count": number,
"preview_path": string | null,
"published_at": string | null,
"tags": (string)[],
"thumbnail_path": string | null,
"title": string,
"view_count": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "video_cards"
        isOneToOne: false
        isSetofReturn: true
      } },
"release_video_job":
{ Args: { "p_job_id": number,"p_worker": string }; Returns: undefined
                           },
"save_progress":
{ Args: { "p_seconds": number,"p_video_id": string }; Returns: undefined
                           },
"search_channels":
{ Args: { "p_limit"?: number,"p_query": string }; Returns: {
              "avatar_path": string | null,
"banner_path": string | null,
"bio": string,
"created_at": string,
"display_name": string,
"handle": string,
"id": string,
"subscriber_count": number,
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "profiles"
        isOneToOne: false
        isSetofReturn: true
      } },
"search_videos":
{ Args: { "p_duration"?: string,"p_limit"?: number,"p_offset"?: number,"p_query": string,"p_since"?: string,"p_sort"?: string }; Returns: {
              "category_slug": string,
"channel_avatar_path": string | null,
"channel_handle": string,
"channel_id": string,
"channel_name": string,
"duration_seconds": number | null,
"id": string,
"like_count": number,
"preview_path": string | null,
"published_at": string | null,
"tags": (string)[],
"thumbnail_path": string | null,
"title": string,
"view_count": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "video_cards"
        isOneToOne: false
        isSetofReturn: true
      } },
"short_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"studio_overview":
{ Args: { "p_days"?: number,"p_video_id"?: string }; Returns: Json
                           },
"video_search_vector":
{ Args: { "description": string,"tags": (string)[],"title": string }; Returns: unknown
                           }
          }
          Enums: {
            "job_kind": "transcode"|"purge","job_status": "pending"|"running"|"done"|"failed","notification_type": "new_video"|"comment"|"reply"|"subscriber","playlist_kind": "custom"|"watch_later","video_status": "uploading"|"queued"|"processing"|"ready"|"failed","visibility": "public"|"unlisted"|"private"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "job_kind": ["transcode", "purge"],"job_status": ["pending", "running", "done", "failed"],"notification_type": ["new_video", "comment", "reply", "subscriber"],"playlist_kind": ["custom", "watch_later"],"video_status": ["uploading", "queued", "processing", "ready", "failed"],"visibility": ["public", "unlisted", "private"]
          }
        }
} as const
