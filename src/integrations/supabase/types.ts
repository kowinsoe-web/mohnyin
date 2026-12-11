export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_auto_reply_state: {
        Row: {
          id: boolean
          knowledge_version: number
          lease_token: string | null
          lease_until: string | null
          paused_reason: string | null
          retry_after: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          knowledge_version?: number
          lease_token?: string | null
          lease_until?: string | null
          paused_reason?: string | null
          retry_after?: string | null
        }
        Update: {
          id?: boolean
          knowledge_version?: number
          lease_token?: string | null
          lease_until?: string | null
          paused_reason?: string | null
          retry_after?: string | null
        }
        Relationships: []
      }
      ai_info: {
        Row: {
          category: string
          content: string
          created_at: string
          id: string
          is_visible: boolean
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          content: string
          created_at?: string
          id?: string
          is_visible?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_questions: {
        Row: {
          answer: string | null
          answered_at: string | null
          auto_attempted_at: string | null
          auto_attempts: number
          auto_knowledge_version: number
          auto_request_error: string | null
          auto_requested_at: string | null
          created_at: string
          device_id: string
          estate_guest_access_hash: string | null
          estate_listing_id: string | null
          guest_name: string
          id: string
          question: string
          status: string
          submitter_id: string | null
        }
        ComputedFields: never
        Insert: {
          answer?: string | null
          answered_at?: string | null
          auto_attempted_at?: string | null
          auto_attempts?: number
          auto_knowledge_version?: number
          auto_request_error?: string | null
          auto_requested_at?: string | null
          created_at?: string
          device_id: string
          estate_guest_access_hash?: string | null
          estate_listing_id?: string | null
          guest_name?: string
          id?: string
          question: string
          status?: string
          submitter_id?: string | null
        }
        Update: {
          answer?: string | null
          answered_at?: string | null
          auto_attempted_at?: string | null
          auto_attempts?: number
          auto_knowledge_version?: number
          auto_request_error?: string | null
          auto_requested_at?: string | null
          created_at?: string
          device_id?: string
          estate_guest_access_hash?: string | null
          estate_listing_id?: string | null
          guest_name?: string
          id?: string
          question?: string
          status?: string
          submitter_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_questions_estate_listing_id_fkey"
            columns: ["estate_listing_id"]
            isOneToOne: false
            referencedRelation: "estate_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      app_update_links: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          sort_order: number
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          title: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          sort_order?: number
          title?: string
          url?: string
        }
        Relationships: []
      }
      audios: {
        Row: {
          created_at: string
          id: string
          is_visible: boolean
          sort_order: number
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_visible?: boolean
          sort_order?: number
          title?: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          is_visible?: boolean
          sort_order?: number
          title?: string
          url?: string
        }
        Relationships: []
      }
      bus_chats: {
        Row: {
          created_at: string
          guest_hash: string
          id: string
          name: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guest_hash: string
          id?: string
          name: string
          post_id: string
        }
        Update: {
          created_at?: string
          guest_hash?: string
          id?: string
          name?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bus_chats_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "bus_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      bus_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          name: string
          parent_id: string | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
          post_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bus_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "bus_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bus_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "bus_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      bus_messages: {
        Row: {
          body: string
          chat_id: string
          created_at: string
          id: string
          sender: string
        }
        ComputedFields: never
        Insert: {
          body: string
          chat_id: string
          created_at?: string
          id?: string
          sender: string
        }
        Update: {
          body?: string
          chat_id?: string
          created_at?: string
          id?: string
          sender?: string
        }
        Relationships: [
          {
            foreignKeyName: "bus_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "bus_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      bus_posts: {
        Row: {
          body: string
          created_at: string
          depart_time: string
          id: string
          phone: string
          station: string
          viber: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          depart_time: string
          id?: string
          phone: string
          station: string
          viber?: string
        }
        Update: {
          body?: string
          created_at?: string
          depart_time?: string
          id?: string
          phone?: string
          station?: string
          viber?: string
        }
        Relationships: []
      }
      bus_receipts: {
        Row: {
          post_id: string
          receipt_hash: string
        }
        ComputedFields: never
        Insert: {
          post_id: string
          receipt_hash: string
        }
        Update: {
          post_id?: string
          receipt_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "bus_receipts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "bus_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      demu_schedules: {
        Row: {
          arrive_time: string | null
          city: string
          created_at: string
          depart_time: string | null
          fare_ordinary: number | null
          fare_upper: number | null
          id: string
          is_visible: boolean
          note: string | null
          route: string
          sort_order: number
          train_no: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arrive_time?: string | null
          city: string
          created_at?: string
          depart_time?: string | null
          fare_ordinary?: number | null
          fare_upper?: number | null
          id?: string
          is_visible?: boolean
          note?: string | null
          route?: string
          sort_order?: number
          train_no?: string
          updated_at?: string
        }
        Update: {
          arrive_time?: string | null
          city?: string
          created_at?: string
          depart_time?: string | null
          fare_ordinary?: number | null
          fare_upper?: number | null
          id?: string
          is_visible?: boolean
          note?: string | null
          route?: string
          sort_order?: number
          train_no?: string
          updated_at?: string
        }
        Relationships: []
      }
      estate_comments: {
        Row: {
          body: string
          created_at: string
          guest_name: string
          id: string
          listing_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          guest_name?: string
          id?: string
          listing_id: string
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          guest_name?: string
          id?: string
          listing_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estate_comments_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "estate_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      estate_listings: {
        Row: {
          area: string
          created_at: string
          description: string
          guest_access_hash: string | null
          guest_name: string
          id: string
          land_type: string
          length: string
          location: string
          phone: string
          price: number
          property_type: string
          status: string
          title: string
          updated_at: string
          user_id: string | null
          viber: string
          width: string
        }
        ComputedFields: never
        Insert: {
          area?: string
          created_at?: string
          description?: string
          guest_access_hash?: string | null
          guest_name?: string
          id?: string
          land_type?: string
          length?: string
          location?: string
          phone?: string
          price?: number
          property_type?: string
          status?: string
          title: string
          updated_at?: string
          user_id?: string | null
          viber?: string
          width?: string
        }
        Update: {
          area?: string
          created_at?: string
          description?: string
          guest_access_hash?: string | null
          guest_name?: string
          id?: string
          land_type?: string
          length?: string
          location?: string
          phone?: string
          price?: number
          property_type?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string | null
          viber?: string
          width?: string
        }
        Relationships: []
      }
      estate_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          inquiry_id: string
          sender: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          inquiry_id: string
          sender: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          inquiry_id?: string
          sender?: string
        }
        Relationships: [
          {
            foreignKeyName: "estate_messages_inquiry_id_fkey"
            columns: ["inquiry_id"]
            isOneToOne: false
            referencedRelation: "ai_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      law_section_comments: {
        Row: {
          author_name: string
          comment_text: string
          created_at: string
          id: string
          law_section_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          comment_text: string
          created_at?: string
          id?: string
          law_section_id: string
        }
        Update: {
          author_name?: string
          comment_text?: string
          created_at?: string
          id?: string
          law_section_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "law_section_comments_law_section_id_fkey"
            columns: ["law_section_id"]
            isOneToOne: false
            referencedRelation: "law_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      law_sections: {
        Row: {
          content: string
          created_at: string
          id: string
          is_active: boolean
          section_no: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_active?: boolean
          section_no: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          section_no?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      live_board_settings: {
        Row: {
          auto_enabled: boolean
          color: string
          id: number
          lead_minutes: number
          sound_url: string | null
          style: string
        }
        ComputedFields: never
        Insert: {
          auto_enabled?: boolean
          color?: string
          id?: number
          lead_minutes?: number
          sound_url?: string | null
          style?: string
        }
        Update: {
          auto_enabled?: boolean
          color?: string
          id?: number
          lead_minutes?: number
          sound_url?: string | null
          style?: string
        }
        Relationships: []
      }
      live_notices: {
        Row: {
          color: string
          created_at: string
          end_time: string | null
          id: string
          is_visible: boolean
          message: string
          sort_order: number
          sound_url: string | null
          start_time: string | null
          style: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          end_time?: string | null
          id?: string
          is_visible?: boolean
          message: string
          sort_order?: number
          sound_url?: string | null
          start_time?: string | null
          style?: string
        }
        Update: {
          color?: string
          created_at?: string
          end_time?: string | null
          id?: string
          is_visible?: boolean
          message?: string
          sort_order?: number
          sound_url?: string | null
          start_time?: string | null
          style?: string
        }
        Relationships: []
      }
      lottery_results: {
        Row: {
          content: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          id?: string
          updated_at?: string
        }
        Update: {
          content?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      marquees: {
        Row: {
          color: string
          created_at: string
          id: string
          is_visible: boolean
          position: string
          sort_order: number
          text: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          position?: string
          sort_order?: number
          text: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          position?: string
          sort_order?: number
          text?: string
        }
        Relationships: []
      }
      mobile_operator_codes: {
        Row: {
          category: string
          created_at: string
          id: string
          note: string | null
          operator: string
          sort_order: number
          ussd_code: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          note?: string | null
          operator: string
          sort_order?: number
          ussd_code: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          note?: string | null
          operator?: string
          sort_order?: number
          ussd_code?: string
        }
        Relationships: []
      }
      notice_letters: {
        Row: {
          body: string
          color: string
          created_at: string
          id: string
          is_visible: boolean
          sort_order: number
          style: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          color?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          sort_order?: number
          style?: string
          title?: string
          updated_at?: string
        }
        Update: {
          body?: string
          color?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          sort_order?: number
          style?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      notice_videos: {
        Row: {
          created_at: string
          end_time: string | null
          id: string
          is_visible: boolean
          sort_order: number
          start_time: string | null
          title: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_time?: string | null
          id?: string
          is_visible?: boolean
          sort_order?: number
          start_time?: string | null
          title?: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          end_time?: string | null
          id?: string
          is_visible?: boolean
          sort_order?: number
          start_time?: string | null
          title?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          audio_url: string | null
          created_at: string
          end_at: string | null
          id: string
          image_url: string | null
          is_visible: boolean
          message: string
          repeat_daily: boolean
          send_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          created_at?: string
          end_at?: string | null
          id?: string
          image_url?: string | null
          is_visible?: boolean
          message?: string
          repeat_daily?: boolean
          send_at?: string
          title?: string
          updated_at?: string
        }
        Update: {
          audio_url?: string | null
          created_at?: string
          end_at?: string | null
          id?: string
          image_url?: string | null
          is_visible?: boolean
          message?: string
          repeat_daily?: boolean
          send_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      page_banner: {
        Row: {
          audios: NonNullable<Json>
          id: number
          is_visible: boolean
          style: string
          text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audios?: NonNullable<Json>
          id?: number
          is_visible?: boolean
          style?: string
          text?: string
          updated_at?: string
        }
        Update: {
          audios?: NonNullable<Json>
          id?: number
          is_visible?: boolean
          style?: string
          text?: string
          updated_at?: string
        }
        Relationships: []
      }
      phone_contacts: {
        Row: {
          created_at: string
          id: string
          name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          phone: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          phone?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          body: string
          created_at: string
          facebook_label: string | null
          facebook_url: string | null
          id: string
          image_url: string | null
          is_pinned: boolean
          is_visible: boolean
          link_color: string | null
          tiktok_label: string | null
          tiktok_url: string | null
          title: string
          updated_at: string
          website_label: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          facebook_label?: string | null
          facebook_url?: string | null
          id?: string
          image_url?: string | null
          is_pinned?: boolean
          is_visible?: boolean
          link_color?: string | null
          tiktok_label?: string | null
          tiktok_url?: string | null
          title?: string
          updated_at?: string
          website_label?: string | null
          website_url?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          facebook_label?: string | null
          facebook_url?: string | null
          id?: string
          image_url?: string | null
          is_pinned?: boolean
          is_visible?: boolean
          link_color?: string | null
          tiktok_label?: string | null
          tiktok_url?: string | null
          title?: string
          updated_at?: string
          website_label?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: string
          note: string | null
          report_time: string
          station_name: string
          train_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          report_time?: string
          station_name: string
          train_name: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          report_time?: string
          station_name?: string
          train_name?: string
        }
        Relationships: []
      }
      route_news: {
        Row: {
          body: string
          color: string
          created_at: string
          id: string
          is_visible: boolean
          sort_order: number
          style: string
        }
        ComputedFields: never
        Insert: {
          body: string
          color?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          sort_order?: number
          style?: string
        }
        Update: {
          body?: string
          color?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          sort_order?: number
          style?: string
        }
        Relationships: []
      }
      sections: {
        Row: {
          id: string
          is_visible: boolean
          key: string
          label: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_visible?: boolean
          key: string
          label: string
          sort_order?: number
        }
        Update: {
          id?: string
          is_visible?: boolean
          key?: string
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      shopping_chats: {
        Row: {
          buyer_hash: string
          created_at: string
          id: string
          name: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_hash: string
          created_at?: string
          id?: string
          name: string
          post_id: string
        }
        Update: {
          buyer_hash?: string
          created_at?: string
          id?: string
          name?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_chats_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "shopping_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      shopping_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          name: string
          parent_id: string | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
          post_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "shopping_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shopping_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "shopping_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      shopping_messages: {
        Row: {
          body: string
          chat_id: string
          created_at: string
          id: string
          sender: string
        }
        ComputedFields: never
        Insert: {
          body: string
          chat_id: string
          created_at?: string
          id?: string
          sender: string
        }
        Update: {
          body?: string
          chat_id?: string
          created_at?: string
          id?: string
          sender?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "shopping_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      shopping_posts: {
        Row: {
          created_at: string
          description: string
          id: string
          image_path: string
          phone: string
          price: number
          viber: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: string
          image_path: string
          phone: string
          price: number
          viber?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          image_path?: string
          phone?: string
          price?: number
          viber?: string
        }
        Relationships: []
      }
      shopping_receipts: {
        Row: {
          post_id: string
          receipt_hash: string
        }
        ComputedFields: never
        Insert: {
          post_id: string
          receipt_hash: string
        }
        Update: {
          post_id?: string
          receipt_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopping_receipts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "shopping_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      splash_slides: {
        Row: {
          color: string
          created_at: string
          id: string
          image_url: string | null
          is_visible: boolean
          sort_order: number
          style: string
          subtext: string | null
          text: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_visible?: boolean
          sort_order?: number
          style?: string
          subtext?: string | null
          text?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_visible?: boolean
          sort_order?: number
          style?: string
          subtext?: string | null
          text?: string
        }
        Relationships: []
      }
      stations: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      suggestions: {
        Row: {
          author: string | null
          created_at: string
          id: string
          message: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          created_at?: string
          id?: string
          message: string
        }
        Update: {
          author?: string | null
          created_at?: string
          id?: string
          message?: string
        }
        Relationships: []
      }
      train_stops: {
        Row: {
          arrive_time: string | null
          created_at: string
          depart_time: string | null
          fare_ordinary: number | null
          fare_upper: number | null
          id: string
          note: string | null
          station_name: string
          stop_order: number
          stops: boolean
          train_id: string
        }
        ComputedFields: never
        Insert: {
          arrive_time?: string | null
          created_at?: string
          depart_time?: string | null
          fare_ordinary?: number | null
          fare_upper?: number | null
          id?: string
          note?: string | null
          station_name: string
          stop_order?: number
          stops?: boolean
          train_id: string
        }
        Update: {
          arrive_time?: string | null
          created_at?: string
          depart_time?: string | null
          fare_ordinary?: number | null
          fare_upper?: number | null
          id?: string
          note?: string | null
          station_name?: string
          stop_order?: number
          stops?: boolean
          train_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "train_stops_train_id_fkey"
            columns: ["train_id"]
            isOneToOne: false
            referencedRelation: "trains"
            referencedColumns: ["id"]
          },
        ]
      }
      trains: {
        Row: {
          created_at: string
          depart_time: string
          destination: string
          direction: string
          has_upper_class: boolean
          id: string
          is_visible: boolean
          name: string
          number: string
          origin: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          depart_time?: string
          destination: string
          direction?: string
          has_upper_class?: boolean
          id?: string
          is_visible?: boolean
          name: string
          number: string
          origin: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          depart_time?: string
          destination?: string
          direction?: string
          has_upper_class?: boolean
          id?: string
          is_visible?: boolean
          name?: string
          number?: string
          origin?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      travel_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          name: string
          parent_id: string | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
          post_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "travel_comments_parent_id_post_id_fkey"
            columns: ["parent_id", "post_id"]
            isOneToOne: false
            referencedRelation: "travel_comments"
            referencedColumns: ["id", "post_id"]
          },
          {
            foreignKeyName: "travel_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "travel_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      travel_posts: {
        Row: {
          category: string
          created_at: string
          description: string
          facebook_url: string
          id: string
          is_visible: boolean
          name: string
          phone: string
          town: string
          viber: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description: string
          facebook_url?: string
          id?: string
          is_visible?: boolean
          name: string
          phone: string
          town?: string
          viber?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          facebook_url?: string
          id?: string
          is_visible?: boolean
          name?: string
          phone?: string
          town?: string
          viber?: string
        }
        Relationships: []
      }
      update_news: {
        Row: {
          audio_url: string
          content: string
          created_at: string
          id: string
          is_visible: boolean
          sort_order: number
          title: string
          title_color: string
          updated_at: string
          website_url: string
        }
        ComputedFields: never
        Insert: {
          audio_url?: string
          content?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          sort_order?: number
          title: string
          title_color?: string
          updated_at?: string
          website_url?: string
        }
        Update: {
          audio_url?: string
          content?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          sort_order?: number
          title?: string
          title_color?: string
          updated_at?: string
          website_url?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      viewer_counter: {
        Row: {
          count: number
          id: number
        }
        ComputedFields: never
        Insert: {
          count?: number
          id?: number
        }
        Update: {
          count?: number
          id?: number
        }
        Relationships: []
      }
      voice_chats: {
        Row: {
          created_at: string
          guest_hash: string
          id: string
          name: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guest_hash: string
          id?: string
          name: string
          post_id: string
        }
        Update: {
          created_at?: string
          guest_hash?: string
          id?: string
          name?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_chats_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "voice_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          name: string
          parent_id: string | null
          post_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
          post_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "voice_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voice_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "voice_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_messages: {
        Row: {
          body: string
          chat_id: string
          created_at: string
          id: string
          sender: string
        }
        ComputedFields: never
        Insert: {
          body: string
          chat_id: string
          created_at?: string
          id?: string
          sender: string
        }
        Update: {
          body?: string
          chat_id?: string
          created_at?: string
          id?: string
          sender?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "voice_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      voice_posts: {
        Row: {
          body: string
          created_at: string
          id: string
          name: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          name: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          name?: string
          title?: string
        }
        Relationships: []
      }
      voice_receipts: {
        Row: {
          post_id: string
          receipt_hash: string
        }
        ComputedFields: never
        Insert: {
          post_id: string
          receipt_hash: string
        }
        Update: {
          post_id?: string
          receipt_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_receipts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: true
            referencedRelation: "voice_posts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acquire_ai_auto_reply: {
        Args: { p_token: string }
        Returns: {
          id: boolean
          knowledge_version: number
          lease_token: string | null
          lease_until: string | null
          paused_reason: string | null
          retry_after: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "ai_auto_reply_state"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      ai_auto_reply_candidates: {
        Args: { p_version: number }
        Returns: {
          answer: string | null
          answered_at: string | null
          auto_attempted_at: string | null
          auto_attempts: number
          auto_knowledge_version: number
          auto_request_error: string | null
          auto_requested_at: string | null
          created_at: string
          device_id: string
          estate_guest_access_hash: string | null
          estate_listing_id: string | null
          guest_name: string
          id: string
          question: string
          status: string
          submitter_id: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "ai_questions"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      bump_viewers: { Args: { _by?: number }; Returns: number }
      bus_history: { Args: { p_token: string }; Returns: Json }
      bus_publish: {
        Args: {
          p_body: string
          p_depart_time: string
          p_id: string
          p_phone: string
          p_station: string
          p_token: string
          p_viber: string
        }
        Returns: string
      }
      bus_send_message: {
        Args: { p_body: string; p_chat: string; p_token: string }
        Returns: string
      }
      bus_start_chat: {
        Args: {
          p_body: string
          p_name: string
          p_post: string
          p_token: string
        }
        Returns: string
      }
      estate_mobile_history: { Args: { p_token: string }; Returns: Json }
      estate_send_message: {
        Args: { p_body: string; p_inquiry: string; p_token: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      save_estate_ai_answer: {
        Args: { p_answer: string; p_question: string; p_revision: string }
        Returns: number
      }
      shopping_history: { Args: { p_token: string }; Returns: Json }
      shopping_publish: {
        Args: {
          p_description: string
          p_image_path: string
          p_phone: string
          p_price: number
          p_token: string
          p_viber: string
        }
        Returns: string
      }
      shopping_send_message: {
        Args: { p_body: string; p_chat: string; p_token: string }
        Returns: string
      }
      shopping_start_chat: {
        Args: {
          p_body: string
          p_name: string
          p_post: string
          p_token: string
        }
        Returns: string
      }
      voice_history: { Args: { p_token: string }; Returns: Json }
      voice_publish: {
        Args: {
          p_body: string
          p_name: string
          p_title: string
          p_token: string
        }
        Returns: string
      }
      voice_send_message: {
        Args: { p_body: string; p_chat: string; p_token: string }
        Returns: string
      }
      voice_start_chat: {
        Args: {
          p_body: string
          p_name: string
          p_post: string
          p_token: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
