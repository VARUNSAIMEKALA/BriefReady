import type { Workspace } from "@/shared/engine";

export type WhatsAppJobPayload = {
  pid?: string;
  message?: {
    id?: string;
    from?: string;
    recipient_id?: string;
    status?: string;
    type?: string;
    timestamp?: string;
    text?: { body?: string };
    audio?: { id: string };
  };
};

export type Database = {
  public: {
    Tables: {
      workspaces: {
        Row: {
          id: string;
          rev: number;
          data: Workspace;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          rev?: number;
          data: Workspace;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          rev?: number;
          data?: Workspace;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      workspace_members: {
        Row: {
          workspace_id: string;
          user_id: string;
          role: "owner" | "admin" | "member" | "viewer";
        };
        Insert: {
          workspace_id: string;
          user_id: string;
          role: "owner" | "admin" | "member" | "viewer";
        };
        Update: {
          workspace_id?: string;
          user_id?: string;
          role?: "owner" | "admin" | "member" | "viewer";
        };
        Relationships: [];
      };
      integrations: {
        Row: {
          workspace_id: string;
          provider: string;
          secret: string;
        };
        Insert: {
          workspace_id: string;
          provider: string;
          secret: string;
        };
        Update: {
          workspace_id?: string;
          provider?: string;
          secret?: string;
        };
        Relationships: [];
      };
      processing_jobs: {
        Row: {
          id: string;
          workspace_id: string;
          provider: string;
          external_id: string;
          payload: WhatsAppJobPayload;
          attempts: number;
          status: string;
          started_at: string | null;
          last_error: string | null;
          available_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          workspace_id: string;
          provider: string;
          external_id: string;
          payload: WhatsAppJobPayload;
          attempts?: number;
          status?: string;
          started_at?: string | null;
          last_error?: string | null;
          available_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          workspace_id?: string;
          provider?: string;
          external_id?: string;
          payload?: WhatsAppJobPayload;
          attempts?: number;
          status?: string;
          started_at?: string | null;
          last_error?: string | null;
          available_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      search_project: {
        Args: { project_id: string; query_text: string };
        Returns: { message_id: string; body: string }[];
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
