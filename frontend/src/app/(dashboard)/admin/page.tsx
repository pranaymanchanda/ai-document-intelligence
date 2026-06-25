"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { UserCheck, UserX, Trash2, BarChart3, ScrollText } from "lucide-react";
import toast from "react-hot-toast";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { Badge, RoleBadge } from "@/components/ui/Badge";
import { adminApi, getErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import type { AdminStats, AuditLog, User } from "@/types";

type Tab = "stats" | "users" | "logs";

export default function AdminPage() {
  const router = useRouter();
  const { user: me } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<Tab>("stats");

  if (me && me.role !== "admin") {
    router.replace("/dashboard");
    return null;
  }

  return (
    <>
      <Navbar title="Admin Panel" />
      <div className="flex-1 p-6 overflow-auto">
        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {(["stats", "users", "logs"] as Tab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                activeTab === tab ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {tab === "logs" ? "Audit Logs" : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {activeTab === "stats" && <StatsTab />}
        {activeTab === "users" && <UsersTab meId={me?.id} />}
        {activeTab === "logs" && <LogsTab />}
      </div>
    </>
  );
}

function StatsTab() {
  const { data: stats, isLoading } = useQuery<AdminStats>({
    queryKey: ["admin", "stats"],
    queryFn: async () => (await adminApi.stats()).data,
  });

  if (isLoading) return <div className="flex justify-center py-10"><Spinner /></div>;
  if (!stats) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Users</h3>
        <div className="space-y-2">
          <div className="flex justify-between text-sm"><span className="text-gray-500">Total</span><span className="font-medium">{stats.users.total}</span></div>
          <div className="flex justify-between text-sm"><span className="text-gray-500">Active</span><span className="font-medium text-green-600">{stats.users.active}</span></div>
          {Object.entries(stats.users.by_role).map(([role, count]) => (
            <div key={role} className="flex justify-between text-sm">
              <span className="text-gray-500 capitalize">{role}s</span>
              <span className="font-medium">{count}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">Documents</h3>
        <div className="space-y-2">
          <div className="flex justify-between text-sm"><span className="text-gray-500">Total</span><span className="font-medium">{stats.documents.total}</span></div>
          {Object.entries(stats.documents.by_status).map(([status, count]) => (
            <div key={status} className="flex justify-between text-sm">
              <span className="text-gray-500 capitalize">{status}</span>
              <span className="font-medium">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function UsersTab({ meId }: { meId?: string }) {
  const queryClient = useQueryClient();
  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ["admin", "users"],
    queryFn: async () => (await adminApi.listUsers({ size: 200 })).data,
  });

  const toggleActive = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) =>
      adminApi.updateUser(id, { is_active }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin", "users"] }); toast.success("User updated."); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  const deleteUser = useMutation({
    mutationFn: (id: string) => adminApi.deleteUser(id),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin", "users"] }); toast.success("User deleted."); },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  if (isLoading) return <div className="flex justify-center py-10"><Spinner /></div>;

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Email</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Role</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Joined</th>
            <th className="px-4 py-3 text-right font-medium text-gray-600">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {users.map((user) => (
            <tr key={user.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 font-medium text-gray-900">{user.full_name}</td>
              <td className="px-4 py-3 text-gray-500">{user.email}</td>
              <td className="px-4 py-3"><RoleBadge role={user.role} /></td>
              <td className="px-4 py-3">
                <Badge variant={user.is_active ? "success" : "error"}>
                  {user.is_active ? "Active" : "Inactive"}
                </Badge>
              </td>
              <td className="px-4 py-3 text-gray-500">{formatDate(user.created_at)}</td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-1 justify-end">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={user.id === meId}
                    onClick={() => toggleActive.mutate({ id: user.id, is_active: !user.is_active })}
                    title={user.is_active ? "Deactivate" : "Activate"}
                  >
                    {user.is_active ? <UserX className="h-4 w-4 text-orange-500" /> : <UserCheck className="h-4 w-4 text-green-500" />}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={user.id === meId}
                    onClick={() => {
                      if (confirm(`Delete ${user.full_name}?`)) deleteUser.mutate(user.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LogsTab() {
  const { data, isLoading } = useQuery<{ items: AuditLog[]; total: number }>({
    queryKey: ["admin", "audit-logs"],
    queryFn: async () => (await adminApi.auditLogs({ size: 100 })).data,
  });

  if (isLoading) return <div className="flex justify-center py-10"><Spinner /></div>;

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Action</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Resource</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">IP</th>
            <th className="px-4 py-3 text-left font-medium text-gray-600">Date</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {data?.items.map((log) => (
            <tr key={log.id} className="hover:bg-gray-50">
              <td className="px-4 py-3">
                <span className="font-mono bg-gray-100 text-gray-700 px-2 py-0.5 rounded text-xs">{log.action}</span>
              </td>
              <td className="px-4 py-3 text-gray-500">{log.resource_type}{log.resource_id ? ` #${log.resource_id.slice(0, 8)}` : ""}</td>
              <td className="px-4 py-3 text-gray-400 font-mono text-xs">{log.ip_address || "—"}</td>
              <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(log.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
