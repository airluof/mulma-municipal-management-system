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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      amenity_objects: {
        Row: {
          address: string
          category: string
          condition: string
          created_at: string
          description: string
          id: string
          last_inspection_date: string
          name: string
          settlement_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          category: string
          condition: string
          created_at?: string
          description?: string
          id?: string
          last_inspection_date?: string
          name: string
          settlement_id: string
          updated_at?: string
        }
        Update: {
          address?: string
          category?: string
          condition?: string
          created_at?: string
          description?: string
          id?: string
          last_inspection_date?: string
          name?: string
          settlement_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "amenity_objects_settlement_id_fkey"
            columns: ["settlement_id"]
            isOneToOne: false
            referencedRelation: "settlements"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action_type: string
          actor_name: string
          actor_role: string
          actor_user_id: string | null
          description: string
          entity_id: string | null
          entity_title: string
          entity_type: string
          id: string
          timestamp: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          actor_name: string
          actor_role: string
          actor_user_id?: string | null
          description?: string
          entity_id?: string | null
          entity_title?: string
          entity_type: string
          id?: string
          timestamp?: string
        }
        Update: {
          action_type?: string
          actor_name?: string
          actor_role?: string
          actor_user_id?: string | null
          description?: string
          entity_id?: string | null
          entity_title?: string
          entity_type?: string
          id?: string
          timestamp?: string
        }
        Relationships: []
      }
      employees: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          is_active: boolean
          notes: string
          phone: string
          position: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          full_name: string
          id?: string
          is_active?: boolean
          notes?: string
          phone?: string
          position: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean
          notes?: string
          phone?: string
          position?: string
          updated_at?: string
        }
        Relationships: []
      }
      object_inspections: {
        Row: {
          condition: string
          created_at: string
          employee_id: string | null
          findings: string
          id: string
          inspection_date: string
          object_id: string
          recommendations: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          condition: string
          created_at?: string
          employee_id?: string | null
          findings?: string
          id?: string
          inspection_date?: string
          object_id: string
          recommendations?: string
          updated_at?: string
        }
        Update: {
          condition?: string
          created_at?: string
          employee_id?: string | null
          findings?: string
          id?: string
          inspection_date?: string
          object_id?: string
          recommendations?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "object_inspections_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "object_inspections_object_id_fkey"
            columns: ["object_id"]
            isOneToOne: false
            referencedRelation: "amenity_objects"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          is_active: boolean
          position: string
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          full_name?: string
          id: string
          is_active?: boolean
          position?: string
          role?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean
          position?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      settlements: {
        Row: {
          area_km2: number
          created_at: string
          description: string
          id: string
          is_admin_center: boolean
          name: string
          population_demo: number
          postal_code: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_km2?: number
          created_at?: string
          description?: string
          id?: string
          is_admin_center?: boolean
          name: string
          population_demo?: number
          postal_code?: string
          type: string
          updated_at?: string
        }
        Update: {
          area_km2?: number
          created_at?: string
          description?: string
          id?: string
          is_admin_center?: boolean
          name?: string
          population_demo?: number
          postal_code?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      work_tasks: {
        Row: {
          assignee_id: string | null
          created_at: string
          description: string
          due_date: string
          id: string
          number: string
          object_id: string
          priority: string
          settlement_id: string
          status: string
          title: string
          updated_at: string
          work_type_id: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          created_at?: string
          description?: string
          due_date: string
          id?: string
          number?: string
          object_id: string
          priority?: string
          settlement_id: string
          status?: string
          title: string
          updated_at?: string
          work_type_id: string
        }
        Update: {
          assignee_id?: string | null
          created_at?: string
          description?: string
          due_date?: string
          id?: string
          number?: string
          object_id?: string
          priority?: string
          settlement_id?: string
          status?: string
          title?: string
          updated_at?: string
          work_type_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_tasks_object_id_fkey"
            columns: ["object_id"]
            isOneToOne: false
            referencedRelation: "amenity_objects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_tasks_settlement_id_fkey"
            columns: ["settlement_id"]
            isOneToOne: false
            referencedRelation: "settlements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_tasks_work_type_id_fkey"
            columns: ["work_type_id"]
            isOneToOne: false
            referencedRelation: "work_types"
            referencedColumns: ["id"]
          },
        ]
      }
      work_types: {
        Row: {
          code: string
          created_at: string
          description: string
          id: string
          name: string
          standard_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string
          id?: string
          name: string
          standard_days?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          standard_days?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
