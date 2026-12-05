"use server";

import { createClient } from "@supabase/supabase-js";
import { getCurrentUserProfile } from "@/actions/admin/core";
import crypto from "crypto";

export type McpRole = "viewer" | "erp_editor" | "developer" | "owner";

export interface McpUserRow {
  id: string;
  user_name: string;
  email: string;
  role: McpRole;
  token_prefix: string;
  is_blocked: boolean;
  blocked_reason: string | null;
  blocked_at: string | null;
  blocked_by: string | null;
  rate_limit_5m: number;
  expires_at: string | null;
  last_used_at: string | null;
  last_client_ip: string | null;
  created_at: string;
}

export interface McpSystemControlsRow {
  id: number;
  disable_all_writes: boolean;
  disable_all_mcp: boolean;
  reason: string | null;
  updated_by_name: string | null;
  updated_at: string;
}

export interface McpAuditLogRow {
  id: string;
  created_at: string;
  auth_user_name: string;
  auth_email: string;
  auth_role: string;
  client_ip: string | null;
  tool_name: string;
  target_domain: string;
  confirm_mode: string;
  status: string;
  ai_name: string | null;
  user_name_claimed: string | null;
  change_summary: string | null;
  payload_snapshot: Record<string, unknown> | null;
  error_message: string | null;
}

function getErrMsg(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

const VALID_ROLES: McpRole[] = ["viewer", "erp_editor", "developer", "owner"];
const AUDIT_RETENTION_DAYS = 90;
const AUDIT_PAGE_SIZE = 50;
let lastAdminLogCleanupAt = 0;

async function pruneOldAuditLogsIfNeeded(supabase: ReturnType<typeof getFinanceSupabase>) {
  const now = Date.now();
  if (now - lastAdminLogCleanupAt < 24 * 60 * 60 * 1000) return;
  lastAdminLogCleanupAt = now;
  const cutoffIso = new Date(now - AUDIT_RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  await supabase.from("mcp_audit_logs").delete().lt("created_at", cutoffIso);
}

function getFinanceSupabase() {
  const url = process.env.NEXT_PUBLIC_FINANCE_SUPABASE_URL || "";
  const key = process.env.FINANCE_SUPABASE_SERVICE_ROLE_KEY || "";
  if (!url || !key) {
    throw new Error("Finance Supabase credentials are not configured.");
  }
  return createClient(url, key);
}

async function requireAdministrator() {
  const authRes = await getCurrentUserProfile();
  if (!authRes.success || authRes.profile?.role !== "administrator") {
    return {
      ok: false as const,
      error: "Unauthorized access. Strict administrator privileges required.",
    };
  }
  return {
    ok: true as const,
    adminName: authRes.profile.full_name || authRes.profile.email || "Administrator",
    adminEmail: authRes.profile.email || "admin@goalsfloors.com",
  };
}

function generateRoleToken(role: McpRole): { rawToken: string; tokenHash: string; tokenPrefix: string } {
  const tagMap: Record<McpRole, string> = {
    owner: "own",
    developer: "dev",
    erp_editor: "erp",
    viewer: "vwr",
  };
  const rawToken = `gf_${tagMap[role]}_${crypto.randomBytes(24).toString("hex")}`;
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const tokenPrefix = rawToken.slice(0, 14);
  return { rawToken, tokenHash, tokenPrefix };
}

async function recordAdminAudit(params: {
  adminName: string;
  adminEmail: string;
  toolName: string;
  summary: string;
  payload?: Record<string, unknown>;
  status?: "success" | "error";
  errorMessage?: string;
}) {
  try {
    const supabase = getFinanceSupabase();
    await supabase.from("mcp_audit_logs").insert({
      auth_user_name: params.adminName,
      auth_email: params.adminEmail,
      auth_role: "owner",
      tool_name: params.toolName,
      target_domain: "admin",
      confirm_mode: "executed",
      status: params.status || "success",
      ai_name: "Admin Panel UI",
      user_name_claimed: params.adminName,
      change_summary: params.summary.slice(0, 250),
      payload_snapshot: params.payload || null,
      error_message: params.errorMessage || null,
    });
  } catch (err) {
    console.warn("[MCP Admin Audit] Non-fatal log write failure:", err);
  }
}

export async function getMcpDashboardData() {
  try {
    const auth = await requireAdministrator();
    if (!auth.ok) return { success: false, error: auth.error };

    const supabase = getFinanceSupabase();
    await pruneOldAuditLogsIfNeeded(supabase);

    const [usersRes, controlsRes, logsRes] = await Promise.all([
      supabase
        .from("mcp_users")
        .select("id, user_name, email, role, token_prefix, is_blocked, blocked_reason, blocked_at, blocked_by, rate_limit_5m, expires_at, last_used_at, last_client_ip, created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("mcp_system_controls")
        .select("id, disable_all_writes, disable_all_mcp, reason, updated_by_name, updated_at")
        .eq("id", 1)
        .maybeSingle(),
      supabase
        .from("mcp_audit_logs")
        .select(
          "id, created_at, auth_user_name, auth_email, auth_role, client_ip, tool_name, target_domain, confirm_mode, status, ai_name, user_name_claimed, change_summary, payload_snapshot, error_message",
          { count: "exact" }
        )
        .order("created_at", { ascending: false })
        .range(0, AUDIT_PAGE_SIZE - 1),
    ]);

    if (usersRes.error) throw new Error(`mcp_users: ${usersRes.error.message}`);
    if (controlsRes.error) throw new Error(`mcp_system_controls: ${controlsRes.error.message}`);
    if (logsRes.error) throw new Error(`mcp_audit_logs: ${logsRes.error.message}`);

    const totalLogs = logsRes.count ?? (logsRes.data?.length || 0);
    const logs = (logsRes.data || []) as McpAuditLogRow[];

    return {
      success: true,
      admin: { name: auth.adminName, email: auth.adminEmail },
      users: (usersRes.data || []) as McpUserRow[],
      controls: (controlsRes.data || {
        id: 1,
        disable_all_writes: false,
        disable_all_mcp: false,
        reason: "Initial setup",
        updated_by_name: null,
        updated_at: new Date().toISOString(),
      }) as McpSystemControlsRow,
      logs,
      totalLogs,
      hasMoreLogs: logs.length < totalLogs,
    };
  } catch (error: unknown) {
    console.error("[getMcpDashboardData] Error:", error);
    return { success: false, error: getErrMsg(error, "Failed to load MCP dashboard data.") };
  }
}

export async function checkMcpServerHealth(endpointUrl?: string) {
  try {
    const auth = await requireAdministrator();
    if (!auth.ok) return { success: false, error: auth.error };

    const target = endpointUrl?.trim() || "https://mcp.goalsfloors.com/health";
    const parsed = new URL(target);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { success: false, error: "Invalid health URL protocol." };
    }

    const started = Date.now();
    const res = await fetch(parsed.toString(), {
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
    const latencyMs = Date.now() - started;
    const body = await res.json().catch(() => null);

    return {
      success: res.ok,
      status: res.status,
      latencyMs,
      message: body?.message || (res.ok ? "Online" : `HTTP ${res.status}`),
    };
  } catch (error: unknown) {
    return {
      success: false,
      status: 0,
      latencyMs: 0,
      message: getErrMsg(error, "Unreachable"),
    };
  }
}

export async function createMcpUser(input: {
  user_name: string;
  email: string;
  role: McpRole;
  rate_limit_5m?: number;
  expires_in_days?: number | null;
}) {
  try {
    const auth = await requireAdministrator();
    if (!auth.ok) return { success: false, error: auth.error };

    const userName = String(input.user_name || "").trim();
    const email = String(input.email || "").trim().toLowerCase();
    const role = input.role;
    const rateLimit = Math.min(Math.max(Math.trunc(Number(input.rate_limit_5m) || 50), 1), 1000);

    if (userName.length < 2 || userName.length > 80) {
      return { success: false, error: "User name must be between 2 and 80 characters." };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { success: false, error: "Please enter a valid Gmail / email address." };
    }
    if (!VALID_ROLES.includes(role)) {
      return { success: false, error: "Invalid role selected." };
    }

    let expiresAt: string | null = null;
    if (input.expires_in_days && Number(input.expires_in_days) > 0) {
      const days = Math.min(Math.trunc(Number(input.expires_in_days)), 3650);
      expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    }

    const { rawToken, tokenHash, tokenPrefix } = generateRoleToken(role);
    const supabase = getFinanceSupabase();

    const { data, error } = await supabase
      .from("mcp_users")
      .insert({
        user_name: userName,
        email,
        role,
        token_hash: tokenHash,
        token_prefix: tokenPrefix,
        rate_limit_5m: rateLimit,
        expires_at: expiresAt,
      })
      .select("id, user_name, email, role, token_prefix, is_blocked, blocked_reason, blocked_at, blocked_by, rate_limit_5m, expires_at, last_used_at, last_client_ip, created_at")
      .single();

    if (error) {
      if (error.code === "23505") {
        return { success: false, error: `A user with email "${email}" already exists.` };
      }
      throw new Error(error.message);
    }

    await recordAdminAudit({
      adminName: auth.adminName,
      adminEmail: auth.adminEmail,
      toolName: "admin_create_mcp_user",
      summary: `Created MCP user ${userName} (${email}) with role "${role}"`,
      payload: { email, role, rate_limit_5m: rateLimit, expires_at: expiresAt },
    });

    return {
      success: true,
      user: data as McpUserRow,
      oneTimeToken: rawToken,
    };
  } catch (error: unknown) {
    console.error("[createMcpUser] Error:", error);
    return { success: false, error: getErrMsg(error, "Failed to create MCP user.") };
  }
}

export async function rotateMcpUserToken(userId: string) {
  try {
    const auth = await requireAdministrator();
    if (!auth.ok) return { success: false, error: auth.error };

    const supabase = getFinanceSupabase();
    const { data: existing, error: fetchErr } = await supabase
      .from("mcp_users")
      .select("id, user_name, email, role")
      .eq("id", userId)
      .single();

    if (fetchErr || !existing) {
      return { success: false, error: "User not found." };
    }

    const role = existing.role as McpRole;
    const { rawToken, tokenHash, tokenPrefix } = generateRoleToken(role);

    const { data: updated, error: updErr } = await supabase
      .from("mcp_users")
      .update({
        token_hash: tokenHash,
        token_prefix: tokenPrefix,
      })
      .eq("id", userId)
      .select("id, user_name, email, role, token_prefix, is_blocked, blocked_reason, blocked_at, blocked_by, rate_limit_5m, expires_at, last_used_at, last_client_ip, created_at")
      .single();

    if (updErr) throw new Error(updErr.message);

    await recordAdminAudit({
      adminName: auth.adminName,
      adminEmail: auth.adminEmail,
      toolName: "admin_rotate_mcp_token",
      summary: `Rotated MCP token for ${existing.user_name} (${existing.email})`,
      payload: { email: existing.email, new_prefix: tokenPrefix },
    });

    return {
      success: true,
      user: updated as McpUserRow,
      oneTimeToken: rawToken,
    };
  } catch (error: unknown) {
    console.error("[rotateMcpUserToken] Error:", error);
    return { success: false, error: getErrMsg(error, "Failed to rotate token.") };
  }
}

export async function updateMcpUserAccess(input: {
  userId: string;
  role?: McpRole;
  is_blocked?: boolean;
  blocked_reason?: string;
  rate_limit_5m?: number;
}) {
  try {
    const auth = await requireAdministrator();
    if (!auth.ok) return { success: false, error: auth.error };

    const supabase = getFinanceSupabase();
    const { data: target, error: findErr } = await supabase
      .from("mcp_users")
      .select("id, user_name, email, role, is_blocked")
      .eq("id", input.userId)
      .single();

    if (findErr || !target) {
      return { success: false, error: "Target user not found." };
    }

    // Prevent locking out the very last active owner
    const demotingOwner = target.role === "owner" && input.role && input.role !== "owner";
    const blockingOwner = target.role === "owner" && input.is_blocked === true;
    if (demotingOwner || blockingOwner) {
      const { data: otherOwners } = await supabase
        .from("mcp_users")
        .select("id")
        .eq("role", "owner")
        .eq("is_blocked", false)
        .neq("id", target.id);

      if (!otherOwners || otherOwners.length === 0) {
        return {
          success: false,
          error: "Cannot block or demote the last active Owner. Promote another Owner first.",
        };
      }
    }

    const updates: Record<string, unknown> = {};
    if (input.role !== undefined) {
      if (!VALID_ROLES.includes(input.role)) {
        return { success: false, error: "Invalid role." };
      }
      updates.role = input.role;
    }
    if (typeof input.is_blocked === "boolean") {
      updates.is_blocked = input.is_blocked;
      updates.blocked_reason = input.is_blocked
        ? String(input.blocked_reason || "Blocked by Administrator via Admin Panel").slice(0, 200)
        : null;
      updates.blocked_at = input.is_blocked ? new Date().toISOString() : null;
      updates.blocked_by = input.is_blocked ? auth.adminName : null;
    }
    if (input.rate_limit_5m !== undefined) {
      const rl = Math.trunc(Number(input.rate_limit_5m));
      if (!Number.isFinite(rl) || rl < 1 || rl > 1000) {
        return { success: false, error: "Rate limit must be between 1 and 1000 req / 5 min." };
      }
      updates.rate_limit_5m = rl;
    }

    if (Object.keys(updates).length === 0) {
      return { success: false, error: "No updates provided." };
    }

    const { data: updated, error: updErr } = await supabase
      .from("mcp_users")
      .update(updates)
      .eq("id", input.userId)
      .select("id, user_name, email, role, token_prefix, is_blocked, blocked_reason, blocked_at, blocked_by, rate_limit_5m, expires_at, last_used_at, last_client_ip, created_at")
      .single();

    if (updErr) throw new Error(updErr.message);

    await recordAdminAudit({
      adminName: auth.adminName,
      adminEmail: auth.adminEmail,
      toolName: "admin_manage_mcp_user",
      summary: `Updated ${target.email}: ${Object.keys(updates).join(", ")}`,
      payload: { target_email: target.email, updates },
    });

    return { success: true, user: updated as McpUserRow };
  } catch (error: unknown) {
    console.error("[updateMcpUserAccess] Error:", error);
    return { success: false, error: getErrMsg(error, "Failed to update user access.") };
  }
}

export async function deleteMcpUser(userId: string) {
  try {
    const auth = await requireAdministrator();
    if (!auth.ok) return { success: false, error: auth.error };

    const supabase = getFinanceSupabase();
    const { data: target, error: findErr } = await supabase
      .from("mcp_users")
      .select("id, user_name, email, role")
      .eq("id", userId)
      .single();

    if (findErr || !target) {
      return { success: false, error: "User not found." };
    }

    if (target.role === "owner") {
      const { data: otherOwners } = await supabase
        .from("mcp_users")
        .select("id")
        .eq("role", "owner")
        .eq("is_blocked", false)
        .neq("id", target.id);

      if (!otherOwners || otherOwners.length === 0) {
        return { success: false, error: "Cannot delete the last active Owner." };
      }
    }

    const { error: delErr } = await supabase.from("mcp_users").delete().eq("id", userId);
    if (delErr) throw new Error(delErr.message);

    await recordAdminAudit({
      adminName: auth.adminName,
      adminEmail: auth.adminEmail,
      toolName: "admin_delete_mcp_user",
      summary: `Deleted MCP user ${target.user_name} (${target.email})`,
      payload: { email: target.email, role: target.role },
    });

    return { success: true };
  } catch (error: unknown) {
    console.error("[deleteMcpUser] Error:", error);
    return { success: false, error: getErrMsg(error, "Failed to delete user.") };
  }
}

export async function updateMcpSystemControls(input: {
  disable_all_writes: boolean;
  disable_all_mcp: boolean;
  reason: string;
}) {
  try {
    const auth = await requireAdministrator();
    if (!auth.ok) return { success: false, error: auth.error };

    const reason = String(input.reason || "").trim() || "Updated from Admin Panel";
    const supabase = getFinanceSupabase();

    const { data, error } = await supabase
      .from("mcp_system_controls")
      .update({
        disable_all_writes: Boolean(input.disable_all_writes),
        disable_all_mcp: Boolean(input.disable_all_mcp),
        reason: reason.slice(0, 250),
        updated_by_name: auth.adminName,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1)
      .select("id, disable_all_writes, disable_all_mcp, reason, updated_by_name, updated_at")
      .single();

    if (error) throw new Error(error.message);

    await recordAdminAudit({
      adminName: auth.adminName,
      adminEmail: auth.adminEmail,
      toolName: "admin_set_kill_switch",
      summary: `Kill-switch updated: writes_disabled=${Boolean(input.disable_all_writes)}, all_disabled=${Boolean(input.disable_all_mcp)}`,
      payload: {
        disable_all_writes: Boolean(input.disable_all_writes),
        disable_all_mcp: Boolean(input.disable_all_mcp),
        reason,
      },
    });

    return { success: true, controls: data as McpSystemControlsRow };
  } catch (error: unknown) {
    console.error("[updateMcpSystemControls] Error:", error);
    return { success: false, error: getErrMsg(error, "Failed to update kill-switches.") };
  }
}

export async function fetchMcpAuditLogs(filters?: {
  domain?: string;
  status?: string;
  search?: string;
  limit?: number;
  offset?: number;
}) {
  try {
    const auth = await requireAdministrator();
    if (!auth.ok) return { success: false, error: auth.error };

    const supabase = getFinanceSupabase();
    const limit = Math.min(Math.max(Number(filters?.limit) || AUDIT_PAGE_SIZE, 1), 100);
    const offset = Math.max(Math.trunc(Number(filters?.offset) || 0), 0);

    let query = supabase
      .from("mcp_audit_logs")
      .select(
        "id, created_at, auth_user_name, auth_email, auth_role, client_ip, tool_name, target_domain, confirm_mode, status, ai_name, user_name_claimed, change_summary, payload_snapshot, error_message",
        { count: "exact" }
      )
      .order("created_at", { ascending: false });

    if (filters?.domain && filters.domain !== "all") {
      query = query.eq("target_domain", filters.domain);
    }
    if (filters?.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }
    if (filters?.search && filters.search.trim()) {
      const term = filters.search.trim();
      query = query.or(
        `auth_user_name.ilike.%${term}%,auth_email.ilike.%${term}%,tool_name.ilike.%${term}%,ai_name.ilike.%${term}%,change_summary.ilike.%${term}%`
      );
    }

    const { data, error, count } = await query.range(offset, offset + limit - 1);
    if (error) throw new Error(error.message);

    const rows = (data || []) as McpAuditLogRow[];
    const totalCount = count ?? offset + rows.length;

    return {
      success: true,
      logs: rows,
      totalCount,
      hasMore: offset + rows.length < totalCount,
    };
  } catch (error: unknown) {
    console.error("[fetchMcpAuditLogs] Error:", error);
    return { success: false, error: getErrMsg(error, "Failed to fetch audit logs.") };
  }
}
