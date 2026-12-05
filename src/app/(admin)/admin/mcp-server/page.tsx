"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  checkMcpServerHealth,
  createMcpUser,
  deleteMcpUser,
  fetchMcpAuditLogs,
  getMcpDashboardData,
  rotateMcpUserToken,
  updateMcpSystemControls,
  updateMcpUserAccess,
  type McpAuditLogRow,
  type McpRole,
  type McpSystemControlsRow,
  type McpUserRow,
} from "@/actions/admin/mcp-settings";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Eye,
  KeyRound,
  Loader2,
  Lock,
  Network,
  Plus,
  RefreshCw,
  ScrollText,
  Search,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  Users,
  X,
} from "lucide-react";

type TabId = "users" | "controls" | "logs" | "connect";
type AiClientId = "claude" | "chatgpt" | "gemini" | "grok" | "desktop";

const ROLE_META: Record<
  McpRole,
  { label: string; summary: string; badgeClass: string; defaultLimit: number }
> = {
  viewer: {
    label: "Viewer (Read-Only)",
    summary: "Can read Website, ERP & GMB analytics. Cannot modify anything.",
    badgeClass:
      "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    defaultLimit: 30,
  },
  erp_editor: {
    label: "ERP Editor",
    summary: "Read all + ERP writes only. GMB writes and Admin tools blocked.",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/30",
    defaultLimit: 50,
  },
  developer: {
    label: "Developer",
    summary: "Read all + GMB safe writes + ERP writes. Admin controls blocked.",
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:border-violet-500/30",
    defaultLimit: 100,
  },
  owner: {
    label: "Owner (Full Control)",
    summary: "Full Read/Write + Block users + Kill-Switches + Audit Logs.",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30",
    defaultLimit: 200,
  },
};

function formatTime(iso: string | null | undefined): string {
  if (!iso) return "Never";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function McpServerPage() {
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  const [users, setUsers] = useState<McpUserRow[]>([]);
  const [controls, setControls] = useState<McpSystemControlsRow | null>(null);
  const [logs, setLogs] = useState<McpAuditLogRow[]>([]);
  const [totalLogs, setTotalLogs] = useState(0);
  const [hasMoreLogs, setHasMoreLogs] = useState(false);
  const [adminInfo, setAdminInfo] = useState<{ name: string; email: string } | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>("users");
  const [selectedAI, setSelectedAI] = useState<AiClientId>("claude");

  const [healthState, setHealthState] = useState<{
    checking: boolean;
    ok: boolean | null;
    latencyMs?: number;
    message?: string;
  }>({ checking: false, ok: null });

  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  }, []);

  const [showAddModal, setShowAddModal] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);
  const [newUserForm, setNewUserForm] = useState<{
    user_name: string;
    email: string;
    role: McpRole;
    rate_limit_5m: number;
    expires_in_days: string;
  }>({
    user_name: "",
    email: "",
    role: "viewer",
    rate_limit_5m: 30,
    expires_in_days: "",
  });

  const [revealedSecret, setRevealedSecret] = useState<{
    userName: string;
    email: string;
    role: McpRole;
    token: string;
    mode: "created" | "rotated";
  } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [rateEdits, setRateEdits] = useState<Record<string, number>>({});

  const [killReason, setKillReason] = useState("");
  const [savingControls, setSavingControls] = useState(false);

  const [logDomain, setLogDomain] = useState("all");
  const [logStatus, setLogStatus] = useState("all");
  const [logSearch, setLogSearch] = useState("");
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [loadingMoreLogs, setLoadingMoreLogs] = useState(false);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    const res = await getMcpDashboardData();
    if (!res.success) {
      setAccessError(res.error || "Access Denied");
      setLoading(false);
      return;
    }

    const loadedLogs = res.logs || [];
    setUsers(res.users || []);
    setControls(res.controls || null);
    setLogs(loadedLogs);
    setTotalLogs(res.totalLogs ?? loadedLogs.length);
    setHasMoreLogs(Boolean(res.hasMoreLogs));
    setAdminInfo(res.admin || null);
    const initialRates: Record<string, number> = {};
    for (const u of res.users || []) {
      initialRates[u.id] = u.rate_limit_5m;
    }
    setRateEdits(initialRates);
    setLoading(false);
  }, []);

  const runHealthCheck = useCallback(async () => {
    setHealthState((s) => ({ ...s, checking: true }));
    const res = await checkMcpServerHealth();
    setHealthState({
      checking: false,
      ok: res.success,
      latencyMs: res.latencyMs,
      message: res.message,
    });
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const [dashRes, healthRes] = await Promise.all([
        getMcpDashboardData(),
        checkMcpServerHealth(),
      ]);
      if (!active) return;

      if (!dashRes.success) {
        setAccessError(dashRes.error || "Access Denied");
      } else {
        const loadedLogs = dashRes.logs || [];
        setUsers(dashRes.users || []);
        setControls(dashRes.controls || null);
        setLogs(loadedLogs);
        setTotalLogs(dashRes.totalLogs ?? loadedLogs.length);
        setHasMoreLogs(Boolean(dashRes.hasMoreLogs));
        setAdminInfo(dashRes.admin || null);
        const initialRates: Record<string, number> = {};
        for (const u of dashRes.users || []) {
          initialRates[u.id] = u.rate_limit_5m;
        }
        setRateEdits(initialRates);
      }

      setHealthState({
        checking: false,
        ok: healthRes.success,
        latencyMs: healthRes.latencyMs,
        message: healthRes.message,
      });
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    const res = await createMcpUser({
      user_name: newUserForm.user_name,
      email: newUserForm.email,
      role: newUserForm.role,
      rate_limit_5m: newUserForm.rate_limit_5m,
      expires_in_days: newUserForm.expires_in_days ? Number(newUserForm.expires_in_days) : null,
    });
    setCreatingUser(false);

    if (!res.success || !res.user || !res.oneTimeToken) {
      showToast("error", res.error || "Failed to create user.");
      return;
    }

    setShowAddModal(false);
    setNewUserForm({
      user_name: "",
      email: "",
      role: "viewer",
      rate_limit_5m: 30,
      expires_in_days: "",
    });
    setRevealedSecret({
      userName: res.user.user_name,
      email: res.user.email,
      role: res.user.role,
      token: res.oneTimeToken,
      mode: "created",
    });
    await loadDashboard();
  };

  const handleRotateToken = async (user: McpUserRow) => {
    if (!confirm(`Rotate token for ${user.user_name} (${user.email})? Their current token will stop working immediately.`)) {
      return;
    }
    setBusyUserId(user.id);
    const res = await rotateMcpUserToken(user.id);
    setBusyUserId(null);

    if (!res.success || !res.user || !res.oneTimeToken) {
      showToast("error", res.error || "Failed to rotate token.");
      return;
    }

    setRevealedSecret({
      userName: res.user.user_name,
      email: res.user.email,
      role: res.user.role,
      token: res.oneTimeToken,
      mode: "rotated",
    });
    await loadDashboard();
  };

  const handleRoleChange = async (user: McpUserRow, newRole: McpRole) => {
    if (newRole === user.role) return;
    setBusyUserId(user.id);
    const res = await updateMcpUserAccess({ userId: user.id, role: newRole });
    setBusyUserId(null);

    if (!res.success) {
      showToast("error", res.error || "Role update failed.");
      return;
    }
    showToast("success", `${user.user_name} is now "${newRole}".`);
    await loadDashboard();
  };

  const handleSaveRateLimit = async (user: McpUserRow) => {
    const nextLimit = rateEdits[user.id];
    if (!nextLimit || nextLimit === user.rate_limit_5m) return;
    setBusyUserId(user.id);
    const res = await updateMcpUserAccess({ userId: user.id, rate_limit_5m: nextLimit });
    setBusyUserId(null);

    if (!res.success) {
      showToast("error", res.error || "Failed updating rate limit.");
      return;
    }
    showToast("success", `Rate limit updated to ${nextLimit} req / 5m for ${user.user_name}.`);
    await loadDashboard();
  };

  const handleToggleBlock = async (user: McpUserRow) => {
    const nextBlock = !user.is_blocked;
    let reason = "";
    if (nextBlock) {
      reason = prompt(`Reason for blocking ${user.user_name} (${user.email}):`, "Access revoked by Owner") || "Blocked by Owner";
    }
    setBusyUserId(user.id);
    const res = await updateMcpUserAccess({
      userId: user.id,
      is_blocked: nextBlock,
      blocked_reason: reason,
    });
    setBusyUserId(null);

    if (!res.success) {
      showToast("error", res.error || "Failed updating block status.");
      return;
    }
    showToast("success", nextBlock ? `${user.user_name} blocked.` : `${user.user_name} unblocked.`);
    await loadDashboard();
  };

  const handleDeleteUser = async (user: McpUserRow) => {
    if (!confirm(`Permanently delete ${user.user_name} (${user.email})? This cannot be undone.`)) {
      return;
    }
    setBusyUserId(user.id);
    const res = await deleteMcpUser(user.id);
    setBusyUserId(null);

    if (!res.success) {
      showToast("error", res.error || "Failed deleting user.");
      return;
    }
    showToast("success", `Deleted ${user.user_name}.`);
    await loadDashboard();
  };

  const handleUpdateKillSwitch = async (nextWrites: boolean, nextAll: boolean) => {
    const label = nextAll
      ? "ENABLE TOTAL LOCKDOWN (blocks ALL reads & writes for non-owners)"
      : nextWrites
      ? "DISABLE ALL WRITES (GMB & ERP writes stopped, reads stay active)"
      : "RESTORE NORMAL OPERATION";

    if (!confirm(`Confirm action: ${label}?`)) return;

    setSavingControls(true);
    const res = await updateMcpSystemControls({
      disable_all_writes: nextWrites,
      disable_all_mcp: nextAll,
      reason: killReason.trim() || `Updated by ${adminInfo?.name || "Administrator"}`,
    });
    setSavingControls(false);

    if (!res.success || !res.controls) {
      showToast("error", res.error || "Failed updating kill-switch.");
      return;
    }
    setControls(res.controls);
    setKillReason("");
    showToast("success", "Kill-switch updated live.");
    await loadDashboard();
  };

  const handleFilterLogs = async () => {
    setLoadingLogs(true);
    const res = await fetchMcpAuditLogs({
      domain: logDomain,
      status: logStatus,
      search: logSearch,
      limit: 50,
      offset: 0,
    });
    setLoadingLogs(false);
    if (!res.success) {
      showToast("error", res.error || "Failed loading logs.");
      return;
    }
    const nextLogs = res.logs || [];
    setLogs(nextLogs);
    setTotalLogs(res.totalCount ?? nextLogs.length);
    setHasMoreLogs(Boolean(res.hasMore));
    setExpandedLogId(null);
  };

  const handleLoadMoreLogs = async () => {
    setLoadingMoreLogs(true);
    const res = await fetchMcpAuditLogs({
      domain: logDomain,
      status: logStatus,
      search: logSearch,
      limit: 50,
      offset: logs.length,
    });
    setLoadingMoreLogs(false);
    if (!res.success) {
      showToast("error", res.error || "Failed loading more logs.");
      return;
    }
    const nextRows = res.logs || [];
    setLogs((prev) => [...prev, ...nextRows]);
    setTotalLogs(res.totalCount ?? logs.length + nextRows.length);
    setHasMoreLogs(Boolean(res.hasMore));
  };

  const stats = useMemo(() => {
    const active = users.filter((u) => !u.is_blocked).length;
    const blocked = users.filter((u) => u.is_blocked).length;
    const writeEnabledCount = users.filter((u) => !u.is_blocked && u.role !== "viewer").length;
    return { total: users.length, active, blocked, writeEnabledCount };
  }, [users]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-500" />
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Loading MCP Control Center...
        </p>
      </div>
    );
  }

  if (accessError) {
    return (
      <div className="max-w-xl mx-auto mt-12 p-8 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-2xl flex flex-col items-center text-center">
        <ShieldAlert className="w-14 h-14 text-rose-500 mb-4" />
        <h2 className="text-2xl font-bold text-rose-700 dark:text-rose-400 mb-2">
          Access Restricted
        </h2>
        <p className="text-sm text-rose-600 dark:text-rose-300">{accessError}</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 pb-20">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px] sm:text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Administrator RBAC Console
          </div>
          <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            MCP Server Control
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            Per-user tokens, role permissions, emergency kill-switches, and 90-day audit logs.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5 w-full md:w-auto">
          <button
            onClick={runHealthCheck}
            disabled={healthState.checking}
            className="inline-flex items-center justify-center gap-2 px-3 py-2.5 sm:py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {healthState.checking ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />
            ) : (
              <span
                className={`w-2 h-2 rounded-full flex-shrink-0 ${
                  healthState.ok === true
                    ? "bg-emerald-500"
                    : healthState.ok === false
                    ? "bg-rose-500"
                    : "bg-slate-400"
                }`}
              />
            )}
            <span className="truncate">
              {healthState.ok === true
                ? `Online (${healthState.latencyMs}ms)`
                : healthState.ok === false
                ? "Offline"
                : "Check Health"}
            </span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 transition-opacity shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add User
          </button>
        </div>
      </div>

      {/* Live Lockdown Alert Banner */}
      {(controls?.disable_all_mcp || controls?.disable_all_writes) && (
        <div
          className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            controls.disable_all_mcp
              ? "bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-200"
              : "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs sm:text-sm font-bold">
                {controls.disable_all_mcp
                  ? "EMERGENCY LOCKDOWN ACTIVE — All non-owner access blocked."
                  : "WRITE KILL-SWITCH ACTIVE — Writes paused, reads active."}
              </p>
              <p className="text-[11px] sm:text-xs opacity-80 mt-0.5">
                {controls.reason || "N/A"} · {controls.updated_by_name || "Admin"} ({formatTime(controls.updated_at)})
              </p>
            </div>
          </div>
          <button
            onClick={() => setActiveTab("controls")}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/80 dark:bg-slate-900/80 border border-current/20 hover:bg-white transition-colors self-start sm:self-center flex-shrink-0"
          >
            Manage Switch
          </button>
        </div>
      )}

      {/* 4 Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Users</span>
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" />
          </div>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {stats.active} active · {stats.blocked} blocked
          </p>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Write Users</span>
            <KeyRound className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" />
          </div>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{stats.writeEnabledCount}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            ERP, Dev, Owner
          </p>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Write Mode</span>
            <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" />
          </div>
          <p
            className={`mt-1.5 text-lg sm:text-xl font-bold ${
              controls?.disable_all_mcp || controls?.disable_all_writes
                ? "text-rose-600 dark:text-rose-400"
                : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {controls?.disable_all_mcp
              ? "Locked"
              : controls?.disable_all_writes
              ? "Paused"
              : "Active"}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            confirm=true guard
          </p>
        </div>

        <div className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Audit Logs</span>
            <Activity className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" />
          </div>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">{totalLogs}</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            Auto-cleans &gt; 90d
          </p>
        </div>
      </div>

      {/* Responsive Tab Navigation (2x2 on mobile, inline bar on sm+) */}
      <div className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full sm:w-auto">
        {(
          [
            { id: "users", label: "Users & Tokens", icon: Users },
            { id: "controls", label: "Kill Switches", icon: Lock },
            { id: "logs", label: "Audit Logs", icon: ScrollText },
            { id: "connect", label: "Connect AI", icon: Network },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center sm:justify-start gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
                active
                  ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: USERS & TOKENS */}
      {activeTab === "users" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-bold text-slate-900 dark:text-white">
                Authorized MCP Users
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                Only SHA-256 hashes are stored. Changes apply immediately.
              </p>
            </div>
            <button
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex-shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>

          {users.length === 0 ? (
            <div className="p-8 sm:p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center">
                <Users className="w-6 h-6 text-slate-400" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                No MCP users created yet
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Create your Owner user first to start using and testing the MCP server.
              </p>
              <button
                onClick={() => {
                  setNewUserForm({
                    user_name: adminInfo?.name || "Owner",
                    email: adminInfo?.email || "",
                    role: "owner",
                    rate_limit_5m: 200,
                    expires_in_days: "",
                  });
                  setShowAddModal(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create First Owner User
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {users.map((u) => {
                const isBusy = busyUserId === u.id;
                const meta = ROLE_META[u.role];
                const rateChanged = rateEdits[u.id] !== undefined && rateEdits[u.id] !== u.rate_limit_5m;

                return (
                  <div
                    key={u.id}
                    className={`p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 transition-colors ${
                      u.is_blocked ? "bg-rose-50/40 dark:bg-rose-950/10" : ""
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                          {u.user_name}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${meta.badgeClass}`}>
                          {u.role}
                        </span>
                        {u.is_blocked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                            <Ban className="w-3 h-3" /> Blocked
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                            <UserCheck className="w-3 h-3" /> Active
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                        <span className="break-all">{u.email}</span>
                        <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                          {u.token_prefix}••••
                        </span>
                        <span>Last used: {formatTime(u.last_used_at)}</span>
                        {u.last_client_ip && <span>IP: {u.last_client_ip}</span>}
                        {u.expires_at && <span>Exp: {formatTime(u.expires_at)}</span>}
                      </div>

                      {u.is_blocked && u.blocked_reason && (
                        <p className="text-xs text-rose-600 dark:text-rose-400">
                          Reason: {u.blocked_reason}
                        </p>
                      )}
                    </div>

                    {/* Responsive Controls Grid on Phone, Inline Row on Desktop */}
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                      <select
                        value={u.role}
                        disabled={isBusy}
                        onChange={(e) => handleRoleChange(u, e.target.value as McpRole)}
                        aria-label={`Role for ${u.user_name}`}
                        className="col-span-2 sm:col-span-1 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="viewer">viewer (Read Only)</option>
                        <option value="erp_editor">erp_editor (Read + ERP Write)</option>
                        <option value="developer">developer (Read + GMB &amp; ERP)</option>
                        <option value="owner">owner (Full Admin)</option>
                      </select>

                      <div className="col-span-2 sm:col-span-1 flex items-center justify-between sm:justify-start gap-1 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 sm:py-1 bg-slate-50 dark:bg-slate-800">
                        <span className="text-[11px] text-slate-500">Limit:</span>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={1}
                            max={1000}
                            value={rateEdits[u.id] ?? u.rate_limit_5m}
                            onChange={(e) =>
                              setRateEdits((prev) => ({ ...prev, [u.id]: Number(e.target.value) }))
                            }
                            className="w-12 bg-transparent text-xs font-semibold text-right sm:text-left text-slate-900 dark:text-white focus:outline-none"
                          />
                          <span className="text-[11px] text-slate-400">/5m</span>
                          {rateChanged && (
                            <button
                              onClick={() => handleSaveRateLimit(u)}
                              disabled={isBusy}
                              className="ml-1 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold hover:bg-emerald-700"
                            >
                              Save
                            </button>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => handleRotateToken(u)}
                        disabled={isBusy}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-50"
                        title="Generate new token and revoke old one"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? "animate-spin" : ""}`} />
                        Rotate Key
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleToggleBlock(u)}
                          disabled={isBusy}
                          className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-50 ${
                            u.is_blocked
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                              : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
                          }`}
                        >
                          {u.is_blocked ? (
                            <>
                              <Unlock className="w-3.5 h-3.5" /> Unblock
                            </>
                          ) : (
                            <>
                              <Ban className="w-3.5 h-3.5" /> Block
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => handleDeleteUser(u)}
                          disabled={isBusy}
                          className="p-2 sm:p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 sm:border-transparent text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors disabled:opacity-50"
                          title="Delete user"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: COMPACT KILL SWITCHES */}
      {activeTab === "controls" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Emergency Kill-Switches
            </h2>
            <input
              type="text"
              value={killReason}
              onChange={(e) => setKillReason(e.target.value)}
              placeholder="Optional reason (e.g., maintenance)..."
              className="w-full sm:w-72 px-3 py-1.5 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Switch 1 */}
            <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center justify-between sm:justify-start gap-2.5">
                <span className="font-semibold text-sm text-slate-900 dark:text-white">
                  Pause All Writes
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    controls?.disable_all_writes
                      ? "bg-amber-200 text-amber-900 dark:bg-amber-500/30 dark:text-amber-200"
                      : "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                  }`}
                >
                  {controls?.disable_all_writes ? "PAUSED" : "ON"}
                </span>
              </div>
              <button
                disabled={savingControls}
                onClick={() =>
                  handleUpdateKillSwitch(
                    !controls?.disable_all_writes,
                    Boolean(controls?.disable_all_mcp)
                  )
                }
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 w-full sm:w-auto ${
                  controls?.disable_all_writes
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-amber-600 text-white hover:bg-amber-700"
                }`}
              >
                {controls?.disable_all_writes ? "Resume Writes" : "Pause Writes"}
              </button>
            </div>

            {/* Switch 2 */}
            <div className="p-3.5 sm:p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center justify-between sm:justify-start gap-2.5">
                <span className="font-semibold text-sm text-slate-900 dark:text-white">
                  Total Lockdown (Read + Write)
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    controls?.disable_all_mcp
                      ? "bg-rose-200 text-rose-900 dark:bg-rose-500/30 dark:text-rose-200"
                      : "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                  }`}
                >
                  {controls?.disable_all_mcp ? "LOCKED" : "OPEN"}
                </span>
              </div>
              <button
                disabled={savingControls}
                onClick={() =>
                  handleUpdateKillSwitch(
                    Boolean(controls?.disable_all_writes),
                    !controls?.disable_all_mcp
                  )
                }
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 w-full sm:w-auto ${
                  controls?.disable_all_mcp
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-rose-600 text-white hover:bg-rose-700"
                }`}
              >
                {controls?.disable_all_mcp ? "Unlock Server" : "Lock Server"}
              </button>
            </div>
          </div>

          {controls?.updated_at && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Last changed by <span className="font-semibold">{controls.updated_by_name || "System"}</span> · {formatTime(controls.updated_at)} · {controls.reason || "No reason"}
            </p>
          )}
        </div>
      )}

      {/* TAB 3: CLEAN & PAGINATED AUDIT LOGS */}
      {activeTab === "logs" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Audit Logs
              </h2>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Showing {logs.length} of {totalLogs} · Auto-deletes logs older than 3 months
              </span>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
              <div className="col-span-2 sm:flex-1 relative min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleFilterLogs()}
                  placeholder="Search user, AI, tool, summary..."
                  className="w-full pl-8 pr-3 py-2 sm:py-1.5 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <select
                value={logDomain}
                onChange={(e) => setLogDomain(e.target.value)}
                className="px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Domains</option>
                <option value="gmb">GMB</option>
                <option value="erp">ERP</option>
                <option value="admin">Admin</option>
                <option value="read">Read</option>
                <option value="auth">Auth</option>
              </select>

              <select
                value={logStatus}
                onChange={(e) => setLogStatus(e.target.value)}
                className="px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Status</option>
                <option value="success">Success</option>
                <option value="blocked">Blocked</option>
                <option value="error">Error</option>
              </select>

              <button
                onClick={handleFilterLogs}
                disabled={loadingLogs}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90"
              >
                {loadingLogs ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                Apply
              </button>
            </div>
          </div>

          {logs.length === 0 ? (
            <div className="p-10 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              No audit logs found.
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {logs.map((log) => {
                  const expanded = expandedLogId === log.id;
                  const dotClass =
                    log.status === "success"
                      ? "bg-emerald-500"
                      : log.status === "blocked"
                      ? "bg-rose-500"
                      : "bg-amber-500";

                  return (
                    <div key={log.id} className="px-4 py-3 sm:px-5 sm:py-3.5 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dotClass}`} />
                          <code className="text-xs font-mono font-semibold text-slate-900 dark:text-white truncate">
                            {log.tool_name}
                          </code>
                          <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex-shrink-0">
                            {log.target_domain}
                          </span>
                          <span className="text-[11px] text-slate-400 hidden sm:inline">·</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                            {log.auth_user_name} ({log.ai_name || "MCP"})
                          </span>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 text-[11px] text-slate-400">
                          <span className="sm:hidden truncate text-slate-500">
                            {log.auth_user_name} · {log.ai_name || "MCP"}
                          </span>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span>{formatTime(log.created_at)}</span>
                            <button
                              onClick={() => setExpandedLogId(expanded ? null : log.id)}
                              className="inline-flex items-center gap-0.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white font-semibold"
                            >
                              {expanded ? (
                                <>
                                  Less <ChevronUp className="w-3.5 h-3.5" />
                                </>
                              ) : (
                                <>
                                  Details <ChevronDown className="w-3.5 h-3.5" />
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {log.change_summary && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 pl-4 line-clamp-2">
                          {log.change_summary}
                        </p>
                      )}

                      {log.error_message && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 pl-4">
                          {log.error_message}
                        </p>
                      )}

                      {expanded && (
                        <div className="mt-2.5 ml-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 text-[11px] text-slate-600 dark:text-slate-300">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            <div>
                              <span className="text-slate-400">Verified Token:</span>{" "}
                              {log.auth_user_name} ({log.auth_email} · {log.auth_role})
                            </div>
                            <div>
                              <span className="text-slate-400">AI / Claimed User:</span>{" "}
                              {log.ai_name || "—"} / {log.user_name_claimed || "—"}
                            </div>
                            <div>
                              <span className="text-slate-400">Mode / Status:</span>{" "}
                              {log.confirm_mode} / {log.status}
                            </div>
                            <div>
                              <span className="text-slate-400">Client IP:</span>{" "}
                              {log.client_ip || "—"}
                            </div>
                          </div>
                          {log.payload_snapshot && (
                            <pre className="p-2.5 rounded-lg bg-slate-900 text-slate-200 text-[11px] font-mono overflow-x-auto">
                              {JSON.stringify(log.payload_snapshot, null, 2)}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {hasMoreLogs && (
                <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-center">
                  <button
                    onClick={handleLoadMoreLogs}
                    disabled={loadingMoreLogs}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 disabled:opacity-50"
                  >
                    {loadingMoreLogs && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Load More (Next 50)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 4: CONNECT & CAPABILITIES */}
      {activeTab === "connect" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Connect AI Client
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Each user connects with their personal token from the Users &amp; Tokens tab.
            </p>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {(
                [
                  { id: "claude", label: "Claude.ai", icon: "/claude-color.svg" },
                  { id: "chatgpt", label: "ChatGPT", icon: "/openai.svg", invert: true },
                  { id: "gemini", label: "Gemini", icon: "/gemini-color.svg" },
                  { id: "grok", label: "Grok", icon: "/grok.svg", invert: true },
                  { id: "desktop", label: "Cursor / JSON", icon: null },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedAI(item.id)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-[11px] font-semibold transition-all ${
                    selectedAI === item.id
                      ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {item.icon ? (
                    <Image
                      src={item.icon}
                      width={20}
                      height={20}
                      alt={item.label}
                      className={`w-5 h-5 mb-1.5 ${"invert" in item && item.invert ? "dark:invert" : ""}`}
                    />
                  ) : (
                    <Server className="w-5 h-5 mb-1.5" />
                  )}
                  {item.label}
                </button>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
              {selectedAI === "claude" && (
                <>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Claude.ai → Connectors → Add custom connector
                  </p>
                  <code className="block p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-blue-600 dark:text-blue-400 break-all">
                    https://mcp.goalsfloors.com/mcp?token=&lt;USER_TOKEN&gt;
                  </code>
                </>
              )}

              {selectedAI === "chatgpt" && (
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  Endpoint:{" "}
                  <code className="font-mono text-blue-600 dark:text-blue-400">
                    https://mcp.goalsfloors.com/mcp
                  </code>{" "}
                  with header{" "}
                  <code className="font-mono">Authorization: Bearer &lt;USER_TOKEN&gt;</code>.
                </p>
              )}

              {selectedAI === "gemini" && (
                <>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Gemini Settings → Connected Apps → Custom App
                  </p>
                  <code className="block p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-[11px] break-all">
                    URL: https://mcp.goalsfloors.com/mcp{"\n"}Client Secret: &lt;USER_TOKEN&gt;
                  </code>
                </>
              )}

              {selectedAI === "grok" && (
                <>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Grok → Skills &amp; Connectors → Custom
                  </p>
                  <code className="block p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-blue-600 dark:text-blue-400 break-all">
                    https://mcp.goalsfloors.com/mcp?token=&lt;USER_TOKEN&gt;
                  </code>
                </>
              )}

              {selectedAI === "desktop" && (
                <pre className="p-3 rounded-lg bg-slate-900 text-slate-200 font-mono text-[11px] overflow-x-auto">
{`{
  "mcpServers": {
    "goalsfloors": {
      "url": "https://mcp.goalsfloors.com/mcp",
      "headers": {
        "Authorization": "Bearer <USER_TOKEN>"
      }
    }
  }
}`}
                </pre>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-3">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Active Tools &amp; Security Matrix
            </h2>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
              <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 mb-1">
                <Eye className="w-4 h-4 text-blue-500" /> Read Tools — All Roles
              </p>
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                Website Leads, Profiles, Page Products, Scraper, Sitemap, ERP Stock Ledger, Godown Stock, Delivery Challans, Business Parties, GA4, GSC, GMC, GMB Info, Metrics, Reviews, Keywords, Posts, Photos, Attributes, and <code className="font-mono">who_am_i</code>.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
              <p className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 mb-1">
                <Database className="w-4 h-4 text-violet-500" /> GMB Safe Write Tools — Developer &amp; Owner
              </p>
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                Posts, Review Replies, Merchant Photos, Safe Business Info (Phone, Website, Description, Hours, Service Area), Attributes &amp; Services. Requires <code className="font-mono">audit</code> + <code className="font-mono">confirm: true</code>.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 text-xs">
              <p className="font-bold text-rose-700 dark:text-rose-300 flex items-center gap-2 mb-1">
                <ShieldAlert className="w-4 h-4" /> Blocked High-Risk Operations
              </p>
              <p className="text-rose-600 dark:text-rose-300/80 leading-relaxed">
                GMB Business Name, Storefront Address, Primary Category, and Token Creation/Rotation are blocked from AI/MCP.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ADD USER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Add New MCP User
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newUserForm.user_name}
                  onChange={(e) => setNewUserForm((f) => ({ ...f, user_name: e.target.value }))}
                  placeholder="e.g., Rahul Sharma"
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Gmail / Email
                </label>
                <input
                  type="email"
                  required
                  value={newUserForm.email}
                  onChange={(e) => setNewUserForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="rahul@gmail.com"
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Access Role
                </label>
                <select
                  value={newUserForm.role}
                  onChange={(e) => {
                    const role = e.target.value as McpRole;
                    setNewUserForm((f) => ({
                      ...f,
                      role,
                      rate_limit_5m: ROLE_META[role].defaultLimit,
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  <option value="viewer">Viewer (Read Only)</option>
                  <option value="erp_editor">ERP Editor (Read + ERP Write)</option>
                  <option value="developer">Developer (Read + GMB &amp; ERP Write)</option>
                  <option value="owner">Owner (Full Admin + Kill-Switch)</option>
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  {ROLE_META[newUserForm.role].summary}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Rate Limit (/5m)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={newUserForm.rate_limit_5m}
                    onChange={(e) =>
                      setNewUserForm((f) => ({ ...f, rate_limit_5m: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Expiry (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={newUserForm.expires_in_days}
                    onChange={(e) =>
                      setNewUserForm((f) => ({ ...f, expires_in_days: e.target.value }))
                    }
                    placeholder="Never"
                    className="w-full px-3 py-2 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingUser}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {creatingUser && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Create &amp; Generate Token
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ONE-TIME TOKEN REVEAL MODAL */}
      {revealedSecret && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-300">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {revealedSecret.mode === "created" ? "User Created — Copy Token Now" : "New Token Generated"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {revealedSecret.userName} ({revealedSecret.email}) · {revealedSecret.role}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setRevealedSecret(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
              <strong>Important:</strong> Shown <strong>only once</strong>. Only its SHA-256 hash is saved.
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  <span>Raw Token (Bearer)</span>
                  <button
                    onClick={() => copyText("raw", revealedSecret.token)}
                    className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    {copiedField === "raw" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedField === "raw" ? "Copied" : "Copy Token"}
                  </button>
                </div>
                <code className="block p-3 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs break-all text-slate-900 dark:text-white">
                  {revealedSecret.token}
                </code>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  <span>Claude / Grok Connector URL</span>
                  <button
                    onClick={() =>
                      copyText("url", `https://mcp.goalsfloors.com/mcp?token=${revealedSecret.token}`)
                    }
                    className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {copiedField === "url" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedField === "url" ? "Copied" : "Copy URL"}
                  </button>
                </div>
                <code className="block p-3 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[11px] break-all text-blue-600 dark:text-blue-400">
                  {`https://mcp.goalsfloors.com/mcp?token=${revealedSecret.token}`}
                </code>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setRevealedSecret(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white dark:bg-white dark:text-slate-900"
              >
                I Have Saved This Token
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs sm:text-sm font-semibold ${
            toast.type === "success"
              ? "bg-emerald-600 text-white border-emerald-500"
              : "bg-rose-600 text-white border-rose-500"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
