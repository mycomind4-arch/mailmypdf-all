export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

type SavedMailingAddressRow = {
  id: string; owner_id: string; kind: string; label: string; address: Json;
  country: string; verification: Json; revision: number; is_default: boolean;
  archived_at: string | null; created_at: string; updated_at: string;
}

type AccountBillingProfileRow = {
  owner_id: string; provider: string; stripe_customer_id: string | null;
  default_payment_method_id: string | null; payment_brand: string | null;
  payment_last4: string | null; payment_ready: boolean; revision: number;
  created_at: string; updated_at: string;
}

type DocumentSourceProvenanceRow = {
  document_id: string; owner_id: string; source_kind: string; use_role: string;
  source_provider: string | null; source_id: string; imported_at: string; created_at: string;
}

type MailingBatchRow = {
  id: string; owner_id: string; idempotency_key: string; mode: string; sender: Json;
  mail_class: string; color: boolean; quantity: number; pricing: Json;
  manifest_sha256: string; status: string; approved_manifest_sha256: string | null;
  approved_total_cents: number | null; approved_at: string | null;
  created_at: string; updated_at: string;
}

type MailingBatchItemRow = {
  id: string; batch_id: string; owner_id: string; recipient_key: string; recipient: Json;
  packet_sha256: string; page_count: number; unit_price_cents: number;
  order_id: string | null; status: string; created_at: string; updated_at: string;
}

type ScheduledMailingRow = {
  id: string; owner_id: string; idempotency_key: string; order_id: string | null;
  batch_id: string | null; send_at: string; timezone: string | null; approval_sha256: string;
  approved_max_total_cents: number; payment_authorized_at: string; payment_amount_cents: number | null;
  stripe_payment_intent_id: string | null; payment_status: string | null;
  last_attempt_at: string | null; status: string; blocked_reason: string | null;
  released_at: string | null; cancelled_at: string | null; created_at: string; updated_at: string;
}

type FactoryJobRow = {
  id: string; schema_version: string; revision: number; status: string; stage: string;
  selected_workflow_id: string | null; problem: string; job_json: Json;
  created_by: string | null; reviewed_by: string | null; reviewed_at: string | null;
  created_at: string; updated_at: string;
}

type FactoryJobEventRow = {
  id: string; job_id: string; revision: number; event_type: string;
  from_stage: string | null; to_stage: string; data: Json; actor_id: string | null;
  created_at: string;
}

type RecoveryGoalRow = {
  id: string; owner_id: string; creation_key: string; request_sha256: string; source: Json; goal: Json;
  state: string; revision: number; created_at: string;
}
type RecoveryConnectionRow = {
  id: string; owner_id: string; provider: string; account_subject: string; email: string; scopes: string[];
  status: string; revision: number; created_at: string; updated_at: string;
}
type RecoveryApprovalRow = {
  id: string; owner_id: string; case_id: string; connection_id: string; request_sha256: string; review: Json; input: Json;
  status: string; approved_by: string | null; approved_at: string | null; expires_at: string | null; created_at: string;
}
type RecoveryExecutionRow = {
  owner_id: string; idempotency_key: string; case_id: string; connection_id: string; approval_id: string | null;
  request_sha256: string; record: Json; state: string; revision: number;
}

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  private: {
    Tables: {
      recovery_provider_credentials: {
        Row: { connection_id: string; owner_id: string; credential_ref: string }
        Insert: { connection_id: string; owner_id: string; credential_ref: string }
        Update: { credential_ref?: string }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
  public: {
    Tables: {
      recovery_case_goals: {
        Row: RecoveryGoalRow
        Insert: Omit<RecoveryGoalRow, 'state' | 'revision' | 'created_at'> & { created_at?: string }
        Update: { goal?: Json }
        Relationships: []
      }
      recovery_provider_connections: {
        Row: RecoveryConnectionRow
        Insert: Omit<RecoveryConnectionRow, 'status' | 'revision' | 'created_at' | 'updated_at'> & Partial<Pick<RecoveryConnectionRow, 'status' | 'revision' | 'created_at' | 'updated_at'>>
        Update: Partial<Pick<RecoveryConnectionRow, 'scopes' | 'status' | 'revision' | 'updated_at'>>
        Relationships: []
      }
      recovery_action_approvals: {
        Row: RecoveryApprovalRow
        Insert: Omit<RecoveryApprovalRow, 'status' | 'approved_by' | 'approved_at' | 'expires_at' | 'created_at'>
        Update: Partial<Pick<RecoveryApprovalRow, 'status' | 'approved_by' | 'approved_at' | 'expires_at'>>
        Relationships: []
      }
      recovery_action_executions: {
        Row: RecoveryExecutionRow
        Insert: Omit<RecoveryExecutionRow, 'state' | 'revision'>
        Update: { record?: Json }
        Relationships: []
      }
      factory_jobs: {
        Row: FactoryJobRow
        Insert: {
          id?: string; schema_version?: string; revision?: number; status: string; stage: string;
          selected_workflow_id?: string | null; problem: string; job_json: Json;
          created_by?: string | null; reviewed_by?: string | null; reviewed_at?: string | null;
          created_at?: string; updated_at?: string
        }
        Update: {
          schema_version?: string; revision?: number; status?: string; stage?: string;
          selected_workflow_id?: string | null; problem?: string; job_json?: Json;
          created_by?: string | null; reviewed_by?: string | null; reviewed_at?: string | null;
          updated_at?: string
        }
        Relationships: []
      }
      factory_job_events: {
        Row: FactoryJobEventRow
        Insert: {
          id?: string; job_id: string; revision: number; event_type: string;
          from_stage?: string | null; to_stage: string; data?: Json; actor_id?: string | null;
          created_at?: string
        }
        Update: {
          revision?: number; event_type?: string; from_stage?: string | null;
          to_stage?: string; data?: Json; actor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "factory_job_events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "factory_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      account_billing_profiles: {
        Row: AccountBillingProfileRow
        Insert: { owner_id: string; provider?: string; stripe_customer_id?: string | null;
          default_payment_method_id?: string | null; payment_brand?: string | null;
          payment_last4?: string | null; payment_ready?: boolean; revision?: number;
          created_at?: string; updated_at?: string }
        Update: { provider?: string; stripe_customer_id?: string | null;
          default_payment_method_id?: string | null; payment_brand?: string | null;
          payment_last4?: string | null; payment_ready?: boolean; revision?: number;
          updated_at?: string }
        Relationships: []
      }
      document_source_provenance: {
        Row: DocumentSourceProvenanceRow
        Insert: { document_id: string; owner_id: string; source_kind: string; use_role: string;
          source_provider?: string | null; source_id: string; imported_at?: string; created_at?: string }
        Update: { source_kind?: string; use_role?: string; source_provider?: string | null;
          source_id?: string; imported_at?: string }
        Relationships: []
      }
      mailing_batches: {
        Row: MailingBatchRow
        Insert: { id: string; owner_id: string; idempotency_key: string; mode: string; sender: Json;
          mail_class: string; color?: boolean; quantity: number; pricing: Json; manifest_sha256: string;
          status?: string; approved_manifest_sha256?: string | null; approved_total_cents?: number | null;
          approved_at?: string | null; created_at?: string; updated_at?: string }
        Update: { status?: string; approved_manifest_sha256?: string | null;
          approved_total_cents?: number | null; approved_at?: string | null; updated_at?: string }
        Relationships: []
      }
      mailing_batch_items: {
        Row: MailingBatchItemRow
        Insert: { id: string; batch_id: string; owner_id: string; recipient_key: string; recipient: Json;
          packet_sha256: string; page_count: number; unit_price_cents: number; order_id?: string | null;
          status?: string; created_at?: string; updated_at?: string }
        Update: { order_id?: string | null; status?: string; updated_at?: string }
        Relationships: []
      }
      scheduled_mailings: {
        Row: ScheduledMailingRow
        Insert: { id: string; owner_id: string; idempotency_key: string; order_id?: string | null;
          batch_id?: string | null; send_at: string; timezone?: string | null; approval_sha256: string;
          approved_max_total_cents: number; payment_authorized_at: string; payment_amount_cents?: number | null;
          stripe_payment_intent_id?: string | null; payment_status?: string | null;
          last_attempt_at?: string | null; status?: string; blocked_reason?: string | null;
          released_at?: string | null; cancelled_at?: string | null; created_at?: string; updated_at?: string }
        Update: { send_at?: string; timezone?: string | null; payment_amount_cents?: number | null;
          stripe_payment_intent_id?: string | null; payment_status?: string | null;
          last_attempt_at?: string | null; status?: string; blocked_reason?: string | null;
          released_at?: string | null; cancelled_at?: string | null; updated_at?: string }
        Relationships: []
      }
      saved_mailing_addresses: {
        Row: SavedMailingAddressRow
        Insert: { id: string; owner_id: string; kind: string; label: string; address: Json;
          verification: Json; country?: string; revision?: number; is_default?: boolean;
          archived_at?: string | null; created_at?: string; updated_at?: string }
        Update: { label?: string; address?: Json; verification?: Json; revision?: number;
          is_default?: boolean; archived_at?: string | null; updated_at?: string }
        Relationships: []
      }
      pricing_quotes: {
        Row: {
          accepted_at: string | null
          assignment_id: string | null
          created_at: string
          discount_code: string | null
          discount_code_value_cents: number
          expires_at: string
          extra_page_cost_cents: number
          id: string
          mailing_class: string | null
          mailing_service_cost_cents: number
          metadata: Json | null
          policy_id: string | null
          profile_id: string | null
          status: string
          total_cents: number
          user_id: string
          vertical_id: string
          workflow_base_cents: number
          workflow_discount_cents: number
          workflow_id: string
        }
        Insert: {
          accepted_at?: string | null
          assignment_id?: string | null
          created_at?: string
          discount_code?: string | null
          discount_code_value_cents?: number
          expires_at?: string
          extra_page_cost_cents?: number
          id?: string
          mailing_class?: string | null
          mailing_service_cost_cents?: number
          metadata?: Json | null
          policy_id?: string | null
          profile_id?: string | null
          status?: string
          total_cents: number
          user_id: string
          vertical_id: string
          workflow_base_cents: number
          workflow_discount_cents?: number
          workflow_id: string
        }
        Update: {
          accepted_at?: string | null
          assignment_id?: string | null
          created_at?: string
          discount_code?: string | null
          discount_code_value_cents?: number
          expires_at?: string
          extra_page_cost_cents?: number
          id?: string
          mailing_class?: string | null
          mailing_service_cost_cents?: number
          metadata?: Json | null
          policy_id?: string | null
          profile_id?: string | null
          status?: string
          total_cents?: number
          user_id?: string
          vertical_id?: string
          workflow_base_cents?: number
          workflow_discount_cents?: number
          workflow_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pricing_quotes_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "entitlement_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_quotes_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "entitlement_policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_quotes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "pricing_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_profiles: {
        Row: {
          commercial_status: string
          created_at: string
          currency: string
          effective_from: string
          effective_until: string | null
          id: string
          is_active: boolean
          mailing_markup_cents: number
          mailing_subsidy_cents: number
          metadata: Json | null
          policy_id: string | null
          service_fee_cents: number
          superseded_by: string | null
          version: number
          workflow_base_cents: number
        }
        Insert: {
          commercial_status?: string
          created_at?: string
          currency?: string
          effective_from?: string
          effective_until?: string | null
          id?: string
          is_active?: boolean
          mailing_markup_cents?: number
          mailing_subsidy_cents?: number
          metadata?: Json | null
          policy_id?: string | null
          service_fee_cents?: number
          superseded_by?: string | null
          version?: number
          workflow_base_cents: number
        }
        Update: {
          commercial_status?: string
          created_at?: string
          currency?: string
          effective_from?: string
          effective_until?: string | null
          id?: string
          is_active?: boolean
          mailing_markup_cents?: number
          mailing_subsidy_cents?: number
          metadata?: Json | null
          policy_id?: string | null
          service_fee_cents?: number
          superseded_by?: string | null
          version?: number
          workflow_base_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "pricing_profiles_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "entitlement_policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_profiles_superseded_by_fkey"
            columns: ["superseded_by"]
            isOneToOne: false
            referencedRelation: "pricing_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          billing_email: string | null
          created_at: string
          created_by: string
          id: string
          metadata: Json | null
          name: string
          plan: string
          slug: string | null
          updated_at: string
        }
        Insert: {
          billing_email?: string | null
          created_at?: string
          created_by: string
          id?: string
          metadata?: Json | null
          name: string
          plan?: string
          slug?: string | null
          updated_at?: string
        }
        Update: {
          billing_email?: string | null
          created_at?: string
          created_by?: string
          id?: string
          metadata?: Json | null
          name?: string
          plan?: string
          slug?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      entitlements_audit_log: {
        Row: {
          action: string
          actor_user_id: string | null
          changes: Json | null
          created_at: string
          id: string
          metadata: Json | null
          reason: string | null
          resource_id: string | null
          resource_type: string
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          changes?: Json | null
          created_at?: string
          id?: string
          metadata?: Json | null
          reason?: string | null
          resource_id?: string | null
          resource_type: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          changes?: Json | null
          created_at?: string
          id?: string
          metadata?: Json | null
          reason?: string | null
          resource_id?: string | null
          resource_type?: string
        }
        Relationships: []
      }
      entitlement_policies: {
        Row: {
          commercial_status: string
          created_at: string
          description: string | null
          display_name: string
          features: Json | null
          id: string
          mailing_markup_cents: number | null
          metadata: Json | null
          monthly_free_credits: number | null
          monthly_free_workflows: number | null
          policy_slug: string
          service_fee_cents: number | null
          updated_at: string
          workflow_discount_cents: number | null
          workflow_discount_percent: number | null
        }
        Insert: {
          commercial_status?: string
          created_at?: string
          description?: string | null
          display_name: string
          features?: Json | null
          id?: string
          mailing_markup_cents?: number | null
          metadata?: Json | null
          monthly_free_credits?: number | null
          monthly_free_workflows?: number | null
          policy_slug: string
          service_fee_cents?: number | null
          updated_at?: string
          workflow_discount_cents?: number | null
          workflow_discount_percent?: number | null
        }
        Update: {
          commercial_status?: string
          created_at?: string
          description?: string | null
          display_name?: string
          features?: Json | null
          id?: string
          mailing_markup_cents?: number | null
          metadata?: Json | null
          monthly_free_credits?: number | null
          monthly_free_workflows?: number | null
          policy_slug?: string
          service_fee_cents?: number | null
          updated_at?: string
          workflow_discount_cents?: number | null
          workflow_discount_percent?: number | null
        }
        Relationships: []
      }
      entitlement_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          expires_at: string | null
          id: string
          metadata: Json | null
          organization_id: string | null
          policy_id: string
          reason: string | null
          user_id: string | null
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          expires_at?: string | null
          id?: string
          metadata?: Json | null
          organization_id?: string | null
          policy_id: string
          reason?: string | null
          user_id?: string | null
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          expires_at?: string | null
          id?: string
          metadata?: Json | null
          organization_id?: string | null
          policy_id?: string
          reason?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entitlement_assignments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entitlement_assignments_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "entitlement_policies"
            referencedColumns: ["id"]
          },
        ]
      }
      case_analyses: {
        Row: {
          id: string
          case_id: string
          owner_id: string
          document_id: string
          version: number
          model: string
          result: Json
          created_at: string
        }
        Insert: {
          id?: string
          case_id: string
          owner_id: string
          document_id: string
          version: number
          model: string
          result: Json
          created_at?: string
        }
        Update: {
          id?: string
          case_id?: string
          owner_id?: string
          document_id?: string
          version?: number
          model?: string
          result?: Json
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_analyses_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "workflow_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_analyses_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "secure_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      case_drafts: {
        Row: {
          basis: Json | null
          id: string
          case_id: string
          owner_id: string
          version: number
          body_text: string
          created_at: string
        }
        Insert: {
          basis?: Json | null
          id?: string
          case_id: string
          owner_id: string
          version: number
          body_text: string
          created_at?: string
        }
        Update: {
          basis?: Json | null
          id?: string
          case_id?: string
          owner_id?: string
          version?: number
          body_text?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_drafts_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "workflow_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_cases: {
        Row: {
          id: string
          owner_id: string
          workflow_id: string
          vertical_id: string
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          workflow_id: string
          vertical_id: string
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          workflow_id?: string
          vertical_id?: string
          status?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      workflow_case_inputs: {
        Row: {
          id: string
          case_id: string
          owner_id: string
          version: number
          input: Json
          created_at: string
        }
        Insert: {
          id?: string
          case_id: string
          owner_id: string
          version: number
          input: Json
          created_at?: string
        }
        Update: {
          id?: string
          case_id?: string
          owner_id?: string
          version?: number
          input?: Json
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_case_inputs_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "workflow_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      connector_operations: {
        Row: {
          id: string
          owner_id: string
          matter_id: string
          kind: string
          idempotency_key: string
          request_sha256: string
          state: string
          revision: number
          required_action: string | null
          result: Json | null
          error: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          matter_id: string
          kind: string
          idempotency_key: string
          request_sha256: string
          state?: string
          revision?: number
          required_action?: string | null
          result?: Json | null
          error?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          matter_id?: string
          kind?: string
          idempotency_key?: string
          request_sha256?: string
          state?: string
          revision?: number
          required_action?: string | null
          result?: Json | null
          error?: Json | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "connector_operation_owner_matter_fk"
            columns: ["matter_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "workflow_cases"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      case_documents: {
        Row: {
          id: string
          case_id: string
          document_id: string
          owner_id: string
          role: string
          evidence_kind: string | null
          page_count: number | null
          included: boolean
          position: number
          created_at: string
        }
        Insert: {
          id?: string
          case_id: string
          document_id: string
          owner_id: string
          role: string
          evidence_kind?: string | null
          page_count?: number | null
          included?: boolean
          position?: number
          created_at?: string
        }
        Update: {
          id?: string
          case_id?: string
          document_id?: string
          owner_id?: string
          role?: string
          evidence_kind?: string | null
          page_count?: number | null
          included?: boolean
          position?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_documents_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "workflow_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_documents_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "secure_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      case_approvals: {
        Row: {
          id: string
          case_id: string
          owner_id: string
          packet_sha256: string
          manifest: Json
          response_pages: number
          supporting_pages: number
          recipient: Json
          mail_class: string
          quote: Json
          approved_at: string
        }
        Insert: {
          id?: string
          case_id: string
          owner_id: string
          packet_sha256: string
          manifest: Json
          response_pages: number
          supporting_pages: number
          recipient: Json
          mail_class: string
          quote: Json
          approved_at?: string
        }
        Update: {
          id?: string
          case_id?: string
          owner_id?: string
          packet_sha256?: string
          manifest?: Json
          response_pages?: number
          supporting_pages?: number
          recipient?: Json
          mail_class?: string
          quote?: Json
          approved_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_approvals_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "workflow_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_provider_configs: {
        Row: {
          id: string
          provider: string
          label: string
          encrypted_api_key: string
          api_base_url: string | null
          default_model: string
          enabled: boolean
          metadata: Json
          created_by: string | null
          updated_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          provider: string
          label: string
          encrypted_api_key: string
          api_base_url?: string | null
          default_model: string
          enabled?: boolean
          metadata?: Json
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          provider?: string
          label?: string
          encrypted_api_key?: string
          api_base_url?: string | null
          default_model?: string
          enabled?: boolean
          metadata?: Json
          created_by?: string | null
          updated_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_workflow_routes: {
        Row: {
          id: string
          vertical_slug: string
          workflow_slug: string | null
          task: string
          provider_id: string
          model_override: string | null
          prompt_override: string | null
          fallback_provider_id: string | null
          enabled: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          vertical_slug: string
          workflow_slug?: string | null
          task: string
          provider_id: string
          model_override?: string | null
          prompt_override?: string | null
          fallback_provider_id?: string | null
          enabled?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          vertical_slug?: string
          workflow_slug?: string | null
          task?: string
          provider_id?: string
          model_override?: string | null
          prompt_override?: string | null
          fallback_provider_id?: string | null
          enabled?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_workflow_routes_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "ai_provider_configs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_workflow_routes_fallback_provider_id_fkey"
            columns: ["fallback_provider_id"]
            isOneToOne: false
            referencedRelation: "ai_provider_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_events: {
        Row: {
          id: string
          event_id: string
          event_name: string
          occurred_at: string
          visitor_id: string | null
          session_id: string | null
          user_id: string | null
          page: string | null
          url: string | null
          referrer: string | null
          title: string | null
          properties: Json
          technical: Json
          attribution: Json
          consent_version: string
          created_at: string
        }
        Insert: {
          id?: string
          event_id: string
          event_name: string
          occurred_at?: string
          visitor_id?: string | null
          session_id?: string | null
          user_id?: string | null
          page?: string | null
          url?: string | null
          referrer?: string | null
          title?: string | null
          properties?: Json
          technical?: Json
          attribution?: Json
          consent_version: string
          created_at?: string
        }
        Update: {
          id?: string
          event_id?: string
          event_name?: string
          occurred_at?: string
          visitor_id?: string | null
          session_id?: string | null
          user_id?: string | null
          page?: string | null
          url?: string | null
          referrer?: string | null
          title?: string | null
          properties?: Json
          technical?: Json
          attribution?: Json
          consent_version?: string
          created_at?: string
        }
        Relationships: []
      }
      analytics_inferences: {
        Row: {
          id: string
          visitor_id: string | null
          user_id: string | null
          inference_type: string
          value: Json
          confidence: number | null
          evidence: Json
          model_version: string | null
          expires_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          visitor_id?: string | null
          user_id?: string | null
          inference_type: string
          value: Json
          confidence?: number | null
          evidence?: Json
          model_version?: string | null
          expires_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          visitor_id?: string | null
          user_id?: string | null
          inference_type?: string
          value?: Json
          confidence?: number | null
          evidence?: Json
          model_version?: string | null
          expires_at?: string | null
          created_at?: string
        }
        Relationships: []
      }
      document_consents: {
        Row: {
          id: string
          owner_id: string
          workflow_id: string
          purpose: string
          consent_version: string
          consented_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          workflow_id: string
          purpose: string
          consent_version: string
          consented_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          workflow_id?: string
          purpose?: string
          consent_version?: string
          consented_at?: string
        }
        Relationships: []
      }
      ecosystem_config_audit: {
        Row: {
          id: string
          actor_user_id: string | null
          action: string
          resource_type: string
          resource_id: string | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          actor_user_id?: string | null
          action: string
          resource_type: string
          resource_id?: string | null
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          actor_user_id?: string | null
          action?: string
          resource_type?: string
          resource_id?: string | null
          metadata?: Json
          created_at?: string
        }
        Relationships: []
      }
      ecosystem_runtime_variables: {
        Row: {
          key: string
          plaintext_value: string | null
          encrypted_value: string | null
          is_secret: boolean
          description: string
          updated_by: string | null
          updated_at: string
        }
        Insert: {
          key: string
          plaintext_value?: string | null
          encrypted_value?: string | null
          is_secret?: boolean
          description?: string
          updated_by?: string | null
          updated_at?: string
        }
        Update: {
          key?: string
          plaintext_value?: string | null
          encrypted_value?: string | null
          is_secret?: boolean
          description?: string
          updated_by?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      proof_api_keys: {
        Row: {
          id: string
          tenant_id: string
          key_prefix: string
          key_hash: string
          key_bcrypt_hash: string | null
          environment: string
          label: string
          created_at: string
          revoked_at: string | null
        }
        Insert: {
          id?: string
          tenant_id: string
          key_prefix: string
          key_hash: string
          key_bcrypt_hash?: string | null
          environment?: string
          label?: string
          created_at?: string
          revoked_at?: string | null
        }
        Update: {
          id?: string
          tenant_id?: string
          key_prefix?: string
          key_hash?: string
          key_bcrypt_hash?: string | null
          environment?: string
          label?: string
          created_at?: string
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "proof_api_keys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "proof_tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      proof_communications: {
        Row: {
          id: string
          tenant_id: string
          document_id: string
          document_sha256: string
          legal_reference: Json
          recipient: Json
          mail_type: string
          carrier: string
          lob_letter_id: string | null
          status: string
          tracking_number: string | null
          sent_at: string | null
          delivered_at: string | null
          signature_image_url: string | null
          proof_of_delivery: string | null
          prior_record_hash: string | null
          record_sha256: string
          matter_reference: string
          matter_type: string
          idempotency_key: string | null
          metadata: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          document_id: string
          document_sha256: string
          legal_reference: Json
          recipient: Json
          mail_type: string
          carrier?: string
          lob_letter_id?: string | null
          status?: string
          tracking_number?: string | null
          sent_at?: string | null
          delivered_at?: string | null
          signature_image_url?: string | null
          proof_of_delivery?: string | null
          prior_record_hash?: string | null
          record_sha256: string
          matter_reference: string
          matter_type: string
          idempotency_key?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          document_id?: string
          document_sha256?: string
          legal_reference?: Json
          recipient?: Json
          mail_type?: string
          carrier?: string
          lob_letter_id?: string | null
          status?: string
          tracking_number?: string | null
          sent_at?: string | null
          delivered_at?: string | null
          signature_image_url?: string | null
          proof_of_delivery?: string | null
          prior_record_hash?: string | null
          record_sha256?: string
          matter_reference?: string
          matter_type?: string
          idempotency_key?: string | null
          metadata?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proof_communications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "proof_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proof_communications_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "proof_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      proof_custody_events: {
        Row: {
          id: string
          communication_id: string
          timestamp: string
          event_type: string
          description: string
          carrier_event_id: string | null
          event_hash: string
          prior_event_hash: string | null
          created_at: string
        }
        Insert: {
          id?: string
          communication_id: string
          timestamp: string
          event_type: string
          description: string
          carrier_event_id?: string | null
          event_hash: string
          prior_event_hash?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          communication_id?: string
          timestamp?: string
          event_type?: string
          description?: string
          carrier_event_id?: string | null
          event_hash?: string
          prior_event_hash?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proof_custody_events_communication_id_fkey"
            columns: ["communication_id"]
            isOneToOne: false
            referencedRelation: "proof_communications"
            referencedColumns: ["id"]
          },
        ]
      }
      proof_documents: {
        Row: {
          id: string
          tenant_id: string
          filename: string
          mime_type: string
          sha256: string
          size_bytes: number
          storage_path: string
          source: string
          template_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          filename: string
          mime_type: string
          sha256: string
          size_bytes: number
          storage_path: string
          source?: string
          template_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          filename?: string
          mime_type?: string
          sha256?: string
          size_bytes?: number
          storage_path?: string
          source?: string
          template_id?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proof_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "proof_tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      proof_templates: {
        Row: {
          id: string
          tenant_id: string
          name: string
          description: string
          vertical: string
          body_html: string
          variables: Json
          default_legal_reference: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          name: string
          description?: string
          vertical?: string
          body_html: string
          variables?: Json
          default_legal_reference?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          name?: string
          description?: string
          vertical?: string
          body_html?: string
          variables?: Json
          default_legal_reference?: Json | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proof_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "proof_tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_deliveries: {
        Row: {
          attempts: number
          claimed_at: string | null
          created_at: string
          failed_at: string | null
          idempotency_key: string
          last_error: string | null
          provider: string | null
          provider_message_id: string | null
          sent_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          attempts?: number
          claimed_at?: string | null
          created_at?: string
          failed_at?: string | null
          idempotency_key: string
          last_error?: string | null
          provider?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          claimed_at?: string | null
          created_at?: string
          failed_at?: string | null
          idempotency_key?: string
          last_error?: string | null
          provider?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      publication_runs: {
        Row: {
          approval_note: string | null
          approved_at: string | null
          approved_by: string | null
          created_at: string
          edition_id: string | null
          provider_id: string | null
          publication_id: string
          publication_url: string | null
          rejected_at: string | null
          rejected_by: string | null
          rendered_json: Json | null
          run_id: string
          run_json: Json
          stage: string
          status: string
          subject: string | null
          updated_at: string
        }
        Insert: {
          approval_note?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          edition_id?: string | null
          provider_id?: string | null
          publication_id: string
          publication_url?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rendered_json?: Json | null
          run_id: string
          run_json: Json
          stage: string
          status: string
          subject?: string | null
          updated_at?: string
        }
        Update: {
          approval_note?: string | null
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          edition_id?: string | null
          provider_id?: string | null
          publication_id?: string
          publication_url?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rendered_json?: Json | null
          run_id?: string
          run_json?: Json
          stage?: string
          status?: string
          subject?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      publication_schedule_claims: {
        Row: {
          claimed_at: string
          completed_at: string | null
          error: string | null
          publication_id: string
          run_id: string | null
          schedule_key: string
          status: string
        }
        Insert: {
          claimed_at?: string
          completed_at?: string | null
          error?: string | null
          publication_id: string
          run_id?: string | null
          schedule_key: string
          status?: string
        }
        Update: {
          claimed_at?: string
          completed_at?: string | null
          error?: string | null
          publication_id?: string
          run_id?: string | null
          schedule_key?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "publication_schedule_claims_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "publication_runs"
            referencedColumns: ["run_id"]
          },
        ]
      }
      publication_story_memory: {
        Row: {
          created_at: string
          embedding: string | null
          embedding_model: string | null
          metadata: Json
          publication_id: string
          publication_story_id: string
          published_at: string
          title: string
          url: string
        }
        Insert: {
          created_at?: string
          embedding?: string | null
          embedding_model?: string | null
          metadata?: Json
          publication_id: string
          publication_story_id: string
          published_at: string
          title: string
          url: string
        }
        Update: {
          created_at?: string
          embedding?: string | null
          embedding_model?: string | null
          metadata?: Json
          publication_id?: string
          publication_story_id?: string
          published_at?: string
          title?: string
          url?: string
        }
        Relationships: []
      }
      proof_tenants: {
        Row: {
          id: string
          name: string
          webhook_url: string | null
          webhook_secret: string | null
          lob_api_key: string | null
          rate_limits: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          webhook_url?: string | null
          webhook_secret?: string | null
          lob_api_key?: string | null
          rate_limits?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          webhook_url?: string | null
          webhook_secret?: string | null
          lob_api_key?: string | null
          rate_limits?: Json | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      proof_webhook_deliveries: {
        Row: {
          id: string
          tenant_id: string
          communication_id: string | null
          event_type: string
          event_id: string
          payload: Json
          status: string
          attempts: number
          next_retry_at: string | null
          response_code: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          communication_id?: string | null
          event_type: string
          event_id: string
          payload: Json
          status?: string
          attempts?: number
          next_retry_at?: string | null
          response_code?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tenant_id?: string
          communication_id?: string | null
          event_type?: string
          event_id?: string
          payload?: Json
          status?: string
          attempts?: number
          next_retry_at?: string | null
          response_code?: number | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proof_webhook_deliveries_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "proof_tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proof_webhook_deliveries_communication_id_fkey"
            columns: ["communication_id"]
            isOneToOne: false
            referencedRelation: "proof_communications"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_buckets: {
        Row: {
          id: string
          bucket_key: string
          timestamps: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          bucket_key: string
          timestamps?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          bucket_key?: string
          timestamps?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      secure_documents: {
        Row: {
          id: string
          owner_id: string
          workflow_id: string
          consent_id: string
          original_filename: string | null
          safe_filename: string | null
          storage_path: string
          mime_type: string | null
          size_bytes: number | null
          sha256: string | null
          security_status: string
          scanner_name: string | null
          scanner_result: Json | null
          scanned_at: string | null
          scan_attempts: number
          last_scan_error: string | null
          deletion_attempts: number
          last_deletion_error: string | null
          retention_until: string
          deletion_requested_at: string | null
          deleted_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          workflow_id: string
          consent_id: string
          original_filename?: string | null
          safe_filename?: string | null
          storage_path: string
          mime_type?: string | null
          size_bytes?: number | null
          sha256?: string | null
          security_status?: string
          scanner_name?: string | null
          scanner_result?: Json | null
          scanned_at?: string | null
          scan_attempts?: number
          last_scan_error?: string | null
          deletion_attempts?: number
          last_deletion_error?: string | null
          retention_until?: string
          deletion_requested_at?: string | null
          deleted_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          workflow_id?: string
          consent_id?: string
          original_filename?: string | null
          safe_filename?: string | null
          storage_path?: string
          mime_type?: string | null
          size_bytes?: number | null
          sha256?: string | null
          security_status?: string
          scanner_name?: string | null
          scanner_result?: Json | null
          scanned_at?: string | null
          scan_attempts?: number
          last_scan_error?: string | null
          deletion_attempts?: number
          last_deletion_error?: string | null
          retention_until?: string
          deletion_requested_at?: string | null
          deleted_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "secure_documents_consent_id_fkey"
            columns: ["consent_id"]
            isOneToOne: false
            referencedRelation: "document_consents"
            referencedColumns: ["id"]
          },
        ]
      }
      security_events: {
        Row: {
          id: number
          owner_id: string | null
          document_id: string | null
          event_type: string
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: number
          owner_id?: string | null
          document_id?: string | null
          event_type: string
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: number
          owner_id?: string | null
          document_id?: string | null
          event_type?: string
          metadata?: Json
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "security_events_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "secure_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          created_at: string
          id: string
          label: string
          metadata: Json | null
          order_id: string
          type: string
          vertical_slug: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          metadata?: Json | null
          order_id: string
          type: string
          vertical_slug?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          metadata?: Json | null
          order_id?: string
          type?: string
          vertical_slug?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          admin_notes: string | null
          created_at: string
          delivered_at: string | null
          document_sha256: string | null
          expected_delivery_date: string | null
          last_tracking_event: Json | null
          tracking_number: string | null
          email: string
          file_name: string
          file_size_bytes: number
          id: string
          lob_letter_id: string | null
          lookup_token: string
          mailed_at: string | null
          page_count: number
          paid_at: string | null
          pdf_storage_path: string
          price_cents: number
          recipient_city: string
          recipient_line1: string
          recipient_line2: string | null
          recipient_name: string
          recipient_postal: string
          recipient_state: string
          sender_city: string
          sender_line1: string
          sender_line2: string | null
          sender_name: string
          sender_postal: string
          sender_state: string
          status: Database["public"]["Enums"]["order_status"]
          stripe_session_id: string | null
          updated_at: string
          color: boolean
          mail_class: string
          letter_text: string | null
          vertical_slug: string | null
          vertical_metadata: Json | null
          scheduled_delivery_date: string | null
          workflow_case_id: string | null
          case_approval_id: string | null
          approved_packet_sha256: string | null
          approved_price_cents: number | null
          payment_execution_key: string | null
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          delivered_at?: string | null
          document_sha256?: string | null
          expected_delivery_date?: string | null
          last_tracking_event?: Json | null
          tracking_number?: string | null
          email: string
          file_name: string
          file_size_bytes: number
          id?: string
          lob_letter_id?: string | null
          lookup_token: string
          mailed_at?: string | null
          page_count: number
          paid_at?: string | null
          pdf_storage_path: string
          price_cents: number
          recipient_city: string
          recipient_line1: string
          recipient_line2?: string | null
          recipient_name: string
          recipient_postal: string
          recipient_state: string
          sender_city: string
          sender_line1: string
          sender_line2?: string | null
          sender_name: string
          sender_postal: string
          sender_state: string
          status?: Database["public"]["Enums"]["order_status"]
          stripe_session_id?: string | null
          updated_at?: string
          color?: boolean
          mail_class?: string
          letter_text?: string | null
          vertical_slug?: string | null
          vertical_metadata?: Json | null
          scheduled_delivery_date?: string | null
          workflow_case_id?: string | null
          case_approval_id?: string | null
          approved_packet_sha256?: string | null
          approved_price_cents?: number | null
          payment_execution_key?: string | null
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          delivered_at?: string | null
          document_sha256?: string | null
          expected_delivery_date?: string | null
          last_tracking_event?: Json | null
          tracking_number?: string | null
          email?: string
          file_name?: string
          file_size_bytes?: number
          id?: string
          lob_letter_id?: string | null
          lookup_token?: string
          mailed_at?: string | null
          page_count?: number
          paid_at?: string | null
          pdf_storage_path?: string
          price_cents?: number
          recipient_city?: string
          recipient_line1?: string
          recipient_line2?: string | null
          recipient_name?: string
          recipient_postal?: string
          recipient_state?: string
          sender_city?: string
          sender_line1?: string
          sender_line2?: string | null
          sender_name?: string
          sender_postal?: string
          sender_state?: string
          status?: Database["public"]["Enums"]["order_status"]
          stripe_session_id?: string | null
          updated_at?: string
          color?: boolean
          mail_class?: string
          letter_text?: string | null
          vertical_slug?: string | null
          vertical_metadata?: Json | null
          scheduled_delivery_date?: string | null
          workflow_case_id?: string | null
          case_approval_id?: string | null
          approved_packet_sha256?: string | null
          approved_price_cents?: number | null
          payment_execution_key?: string | null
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

      user_profiles: {
        Row: {
          id: string
          full_name: string | null
          phone: string | null
          company: string | null
          marketing_opt_in: boolean
          default_sender_name: string | null
          default_sender_line1: string | null
          default_sender_line2: string | null
          default_sender_city: string | null
          default_sender_state: string | null
          default_sender_postal: string | null
          default_recipient_name: string | null
          default_recipient_line1: string | null
          default_recipient_line2: string | null
          default_recipient_city: string | null
          default_recipient_state: string | null
          default_recipient_postal: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          phone?: string | null
          company?: string | null
          marketing_opt_in?: boolean
          default_sender_name?: string | null
          default_sender_line1?: string | null
          default_sender_line2?: string | null
          default_sender_city?: string | null
          default_sender_state?: string | null
          default_sender_postal?: string | null
          default_recipient_name?: string | null
          default_recipient_line1?: string | null
          default_recipient_line2?: string | null
          default_recipient_city?: string | null
          default_recipient_state?: string | null
          default_recipient_postal?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          phone?: string | null
          company?: string | null
          marketing_opt_in?: boolean
          default_sender_name?: string | null
          default_sender_line1?: string | null
          default_sender_line2?: string | null
          default_sender_city?: string | null
          default_sender_state?: string | null
          default_sender_postal?: string | null
          default_recipient_name?: string | null
          default_recipient_line1?: string | null
          default_recipient_line2?: string | null
          default_recipient_city?: string | null
          default_recipient_state?: string | null
          default_recipient_postal?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      resolve_matter_state: {
        Row: { matter_id: string; owner_id: string; resolution_workflow_id: string; state: string; facts: Json; created_at: string; updated_at: string }
        Insert: { matter_id: string; owner_id: string; resolution_workflow_id: string; state?: string; facts?: Json; created_at?: string; updated_at?: string }
        Update: { matter_id?: string; owner_id?: string; resolution_workflow_id?: string; state?: string; facts?: Json; updated_at?: string }
        Relationships: []
      }
      resolve_evidence: {
        Row: { id: string; matter_id: string; owner_id: string; kind: string; title: string; data: Json; secure_document_id: string | null; verified: boolean; created_at: string }
        Insert: { id?: string; matter_id: string; owner_id: string; kind: string; title: string; data?: Json; secure_document_id?: string | null; verified?: boolean; created_at?: string }
        Update: { kind?: string; title?: string; data?: Json; secure_document_id?: string | null; verified?: boolean }
        Relationships: []
      }
      resolve_actions: {
        Row: { id: string; matter_id: string; owner_id: string; capability_id: string; provider_id: string; status: string; request: Json; preview: Json; provider_reference: string | null; idempotency_key: string; approved_at: string | null; executed_at: string | null; error: Json | null; created_at: string; updated_at: string }
        Insert: { id?: string; matter_id: string; owner_id: string; capability_id: string; provider_id: string; status?: string; request?: Json; preview?: Json; provider_reference?: string | null; idempotency_key: string; approved_at?: string | null; executed_at?: string | null; error?: Json | null; created_at?: string; updated_at?: string }
        Update: { status?: string; provider_reference?: string | null; approved_at?: string | null; executed_at?: string | null; error?: Json | null; updated_at?: string }
        Relationships: []
      }
      resolve_deadlines: {
        Row: { id: string; matter_id: string; owner_id: string; action_id: string | null; kind: string; due_at: string; status: string; description: string; created_at: string; updated_at: string }
        Insert: { id?: string; matter_id: string; owner_id: string; action_id?: string | null; kind: string; due_at: string; status?: string; description: string; created_at?: string; updated_at?: string }
        Update: { status?: string; updated_at?: string }
        Relationships: []
      }
      resolve_outcomes: {
        Row: { id: string; matter_id: string; owner_id: string; action_id: string | null; status: string; summary: string; recovered_cents: number | null; provider_reference: string | null; metadata: Json; created_at: string }
        Insert: { id?: string; matter_id: string; owner_id: string; action_id?: string | null; status: string; summary: string; recovered_cents?: number | null; provider_reference?: string | null; metadata?: Json; created_at?: string }
        Update: never
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_factory_job: {
        Args: {
          p_job_id: string
          p_status: string
          p_stage: string
          p_problem: string
          p_job_json: Json
          p_actor_id?: string | null
        }
        Returns: FactoryJobRow
      }
      transition_factory_job: {
        Args: {
          p_job_id: string
          p_expected_revision: number
          p_status: string
          p_stage: string
          p_selected_workflow_id: string | null
          p_job_json: Json
          p_event_type: string
          p_from_stage: string
          p_to_stage: string
          p_event_data: Json
          p_actor_id?: string | null
        }
        Returns: FactoryJobRow
      }
      write_saved_mailing_address: {
        Args: { p_owner: string; p_id: string; p_revision: number; p_kind: string; p_label: string;
          p_address: Json; p_verification: Json; p_default: boolean; p_archive: boolean }
        Returns: SavedMailingAddressRow[]
      }
      approve_mcp_direct_mail: {
        Args: {
          p_order_id: string
          p_owner_id: string
          p_packet_sha256: string
          p_total_cents: number
          p_mailing_snapshot: Json
        }
        Returns: boolean
      }
      claim_scheduled_mailing_payment: {
        Args: {
          p_schedule_id: string
          p_owner_id: string
          p_amount_cents: number
        }
        Returns: number
      }
      claim_secure_document_for_scan: {
        Args: { p_document_id: string; p_owner_id: string }
        Returns: Database["public"]["Tables"]["secure_documents"]["Row"][]
      }
      claim_notification_delivery: {
        Args: {
          p_idempotency_key: string
          p_now: string
        }
        Returns: boolean
      }
      get_user_entitlements: {
        Args: { p_user_id: string }
        Returns: {
          assignment_id: string
          expires_at: string
          is_user_level: boolean
          policy_id: string
          policy_slug: string
        }[]
      }
      match_publication_story_memory: {
        Args: {
          p_embedding: string
          p_limit?: number
          p_publication_id: string
        }
        Returns: {
          publication_story_id: string
          published_at: string
          similarity: number
        }[]
      }
      record_case_analysis: {
        Args: {
          p_case_id: string
          p_document_id: string
          p_model: string
          p_result: Json
        }
        Returns: Database["public"]["Tables"]["case_analyses"]["Row"]
      }
      case_packet_documents: {
        Args: {
          p_case_id: string
        }
        Returns: {
          document_id: string
          role: string
          evidence_kind: string | null
          page_count: number | null
          position: number
          sha256: string
          storage_path: string
          safe_filename: string
          mime_type: string
        }[]
      }
      approve_case_packet: {
        Args: {
          p_case_id: string
          p_packet_sha256: string
          p_manifest: Json
          p_response_pages: number
          p_supporting_pages: number
          p_recipient: Json
          p_mail_class: string
          p_quote: Json
        }
        Returns: Database["public"]["Tables"]["case_approvals"]["Row"]
      }
      claim_secure_documents_for_scan: {
        Args: {
          batch_limit?: number
        }
        Returns: Database["public"]["Tables"]["secure_documents"]["Row"][]
      }
      claim_secure_documents_for_deletion: {
        Args: {
          batch_limit?: number
        }
        Returns: Database["public"]["Tables"]["secure_documents"]["Row"][]
      }
      request_secure_document_deletion: {
        Args: {
          document_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      order_status:
        | "draft"
        | "paid"
        | "submitted_to_provider"
        | "provider_processing"
        | "mailed"
        | "in_transit"
        | "delivered"
        | "failed"
        | "uploaded"
        | "priced"
        | "checkout_created"
        | "paid_pending_manual_fulfillment"
        | "manual_fulfillment_in_progress"
        | "cancelled"
        | "refunded"
        | "failed_payment"
        | "failed_fulfillment"
        | "returned"
        | "failed_provider_submission"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
      order_status: [
        "draft",
        "paid",
        "submitted_to_provider",
        "provider_processing",
        "mailed",
        "in_transit",
        "delivered",
        "failed",
        "uploaded",
        "priced",
        "checkout_created",
        "paid_pending_manual_fulfillment",
        "manual_fulfillment_in_progress",
        "cancelled",
        "refunded",
        "failed_payment",
        "failed_fulfillment",
        "returned",
        "failed_provider_submission",
      ],
    },
  },
} as const
