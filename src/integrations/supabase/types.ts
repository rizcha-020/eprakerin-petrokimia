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
      applicants: {
        Row: {
          applied_at: string
          docs: Json
          email: string
          end_date: string | null
          id: string
          institution: string
          lifecycle: string
          major: string
          mentor_id: string | null
          name: string
          nim: string
          phone: string
          program: string
          research_topic: string | null
          safety_date: string | null
          safety_induction: string
          safety_score: number
          start_date: string | null
          status: string
          status_note: string | null
          unit: string | null
          updated_at: string
        }
        Insert: {
          applied_at?: string
          docs?: Json
          email: string
          end_date?: string | null
          id: string
          institution: string
          lifecycle?: string
          major: string
          mentor_id?: string | null
          name: string
          nim: string
          phone: string
          program: string
          research_topic?: string | null
          safety_date?: string | null
          safety_induction?: string
          safety_score?: number
          start_date?: string | null
          status?: string
          status_note?: string | null
          unit?: string | null
          updated_at?: string
        }
        Update: {
          applied_at?: string
          docs?: Json
          email?: string
          end_date?: string | null
          id?: string
          institution?: string
          lifecycle?: string
          major?: string
          mentor_id?: string | null
          name?: string
          nim?: string
          phone?: string
          program?: string
          research_topic?: string | null
          safety_date?: string | null
          safety_induction?: string
          safety_score?: number
          start_date?: string | null
          status?: string
          status_note?: string | null
          unit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "applicants_mentor_id_fkey"
            columns: ["mentor_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          applicant_id: string
          check_in: string
          check_out: string | null
          date: string
          distance_m: number
          id: string
          lat: number
          lng: number
        }
        Insert: {
          applicant_id: string
          check_in: string
          check_out?: string | null
          date: string
          distance_m: number
          id: string
          lat: number
          lng: number
        }
        Update: {
          applicant_id?: string
          check_in?: string
          check_out?: string | null
          date?: string
          distance_m?: number
          id?: string
          lat?: number
          lng?: number
        }
        Relationships: [
          {
            foreignKeyName: "attendance_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "applicants"
            referencedColumns: ["id"]
          },
        ]
      }
      certificates: {
        Row: {
          applicant_id: string
          issued_at: string
          issued_by: string
          number: string
        }
        Insert: {
          applicant_id: string
          issued_at?: string
          issued_by: string
          number: string
        }
        Update: {
          applicant_id?: string
          issued_at?: string
          issued_by?: string
          number?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: true
            referencedRelation: "applicants"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          created_at: string
          id: string
          name: string
          role_label: string
          unit: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id: string
          name: string
          role_label: string
          unit: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          role_label?: string
          unit?: string
          user_id?: string | null
        }
        Relationships: []
      }
      evaluations: {
        Row: {
          applicant_id: string
          average: number
          disiplin: number
          evaluated_at: string
          k3: number
          kerjasama: number
          mentor_id: string
          notes: string
          predikat: string
          teknis: number
        }
        Insert: {
          applicant_id: string
          average: number
          disiplin: number
          evaluated_at?: string
          k3: number
          kerjasama: number
          mentor_id: string
          notes?: string
          predikat: string
          teknis: number
        }
        Update: {
          applicant_id?: string
          average?: number
          disiplin?: number
          evaluated_at?: string
          k3?: number
          kerjasama?: number
          mentor_id?: string
          notes?: string
          predikat?: string
          teknis?: number
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: true
            referencedRelation: "applicants"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          applicant_id: string
          attachment: Json | null
          end_date: string
          hrd_note: string | null
          hrd_reviewed_at: string | null
          hrd_status: string
          id: string
          kind: string
          mentor_note: string | null
          mentor_reviewed_at: string | null
          mentor_status: string
          reason: string
          start_date: string
          submitted_at: string
        }
        Insert: {
          applicant_id: string
          attachment?: Json | null
          end_date: string
          hrd_note?: string | null
          hrd_reviewed_at?: string | null
          hrd_status?: string
          id: string
          kind: string
          mentor_note?: string | null
          mentor_reviewed_at?: string | null
          mentor_status?: string
          reason: string
          start_date: string
          submitted_at?: string
        }
        Update: {
          applicant_id?: string
          attachment?: Json | null
          end_date?: string
          hrd_note?: string | null
          hrd_reviewed_at?: string | null
          hrd_status?: string
          id?: string
          kind?: string
          mentor_note?: string | null
          mentor_reviewed_at?: string | null
          mentor_status?: string
          reason?: string
          start_date?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "applicants"
            referencedColumns: ["id"]
          },
        ]
      }
      logbooks: {
        Row: {
          applicant_id: string
          date: string
          description: string
          hours: number
          id: string
          mentor_note: string | null
          reviewed_at: string | null
          status: string
          submitted_at: string
          title: string
        }
        Insert: {
          applicant_id: string
          date: string
          description: string
          hours?: number
          id: string
          mentor_note?: string | null
          reviewed_at?: string | null
          status?: string
          submitted_at?: string
          title: string
        }
        Update: {
          applicant_id?: string
          date?: string
          description?: string
          hours?: number
          id?: string
          mentor_note?: string | null
          reviewed_at?: string | null
          status?: string
          submitted_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "logbooks_applicant_id_fkey"
            columns: ["applicant_id"]
            isOneToOne: false
            referencedRelation: "applicants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      attendance_metrics: {
        Args: { _id: string; _today?: string }
        Returns: Json
      }
      current_employee_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_my_participant: { Args: { _applicant_id: string }; Returns: boolean }
      issue_internship_certificate: {
        Args: { _id: string }
        Returns: undefined
      }
      reset_demo_data: { Args: { payload: Json }; Returns: undefined }
      verify_certificate: {
        Args: { _slug: string }
        Returns: {
          average: number
          end_date: string
          institution: string
          issued_at: string
          issuer_name: string
          major: string
          mentor_name: string
          name: string
          nim: string
          number: string
          predikat: string
          program: string
          start_date: string
          unit: string
        }[]
      }
    }
    Enums: {
      app_role: "hrd" | "mentor"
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
      app_role: ["hrd", "mentor"],
    },
  },
} as const
