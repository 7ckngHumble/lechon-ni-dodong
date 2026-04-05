import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AdminLayout } from "../components/AdminLayout";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Button } from "../components/ui/button";
import {
  FileText,
  Search,
  Download,
  User,
  UserCog,
  ShieldCheck,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle
} from "lucide-react";
import { authHeaders } from "../lib/auth";
import { requestJson } from "../lib/api";

function AdminActivityLogs() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedRole, setSelectedRole] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activityLogs, setActivityLogs] = useState([]);

  const formatTimestamp = (value) => {
    if (!value) {
      return "Unknown";
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });
  };

  const getDisplayUser = (log) => {
    if (log.actor_name) {
      return log.actor_name;
    }

    if (log.actor_email) {
      return log.actor_email;
    }

    if (log.actor_role) {
      return log.actor_role.charAt(0).toUpperCase() + log.actor_role.slice(1);
    }

    return "System";
  };

  const loadLogs = useCallback(async () => {
    const token = localStorage.getItem("authToken");
    if (!token) {
      navigate("/", { replace: true });
      return;
    }

    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      if (searchQuery.trim()) {
        params.set("search", searchQuery.trim());
      }
      if (selectedCategory !== "all") {
        params.set("category", selectedCategory);
      }
      if (selectedRole !== "all") {
        params.set("role", selectedRole);
      }

      const query = params.toString();
      const { response, data } = await requestJson(
        `/api/admin/activity-logs.php${query ? `?${query}` : ""}`,
        {
          headers: authHeaders()
        }
      );

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load activity logs.");
      }

      setActivityLogs(data.data?.logs || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to load activity logs.";
      setError(message);
      if (message.toLowerCase().includes("unauthorized")) {
        navigate("/", { replace: true });
      }
    } finally {
      setLoading(false);
    }
  }, [navigate, searchQuery, selectedCategory, selectedRole]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadLogs();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadLogs]);

  const getRoleIcon = (role) => {
    switch (role) {
      case "admin":
        return <ShieldCheck className="w-4 h-4" />;
      case "staff":
        return <UserCog className="w-4 h-4" />;
      case "customer":
        return <User className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case "admin":
        return "bg-gray-100 text-gray-900 border-gray-300";
      case "staff":
        return "bg-blue-100 text-blue-900 border-blue-300";
      case "customer":
        return "bg-green-100 text-green-900 border-green-300";
      default:
        return "bg-gray-100 text-gray-900 border-gray-300";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "success":
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case "warning":
        return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case "error":
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return <CheckCircle className="w-5 h-5 text-green-600" />;
    }
  };

  const getCategoryBadgeColor = (category) => {
    switch (category) {
      case "user":
        return "bg-purple-100 text-purple-900 border-purple-300";
      case "order":
        return "bg-orange-100 text-orange-900 border-orange-300";
      case "product":
        return "bg-blue-100 text-blue-900 border-blue-300";
      case "security":
        return "bg-red-100 text-red-900 border-red-300";
      case "system":
        return "bg-gray-100 text-gray-900 border-gray-300";
      default:
        return "bg-gray-100 text-gray-900 border-gray-300";
    }
  };

  const handleExport = () => {
    if (activityLogs.length === 0) {
      return;
    }

    const header = ["Timestamp", "User", "Role", "Category", "Action", "Details", "Status"];
    const rows = activityLogs.map((log) => [
      formatTimestamp(log.created_at),
      getDisplayUser(log),
      log.actor_role || "",
      log.category || "",
      log.action || "",
      log.details || "",
      log.status || ""
    ]);

    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((value) => {
            const text = String(value ?? "");
            return `"${text.replace(/"/g, '""')}"`;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `activity-logs-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-medium text-foreground mb-2">Activity Logs</h1>
              <p className="text-muted-foreground">Monitor all system activities and user actions</p>
            </div>
            <Button onClick={handleExport} variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export Logs
            </Button>
          </div>
        </div>

        <Card className="p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search logs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="all">All Categories</option>
                <option value="user">User Management</option>
                <option value="order">Order Management</option>
                <option value="product">Product Management</option>
                <option value="security">Security</option>
                <option value="system">System</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="role">User Role</Label>
              <select
                id="role"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-gray-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="all">All Roles</option>
                <option value="admin">Admin</option>
                <option value="staff">Staff</option>
                <option value="customer">Customer</option>
              </select>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Activities</p>
                <p className="text-2xl font-medium text-foreground mt-1">{activityLogs.length}</p>
              </div>
              <FileText className="w-8 h-8 text-gray-400" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Success</p>
                <p className="text-2xl font-medium text-green-600 mt-1">
                  {activityLogs.filter((log) => log.status === "success").length}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-400" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Warnings</p>
                <p className="text-2xl font-medium text-yellow-600 mt-1">
                  {activityLogs.filter((log) => log.status === "warning").length}
                </p>
              </div>
              <AlertCircle className="w-8 h-8 text-yellow-400" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Errors</p>
                <p className="text-2xl font-medium text-red-600 mt-1">
                  {activityLogs.filter((log) => log.status === "error").length}
                </p>
              </div>
              <XCircle className="w-8 h-8 text-red-400" />
            </div>
          </Card>
        </div>

        {error ? (
          <Card className="p-4 mb-6 border-red-200 bg-red-50">
            <p className="text-red-700">{error}</p>
          </Card>
        ) : null}

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Status</th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Timestamp</th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">User</th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Role</th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Category</th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Action</th>
                  <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center">
                      <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-muted-foreground">Loading activity logs...</p>
                    </td>
                  </tr>
                ) : activityLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center">
                      <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-muted-foreground">No activity logs found</p>
                    </td>
                  </tr>
                ) : (
                  activityLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="py-4 px-6">{getStatusIcon(log.status)}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="w-4 h-4" />
                          {formatTimestamp(log.created_at)}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <p className="text-sm font-medium text-foreground">{getDisplayUser(log)}</p>
                      </td>
                      <td className="py-4 px-6">
                        <div
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border text-xs font-medium ${getRoleBadgeColor(log.actor_role || "guest")}`}
                        >
                          {getRoleIcon(log.actor_role || "guest")}
                          {(log.actor_role || "guest").charAt(0).toUpperCase() +
                            (log.actor_role || "guest").slice(1)}
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex px-2 py-1 rounded-full border text-xs font-medium ${getCategoryBadgeColor(log.category || "system")}`}
                        >
                          {(log.category || "system").charAt(0).toUpperCase() +
                            (log.category || "system").slice(1)}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <p className="text-sm font-medium text-foreground">{log.action}</p>
                      </td>
                      <td className="py-4 px-6">
                        <p className="text-sm text-muted-foreground max-w-md">{log.details || "No details available."}</p>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}

export default AdminActivityLogs;
