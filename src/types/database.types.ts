export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3";
  };
  public: {
    Tables: {
      ai_plan_limits: {
        Row: {
          daily_questions: number | null;
          max_lists: number | null;
          monthly_exams: number | null;
          monthly_tokens: number;
          plan_type: string;
        };
        ComputedFields: never;
        Insert: {
          daily_questions?: number | null;
          max_lists?: number | null;
          monthly_exams?: number | null;
          monthly_tokens: number;
          plan_type: string;
        };
        Update: {
          daily_questions?: number | null;
          max_lists?: number | null;
          monthly_exams?: number | null;
          monthly_tokens?: number;
          plan_type?: string;
        };
        Relationships: [];
      };
      ai_chat_messages: {
        Row: {
          content: string;
          created_at: string;
          id: number;
          question_id: number;
          role: string;
          tokens: number | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          created_at?: string;
          id?: number;
          question_id: number;
          role: string;
          tokens?: number | null;
          user_id: string;
        };
        Update: {
          content?: string;
          created_at?: string;
          id?: number;
          question_id?: number;
          role?: string;
          tokens?: number | null;
          user_id?: string;
        };
        Relationships: [];
      };
      ai_chat_usage: {
        Row: {
          month: string;
          tokens_used: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          month: string;
          tokens_used?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          month?: string;
          tokens_used?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      coupons: {
        Row: {
          code: string;
          created_at: string;
          discount_type: string;
          discount_value: number;
          expires_at: string | null;
          id: string;
          is_active: boolean;
          max_per_user: number;
          max_redemptions: number | null;
          plans: string[] | null;
          starts_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          discount_type?: string;
          discount_value: number;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_per_user?: number;
          max_redemptions?: number | null;
          plans?: string[] | null;
          starts_at?: string | null;
        };
        Update: {
          code?: string;
          created_at?: string;
          discount_type?: string;
          discount_value?: number;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_per_user?: number;
          max_redemptions?: number | null;
          plans?: string[] | null;
          starts_at?: string | null;
        };
        Relationships: [];
      };
      essays: {
        Row: {
          criteria: Json | null;
          grading: string;
          created_at: string;
          description: string | null;
          id: number;
          institution: string | null;
          is_visible: boolean | null;
          origin: string | null;
          texts: string[] | null;
          title: string | null;
          type: string | null;
          year: number | null;
        };
        ComputedFields: never;
        Insert: {
          criteria?: Json | null;
          grading?: string;
          created_at?: string;
          description?: string | null;
          id?: number;
          institution?: string | null;
          is_visible?: boolean | null;
          origin?: string | null;
          texts?: string[] | null;
          title?: string | null;
          type?: string | null;
          year?: number | null;
        };
        Update: {
          criteria?: Json | null;
          grading?: string;
          created_at?: string;
          description?: string | null;
          id?: number;
          institution?: string | null;
          is_visible?: boolean | null;
          origin?: string | null;
          texts?: string[] | null;
          title?: string | null;
          type?: string | null;
          year?: number | null;
        };
        Relationships: [];
      };
      essays_images: {
        Row: {
          created_at: string;
          essay_id: number | null;
          id: number;
          img_name: string | null;
          public_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          essay_id?: number | null;
          id?: number;
          img_name?: string | null;
          public_url?: string | null;
        };
        Update: {
          created_at?: string;
          essay_id?: number | null;
          id?: number;
          img_name?: string | null;
          public_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "essays_images_essays_id_fkey";
            columns: ["essay_id"];
            isOneToOne: false;
            referencedRelation: "essays";
            referencedColumns: ["id"];
          },
        ];
      };
      essays_users: {
        Row: {
          corrected_at: string | null;
          model_feedback: Json | null;
          content: string | null;
          created_at: string;
          essay_id: number | null;
          id: number;
          is_private: string | null;
          model_answer: string | null;
          model_score: number | null;
          status: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          corrected_at?: string | null;
          model_feedback?: Json | null;
          content?: string | null;
          created_at?: string;
          essay_id?: number | null;
          id?: number;
          is_private?: string | null;
          model_answer?: string | null;
          model_score?: number | null;
          status?: string | null;
          user_id?: string | null;
        };
        Update: {
          corrected_at?: string | null;
          model_feedback?: Json | null;
          content?: string | null;
          created_at?: string;
          essay_id?: number | null;
          id?: number;
          is_private?: string | null;
          model_answer?: string | null;
          model_score?: number | null;
          status?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "essays_users_essay_id_fkey";
            columns: ["essay_id"];
            isOneToOne: false;
            referencedRelation: "essays";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "essays_users_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      exams: {
        Row: {
          created_at: string | null;
          duration_time: number | null;
          exam_series_id: string | null;
          has_essay: boolean | null;
          id: string;
          institution: string | null;
          is_private: boolean | null;
          is_reviewed: boolean;
          is_visible: boolean | null;
          options: string[] | null;
          stage: string | null;
          title: string;
          total_questions: number | null;
          type: string | null;
          year: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          duration_time?: number | null;
          exam_series_id?: string | null;
          has_essay?: boolean | null;
          id?: string;
          institution?: string | null;
          is_private?: boolean | null;
          is_reviewed?: boolean;
          is_visible?: boolean | null;
          options?: string[] | null;
          stage?: string | null;
          title: string;
          total_questions?: number | null;
          type?: string | null;
          year?: number | null;
        };
        Update: {
          created_at?: string | null;
          duration_time?: number | null;
          exam_series_id?: string | null;
          has_essay?: boolean | null;
          id?: string;
          institution?: string | null;
          is_private?: boolean | null;
          is_reviewed?: boolean;
          is_visible?: boolean | null;
          options?: string[] | null;
          stage?: string | null;
          title?: string;
          total_questions?: number | null;
          type?: string | null;
          year?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "exams_exam_series_id_fkey";
            columns: ["exam_series_id"];
            isOneToOne: false;
            referencedRelation: "exams_series";
            referencedColumns: ["id"];
          },
        ];
      };
      exams_answers: {
        Row: {
          answer: number | null;
          answer_text: string | null;
          created_at: string;
          duration_time: number | null;
          exam_attempt_id: string;
          id: number;
          is_answered: boolean | null;
          is_correct: boolean | null;
          model_answer: string | null;
          model_score: string | null;
          question_id: number;
          updated_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answer?: number | null;
          answer_text?: string | null;
          created_at?: string;
          duration_time?: number | null;
          exam_attempt_id: string;
          id?: number;
          is_answered?: boolean | null;
          is_correct?: boolean | null;
          model_answer?: string | null;
          model_score?: string | null;
          question_id: number;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          answer?: number | null;
          answer_text?: string | null;
          created_at?: string;
          duration_time?: number | null;
          exam_attempt_id?: string;
          id?: number;
          is_answered?: boolean | null;
          is_correct?: boolean | null;
          model_answer?: string | null;
          model_score?: string | null;
          question_id?: number;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exams_answers_exam_attempt_id_fkey";
            columns: ["exam_attempt_id"];
            isOneToOne: false;
            referencedRelation: "exams_attempts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exams_answers_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exams_answers_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions_without_user_list";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exams_answers_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "user_unanswered_questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exams_answers_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      exams_attempts: {
        Row: {
          accuracy: number;
          answered_questions: number;
          correct_answers: number;
          created_at: string;
          duration_time: number | null;
          exam_id: string | null;
          id: string;
          option: string | null;
          status: number | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          accuracy?: number;
          answered_questions?: number;
          correct_answers?: number;
          created_at?: string;
          duration_time?: number | null;
          exam_id?: string | null;
          id?: string;
          option?: string | null;
          status?: number | null;
          user_id?: string | null;
        };
        Update: {
          accuracy?: number;
          answered_questions?: number;
          correct_answers?: number;
          created_at?: string;
          duration_time?: number | null;
          exam_id?: string | null;
          id?: string;
          option?: string | null;
          status?: number | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "exams_attempts_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exams_attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      exams_questions: {
        Row: {
          created_at: string;
          exam_id: string | null;
          exam_question_number: number | null;
          id: string;
          question_id: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          exam_id?: string | null;
          exam_question_number?: number | null;
          id?: string;
          question_id?: number | null;
        };
        Update: {
          created_at?: string;
          exam_id?: string | null;
          exam_question_number?: number | null;
          id?: string;
          question_id?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "exams_questions_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exams_questions_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exams_questions_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions_without_user_list";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "exams_questions_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "user_unanswered_questions";
            referencedColumns: ["id"];
          },
        ];
      };
      exams_series: {
        Row: {
          created_at: string;
          has_essay: boolean | null;
          id: string;
          institution: string | null;
          is_visible: boolean | null;
          origin: string | null;
          stage: string | null;
          subjects: string[] | null;
          title: string | null;
          type: string | null;
          year: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          has_essay?: boolean | null;
          id?: string;
          institution?: string | null;
          is_visible?: boolean | null;
          origin?: string | null;
          stage?: string | null;
          subjects?: string[] | null;
          title?: string | null;
          type?: string | null;
          year?: number | null;
        };
        Update: {
          created_at?: string;
          has_essay?: boolean | null;
          id?: string;
          institution?: string | null;
          is_visible?: boolean | null;
          origin?: string | null;
          stage?: string | null;
          subjects?: string[] | null;
          title?: string | null;
          type?: string | null;
          year?: number | null;
        };
        Relationships: [];
      };
      lists: {
        Row: {
          created_at: string;
          icon: string | null;
          id: string;
          name: string | null;
          private: boolean;
          status: number | null;
          tag: string;
          updated_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          icon?: string | null;
          id?: string;
          name?: string | null;
          private?: boolean;
          status?: number | null;
          tag?: string;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          icon?: string | null;
          id?: string;
          name?: string | null;
          private?: boolean;
          status?: number | null;
          tag?: string;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lists_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      lists_answers: {
        Row: {
          answer: number | null;
          answer_text: string | null;
          created_at: string;
          id: number;
          is_answered: boolean | null;
          is_correct: boolean | null;
          list_id: string | null;
          model_answer: string | null;
          model_score: string | null;
          question_id: number | null;
          updated_at: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          answer?: number | null;
          answer_text?: string | null;
          created_at?: string;
          id?: number;
          is_answered?: boolean | null;
          is_correct?: boolean | null;
          list_id?: string | null;
          model_answer?: string | null;
          model_score?: string | null;
          question_id?: number | null;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Update: {
          answer?: number | null;
          answer_text?: string | null;
          created_at?: string;
          id?: number;
          is_answered?: boolean | null;
          is_correct?: boolean | null;
          list_id?: string | null;
          model_answer?: string | null;
          model_score?: string | null;
          question_id?: number | null;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "questions_list_list_id_fkey";
            columns: ["list_id"];
            isOneToOne: false;
            referencedRelation: "lists";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_list_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_list_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions_without_user_list";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_list_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "user_unanswered_questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_list_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_history: {
        Row: {
          created_at: string;
          event_type: string;
          id: string;
          mercado_pago_payment_id: number;
          payload: NonNullable<Json>;
          payment_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_type: string;
          id?: string;
          mercado_pago_payment_id: number;
          payload: NonNullable<Json>;
          payment_id: string;
          status: string;
        };
        Update: {
          created_at?: string;
          event_type?: string;
          id?: string;
          mercado_pago_payment_id?: number;
          payload?: NonNullable<Json>;
          payment_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payment_history_payment_id_fkey";
            columns: ["payment_id"];
            isOneToOne: false;
            referencedRelation: "payments";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          created_at: string;
          current_period_end: string | null;
          current_period_start: string | null;
          expires_at: string | null;
          external_reference: string | null;
          id: string;
          mercado_pago_payment_id: number;
          metadata: Json | null;
          paid_at: string | null;
          payment_method: string | null;
          plan: string;
          qr_code: string | null;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          expires_at?: string | null;
          external_reference?: string | null;
          id?: string;
          mercado_pago_payment_id: number;
          metadata?: Json | null;
          paid_at?: string | null;
          payment_method?: string | null;
          plan: string;
          qr_code?: string | null;
          status: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          expires_at?: string | null;
          external_reference?: string | null;
          id?: string;
          mercado_pago_payment_id?: number;
          metadata?: Json | null;
          paid_at?: string | null;
          payment_method?: string | null;
          plan?: string;
          qr_code?: string | null;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          alternatives: string[] | null;
          answer_explanation: string | null;
          category: string | null;
          content: string | null;
          correct_answer: number | null;
          created_at: string | null;
          difficulty: string | null;
          education_field: string | null;
          exam_board: string | null;
          exam_id: string | null;
          exam_question_number: number | null;
          id: number;
          institution: string | null;
          is_invalid: boolean | null;
          level: string | null;
          origin: string | null;
          position: string | null;
          statement: string | null;
          sub_category: string | null;
          subject: string | null;
          tags: string | null;
          title: string | null;
          type: string | null;
          updated_at: string | null;
          year: string | null;
        };
        ComputedFields: never;
        Insert: {
          alternatives?: string[] | null;
          answer_explanation?: string | null;
          category?: string | null;
          content?: string | null;
          correct_answer?: number | null;
          created_at?: string | null;
          difficulty?: string | null;
          education_field?: string | null;
          exam_board?: string | null;
          exam_id?: string | null;
          exam_question_number?: number | null;
          id?: number;
          institution?: string | null;
          is_invalid?: boolean | null;
          level?: string | null;
          origin?: string | null;
          position?: string | null;
          statement?: string | null;
          sub_category?: string | null;
          subject?: string | null;
          tags?: string | null;
          title?: string | null;
          type?: string | null;
          updated_at?: string | null;
          year?: string | null;
        };
        Update: {
          alternatives?: string[] | null;
          answer_explanation?: string | null;
          category?: string | null;
          content?: string | null;
          correct_answer?: number | null;
          created_at?: string | null;
          difficulty?: string | null;
          education_field?: string | null;
          exam_board?: string | null;
          exam_id?: string | null;
          exam_question_number?: number | null;
          id?: number;
          institution?: string | null;
          is_invalid?: boolean | null;
          level?: string | null;
          origin?: string | null;
          position?: string | null;
          statement?: string | null;
          sub_category?: string | null;
          subject?: string | null;
          tags?: string | null;
          title?: string | null;
          type?: string | null;
          updated_at?: string | null;
          year?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "questions_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
        ];
      };
      questions_answer: {
        Row: {
          answer: number | null;
          answer_text: string | null;
          created_at: string;
          id: number;
          is_answered: boolean;
          is_correct: boolean | null;
          model_answer: string | null;
          model_score: number | null;
          question_id: number;
          updated_at: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          answer?: number | null;
          answer_text?: string | null;
          created_at?: string;
          id?: number;
          is_answered?: boolean;
          is_correct?: boolean | null;
          model_answer?: string | null;
          model_score?: number | null;
          question_id: number;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Update: {
          answer?: number | null;
          answer_text?: string | null;
          created_at?: string;
          id?: number;
          is_answered?: boolean;
          is_correct?: boolean | null;
          model_answer?: string | null;
          model_score?: number | null;
          question_id?: number;
          updated_at?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "questions_answer_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_answer_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions_without_user_list";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_answer_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "user_unanswered_questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_answer_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      questions_comment_likes: {
        Row: {
          comment_id: string | null;
          created_at: string;
          id: number;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          comment_id?: string | null;
          created_at?: string;
          id?: number;
          user_id?: string | null;
        };
        Update: {
          comment_id?: string | null;
          created_at?: string;
          id?: number;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "question_comment_likes_comment_id_fkey";
            columns: ["comment_id"];
            isOneToOne: false;
            referencedRelation: "questions_comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_comment_likes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      questions_comments: {
        Row: {
          content: string;
          created_at: string;
          id: string;
          is_deleted: boolean;
          is_highlighted: boolean;
          parent_id: string | null;
          question_id: number;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          created_at?: string;
          id?: string;
          is_deleted?: boolean;
          is_highlighted?: boolean;
          parent_id?: string | null;
          question_id: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          content?: string;
          created_at?: string;
          id?: string;
          is_deleted?: boolean;
          is_highlighted?: boolean;
          parent_id?: string | null;
          question_id?: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "question_comments_parent_fk";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "questions_comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_comments_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_comments_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions_without_user_list";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_comments_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "user_unanswered_questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      questions_duplicate: {
        Row: {
          alternatives: string[] | null;
          answer_explanation: string | null;
          category: string | null;
          content: string | null;
          correct_answer: number | null;
          created_at: string | null;
          difficulty: string | null;
          exam_id: string | null;
          exam_question_number: number | null;
          id: number;
          institution: string | null;
          is_invalid: boolean | null;
          statement: string | null;
          sub_category: string | null;
          subject: string | null;
          tags: string | null;
          title: string | null;
          type: string | null;
          updated_at: string | null;
          year: string | null;
        };
        ComputedFields: never;
        Insert: {
          alternatives?: string[] | null;
          answer_explanation?: string | null;
          category?: string | null;
          content?: string | null;
          correct_answer?: number | null;
          created_at?: string | null;
          difficulty?: string | null;
          exam_id?: string | null;
          exam_question_number?: number | null;
          id?: number;
          institution?: string | null;
          is_invalid?: boolean | null;
          statement?: string | null;
          sub_category?: string | null;
          subject?: string | null;
          tags?: string | null;
          title?: string | null;
          type?: string | null;
          updated_at?: string | null;
          year?: string | null;
        };
        Update: {
          alternatives?: string[] | null;
          answer_explanation?: string | null;
          category?: string | null;
          content?: string | null;
          correct_answer?: number | null;
          created_at?: string | null;
          difficulty?: string | null;
          exam_id?: string | null;
          exam_question_number?: number | null;
          id?: number;
          institution?: string | null;
          is_invalid?: boolean | null;
          statement?: string | null;
          sub_category?: string | null;
          subject?: string | null;
          tags?: string | null;
          title?: string | null;
          type?: string | null;
          updated_at?: string | null;
          year?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "questions_duplicate_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
        ];
      };
      questions_images: {
        Row: {
          created_at: string;
          id: number;
          img_name: string | null;
          public_url: string | null;
          question_id: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: number;
          img_name?: string | null;
          public_url?: string | null;
          question_id?: number | null;
        };
        Update: {
          created_at?: string;
          id?: number;
          img_name?: string | null;
          public_url?: string | null;
          question_id?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "question_images_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_images_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions_without_user_list";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_images_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "user_unanswered_questions";
            referencedColumns: ["id"];
          },
        ];
      };
      user_daily_activity: {
        Row: {
          activity_date: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          activity_date?: string;
          user_id: string;
        };
        Update: {
          activity_date?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      xp_events: {
        Row: {
          amount: number;
          created_at: string;
          id: number;
          kind: string;
          meta: Json;
          ref: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          id?: number;
          kind: string;
          meta?: Json;
          ref: string;
          user_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: number;
          kind?: string;
          meta?: Json;
          ref?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      xp_rules: {
        Row: {
          key: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          key: string;
          value: number;
        };
        Update: {
          key?: string;
          value?: number;
        };
        Relationships: [];
      };
      usernames: {
        Row: {
          created_at: string;
          user_id: string;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          user_id?: string;
          username: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
          username?: string;
        };
        Relationships: [
          {
            foreignKeyName: "usernames_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      users: {
        Row: {
          avatar_url: string | null;
          banner_url: string | null;
          complete: boolean;
          created_at: string;
          description: string | null;
          id: string;
          username: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          banner_url?: string | null;
          complete?: boolean;
          created_at?: string;
          description?: string | null;
          id: string;
          username?: string | null;
        };
        Update: {
          avatar_url?: string | null;
          banner_url?: string | null;
          complete?: boolean;
          created_at?: string;
          description?: string | null;
          id?: string;
          username?: string | null;
        };
        Relationships: [];
      };
      users_filters: {
        Row: {
          created_at: string;
          filter: Json | null;
          id: number;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          filter?: Json | null;
          id?: number;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          filter?: Json | null;
          id?: number;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "filters_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_question_goals: {
        Row: {
          daily_goal: number | null;
          updated_at: string;
          user_id: string;
          weekly_goal: number | null;
        };
        ComputedFields: never;
        Insert: {
          daily_goal?: number | null;
          updated_at?: string;
          user_id: string;
          weekly_goal?: number | null;
        };
        Update: {
          daily_goal?: number | null;
          updated_at?: string;
          user_id?: string;
          weekly_goal?: number | null;
        };
        Relationships: [];
      };
      users_private: {
        Row: {
          cpf: string | null;
          created_at: string;
          email: string | null;
          full_name: string | null;
          id: string;
          is_email_verified: boolean | null;
          is_verified: boolean | null;
          plan_type: string | null;
          provider: string | null;
          role: string | null;
        };
        ComputedFields: never;
        Insert: {
          cpf?: string | null;
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id: string;
          is_email_verified?: boolean | null;
          is_verified?: boolean | null;
          plan_type?: string | null;
          provider?: string | null;
          role?: string | null;
        };
        Update: {
          cpf?: string | null;
          created_at?: string;
          email?: string | null;
          full_name?: string | null;
          id?: string;
          is_email_verified?: boolean | null;
          is_verified?: boolean | null;
          plan_type?: string | null;
          provider?: string | null;
          role?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "users_private_id_fkey";
            columns: ["id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      users_reports: {
        Row: {
          admin_notes: string | null;
          created_at: string;
          description: string | null;
          id: number;
          page_url: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          status: string;
          target_id: string | null;
          target_type: string | null;
          type: string;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          admin_notes?: string | null;
          created_at?: string;
          description?: string | null;
          id?: never;
          page_url?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
          target_id?: string | null;
          target_type?: string | null;
          type: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          admin_notes?: string | null;
          created_at?: string;
          description?: string | null;
          id?: never;
          page_url?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
          target_id?: string | null;
          target_type?: string | null;
          type?: string;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "users_reports_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "users_reports_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      questions_without_user_list: {
        Row: {
          alternatives: string[] | null;
          answer_explanation: string | null;
          category: string | null;
          content: string | null;
          correct_answer: number | null;
          created_at: string | null;
          difficulty: string | null;
          exam_id: string | null;
          exam_question_number: number | null;
          id: number | null;
          institution: string | null;
          is_invalid: boolean | null;
          origin: string | null;
          statement: string | null;
          sub_category: string | null;
          subject: string | null;
          tags: string | null;
          title: string | null;
          type: string | null;
          updated_at: string | null;
          year: string | null;
        };
        ComputedFields: never;
        Insert: {
          alternatives?: string[] | null;
          answer_explanation?: string | null;
          category?: string | null;
          content?: string | null;
          correct_answer?: number | null;
          created_at?: string | null;
          difficulty?: string | null;
          exam_id?: string | null;
          exam_question_number?: number | null;
          id?: number | null;
          institution?: string | null;
          is_invalid?: boolean | null;
          origin?: string | null;
          statement?: string | null;
          sub_category?: string | null;
          subject?: string | null;
          tags?: string | null;
          title?: string | null;
          type?: string | null;
          updated_at?: string | null;
          year?: string | null;
        };
        Update: {
          alternatives?: string[] | null;
          answer_explanation?: string | null;
          category?: string | null;
          content?: string | null;
          correct_answer?: number | null;
          created_at?: string | null;
          difficulty?: string | null;
          exam_id?: string | null;
          exam_question_number?: number | null;
          id?: number | null;
          institution?: string | null;
          is_invalid?: boolean | null;
          origin?: string | null;
          statement?: string | null;
          sub_category?: string | null;
          subject?: string | null;
          tags?: string | null;
          title?: string | null;
          type?: string | null;
          updated_at?: string | null;
          year?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "questions_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
        ];
      };
      user_daily_heatmap: {
        Row: {
          day: string | null;
          total_questions: number | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      user_unanswered_questions: {
        Row: {
          alternatives: string[] | null;
          answer_explanation: string | null;
          category: string | null;
          content: string | null;
          correct_answer: number | null;
          created_at: string | null;
          difficulty: string | null;
          exam_id: string | null;
          exam_question_number: number | null;
          id: number | null;
          institution: string | null;
          is_answered: boolean | null;
          is_correct: boolean | null;
          is_invalid: boolean | null;
          origin: string | null;
          statement: string | null;
          sub_category: string | null;
          subject: string | null;
          tags: string | null;
          title: string | null;
          type: string | null;
          updated_at: string | null;
          year: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "questions_exam_id_fkey";
            columns: ["exam_id"];
            isOneToOne: false;
            referencedRelation: "exams";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      admin_coupon_redemptions: {
        Args: { p_coupon_id: string };
        Returns: {
          avatar_url: string | null;
          created_at: string;
          discount_amount: number;
          email: string | null;
          final_amount: number;
          id: string;
          plan: string;
          status: string;
          user_id: string | null;
          username: string | null;
        }[];
      };
      admin_coupon_stats: {
        Args: never;
        Returns: {
          coupon_id: string;
          discount_total: number;
          pending: number;
          revenue_total: number;
          used: number;
        }[];
      };
      ai_chat_consume: {
        Args: { p_tokens: number; p_user_id: string };
        Returns: number;
      };
      ai_chat_current_month: { Args: never; Returns: string };
      ai_monthly_limit: { Args: { p_user_id: string }; Returns: number };
      ai_chat_usage_status: {
        Args: { p_user_id?: string };
        Returns: {
          monthly_limit: number;
          resets_at: string;
          used: number;
        }[];
      };
      exam_questions_stats: {
        Args: { p_exam_attempt_id: string };
        Returns: {
          accuracy: number;
          correct_questions: number;
          duration_time: number;
          incorrect_questions: number;
          total_questions: number;
        }[];
      };
      exam_questions_stats_by_category: {
        Args: { p_exam_attempt_id: string };
        Returns: {
          avg_duration_time: number;
          category: string;
          correct_questions: number;
          duration_time: number;
          incorrect_questions: number;
          subject: string;
          total_questions: number;
        }[];
      };
      exam_questions_stats_by_subject: {
        Args: { p_exam_attempt_id: string };
        Returns: {
          avg_duration_time: number;
          correct_questions: number;
          duration_time: number;
          incorrect_questions: number;
          subject: string;
          total_questions: number;
        }[];
      };
      get_exam_attempts: {
        Args: { p_limit?: number; p_offset?: number; p_user_id: string };
        Returns: {
          accuracy: number;
          answered_questions: number;
          correct_answers: number;
          created_at: string;
          duration_time: number;
          exam_id: string;
          id: string;
          institution: string;
          stage: string;
          status: string;
          title: string;
          total_questions: number;
          year: number;
        }[];
      };
      get_question_answer_statistics: {
        Args: { p_question_id: number };
        Returns: Json;
      };
      get_questions_comment_likes: {
        Args: { p_comment_ids: string[] };
        Returns: {
          comment_id: string;
          like_count: number;
          liked_by_me: boolean;
        }[];
      };
      question_comment_counts: {
        Args: { p_question_id: number };
        Returns: {
          comments: number;
          explanations: number;
        }[];
      };
      questions_stats: {
        Args: { p_from: string; p_granularity: string; p_to: string };
        Returns: {
          accuracy: number;
          correct_questions: number;
          incorrect_questions: number;
          label: string;
          total_questions: number;
        }[];
      };
      questions_stats_by_category_over_time: {
        Args: { p_from: string; p_granularity: string; p_to: string };
        Returns: {
          category: string;
          correct_questions: number;
          incorrect_questions: number;
          label: string;
          subject: string;
          total_questions: number;
        }[];
      };
      questions_stats_by_subject_over_time: {
        Args: { p_from: string; p_granularity: string; p_to: string };
        Returns: {
          correct_questions: number;
          incorrect_questions: number;
          label: string;
          subject: string;
          total_questions: number;
        }[];
      };
      questions_stats_over_time: {
        Args: { p_from: string; p_granularity: string; p_to: string };
        Returns: {
          accuracy: number;
          correct_questions: number;
          incorrect_questions: number;
          label: string;
          total_questions: number;
        }[];
      };
      update_exam_attempt_stats: {
        Args: { p_exam_attempt_id: string };
        Returns: undefined;
      };
      user_plan_usage: {
        Args: never;
        Returns: {
          exams_reset_at: string;
          exams_this_month: number;
          lists_count: number;
          max_lists: number | null;
          monthly_exams: number | null;
        }[];
      };
      user_question_progress: {
        Args: never;
        Returns: {
          daily_goal: number | null;
          daily_limit: number | null;
          limit_used: number;
          resets_at: string;
          today_count: number;
          week_count: number;
          weekly_goal: number | null;
        }[];
      };
      user_xp_summary: {
        Args: { p_after?: number };
        Returns: {
          daily_streak: number;
          gained: Json;
          last_event_id: number;
          total: number;
          week_xp: number;
        }[];
      };
      ranking: {
        Args: { p_limit?: number; p_period?: string };
        Returns: {
          avatar_url: string | null;
          is_me: boolean;
          next_update_in: number;
          pos: number;
          previous_pos: number | null;
          score: number;
          total_xp: number;
          user_id: string;
          username: string | null;
        }[];
      };
      user_activity_summary: {
        Args: { p_today: string };
        Returns: {
          best_streak: number;
          recent_days: string[];
          streak: number;
          total_questions: number;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
