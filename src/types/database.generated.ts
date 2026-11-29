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
      audit_logs: {
        Row: {
          action: string
          actor_kind: string
          actor_profile_id: string | null
          change_details: Json
          entity_id: string
          entity_type: string
          id: string
          occurred_at: string
          operation_id: string
          operator_reference: string | null
          reason: string | null
        }
        Insert: {
          action: string
          actor_kind: string
          actor_profile_id?: string | null
          change_details: Json
          entity_id: string
          entity_type: string
          id?: string
          occurred_at?: string
          operation_id?: string
          operator_reference?: string | null
          reason?: string | null
        }
        Update: {
          action?: string
          actor_kind?: string
          actor_profile_id?: string | null
          change_details?: Json
          entity_id?: string
          entity_type?: string
          id?: string
          occurred_at?: string
          operation_id?: string
          operator_reference?: string | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      church_settings: {
        Row: {
          address: string
          church_name: string
          id: boolean
          pastor: string
          updated_at: string
        }
        Insert: {
          address: string
          church_name: string
          id?: boolean
          pastor?: string
          updated_at?: string
        }
        Update: {
          address?: string
          church_name?: string
          id?: boolean
          pastor?: string
          updated_at?: string
        }
        Relationships: []
      }
      giving_records: {
        Row: {
          amount: number
          created_at: string
          giving_date: string
          giving_method: string | null
          giving_type: string
          id: string
          member_id: string | null
          service_id: string | null
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          giving_date: string
          giving_method?: string | null
          giving_type: string
          id: string
          member_id?: string | null
          service_id?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          giving_date?: string
          giving_method?: string | null
          giving_type?: string
          id?: string
          member_id?: string | null
          service_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "giving_records_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "giving_records_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      member_categories: {
        Row: {
          code: string
          display_name: string
        }
        Insert: {
          code: string
          display_name: string
        }
        Update: {
          code?: string
          display_name?: string
        }
        Relationships: []
      }
      members: {
        Row: {
          added_on: string
          address: string | null
          category_code: string
          contact_number: string | null
          created_at: string
          full_name: string
          id: string
          status: string
          updated_at: string
        }
        Insert: {
          added_on?: string
          address?: string | null
          category_code: string
          contact_number?: string | null
          created_at?: string
          full_name: string
          id?: string
          status?: string
          updated_at?: string
        }
        Update: {
          added_on?: string
          address?: string | null
          category_code?: string
          contact_number?: string | null
          created_at?: string
          full_name?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "members_category_code_fkey"
            columns: ["category_code"]
            isOneToOne: false
            referencedRelation: "member_categories"
            referencedColumns: ["code"]
          },
        ]
      }
      profiles: {
        Row: {
          auth_user_id: string
          created_at: string
          display_name: string
          id: string
          is_active: boolean
          updated_at: string
        }
        Insert: {
          auth_user_id: string
          created_at?: string
          display_name: string
          id?: string
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          auth_user_id?: string
          created_at?: string
          display_name?: string
          id?: string
          is_active?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      service_attendance: {
        Row: {
          created_at: string
          id: string
          is_present: boolean
          member_id: string
          service_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_present?: boolean
          member_id: string
          service_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_present?: boolean
          member_id?: string
          service_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_attendance_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_attendance_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          created_at: string
          id: string
          service_date: string
          service_time: string
        }
        Insert: {
          created_at?: string
          id?: string
          service_date: string
          service_time: string
        }
        Update: {
          created_at?: string
          id?: string
          service_date?: string
          service_time?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_service: { Args: { p_service_id: string }; Returns: boolean }
      begin_admin_command: {
        Args: {
          p_actor: string
          p_command: string
          p_cooldown_seconds?: number
          p_email?: string
          p_id: string
          p_lifetime_seconds?: number
          p_name?: string
          p_reason?: string
          p_revision?: string
          p_target?: string
        }
        Returns: Json
      }
      church_dashboard: { Args: never; Returns: Json }
      church_report: { Args: { p_month: string }; Returns: Json }
      church_report_page: {
        Args: { p_month: string; p_page?: number; p_size?: number }
        Returns: Json
      }
      confirm_admin_invitation: { Args: never; Returns: boolean }
      delete_giving: {
        Args: { p_expected_updated_at: string; p_id: string }
        Returns: undefined
      }
      delete_member: {
        Args: { p_expected_updated_at: string; p_member_id: string }
        Returns: undefined
      }
      download_church_backup: { Args: never; Returns: Json }
      erase_church_records: {
        Args: { p_confirmation: string }
        Returns: undefined
      }
      export_church_rows: {
        Args: {
          p_from?: string
          p_group?: string
          p_kind: string
          p_offset?: number
          p_search?: string
          p_service_id?: string
          p_size?: number
          p_status?: string
          p_to?: string
        }
        Returns: Json
      }
      finish_admin_invitation: {
        Args: {
          p_actor: string
          p_auth_user_id?: string
          p_error_code?: string
          p_id: string
          p_outcome: string
        }
        Returns: undefined
      }
      get_admin_access: {
        Args: never
        Returns: {
          is_active: boolean
          profile_id: string
        }[]
      }
      get_my_admin_profile: { Args: never; Returns: string }
      giving_options: {
        Args: { p_kind: string; p_search?: string }
        Returns: Json
      }
      list_admin_accounts: {
        Args: {
          p_page?: number
          p_search?: string
          p_size?: number
          p_status?: string
        }
        Returns: Json
      }
      list_giving: {
        Args: {
          p_from?: string
          p_page?: number
          p_search?: string
          p_size?: number
          p_to?: string
        }
        Returns: Json
      }
      list_member_page: {
        Args: {
          p_group?: string
          p_page?: number
          p_search?: string
          p_size?: number
          p_status?: string
        }
        Returns: Json
      }
      list_service_page: {
        Args: { p_page?: number; p_size?: number }
        Returns: Json
      }
      list_service_period_page: {
        Args: { p_from: string; p_page?: number; p_size?: number; p_to: string }
        Returns: Json
      }
      list_service_roster: {
        Args: {
          p_group?: string
          p_page?: number
          p_search?: string
          p_service_id: string
          p_size?: number
        }
        Returns: Json
      }
      member_group_summary: { Args: never; Returns: Json }
      preview_church_restore: { Args: { p_payload: Json }; Returns: Json }
      restore_church_backup: {
        Args: {
          p_confirmation: string
          p_payload: Json
          p_profile_revision?: string
          p_restore_profile?: boolean
        }
        Returns: Json
      }
      save_church_settings: {
        Args: {
          p_address: string
          p_name: string
          p_pastor: string
          p_revision: string
        }
        Returns: {
          address: string
          church_name: string
          id: boolean
          pastor: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "church_settings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_giving: {
        Args: {
          p_amount?: number
          p_expected_updated_at?: string
          p_giving_date?: string
          p_giving_type?: string
          p_id: string
          p_member_id?: string
          p_service_id?: string
        }
        Returns: {
          amount: number
          created_at: string
          giving_date: string
          giving_method: string | null
          giving_type: string
          id: string
          member_id: string | null
          service_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "giving_records"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_giving_v2: {
        Args: {
          p_amount?: number
          p_expected_updated_at?: string
          p_giving_date?: string
          p_giving_method?: string
          p_giving_type?: string
          p_id: string
          p_member_id?: string
          p_service_id?: string
        }
        Returns: {
          amount: number
          created_at: string
          giving_date: string
          giving_method: string | null
          giving_type: string
          id: string
          member_id: string | null
          service_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "giving_records"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      user_management_access: { Args: never; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
