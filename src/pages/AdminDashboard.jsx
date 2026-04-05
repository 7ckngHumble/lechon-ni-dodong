import { useEffect, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { Card } from "../components/ui/card";
import { Users, UserCog, ShieldCheck, Activity } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { authHeaders } from "../lib/auth";
import { requestJson } from "../lib/api";

function AdminDashboard() {
  const navigate = useNavigate();
  const [counts, setCounts] = useState({
    users: 0,
    staff: 0,
    verifiedCustomers: 0
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [usersResult, staffResult, logsResult] = await Promise.all([
          requestJson("/api/admin/users.php", { headers: authHeaders() }),
          requestJson("/api/admin/staff.php", { headers: authHeaders() }),
          requestJson("/api/admin/activity-logs.php", { headers: authHeaders() })
        ]);

        if (!usersResult.response.ok || !usersResult.data.success) {
          throw new Error(usersResult.data.message || "Unable to load dashboard data.");
        }

        if (!staffResult.response.ok || !staffResult.data.success) {
          throw new Error(staffResult.data.message || "Unable to load dashboard data.");
        }

        if (!logsResult.response.ok || !logsResult.data.success) {
          throw new Error(logsResult.data.message || "Unable to load dashboard data.");
        }

        setCounts({
          users: usersResult.data.data?.users?.length || 0,
          staff: staffResult.data.data?.staff?.length || 0,
          verifiedCustomers:
            usersResult.data.data?.users?.filter(
              (user) => user.role === "customer" && Boolean(user.emailVerifiedAt || user.email_verified_at)
            ).length || 0
        });

        setRecentActivity((logsResult.data.data?.logs || []).slice(0, 5).map((log) => ({
          action: log.action,
          user: log.actor_name || log.actor_email || log.actor_role || "System",
          time: log.created_at,
          type: log.actor_role === "staff" ? "staff" : "user"
        })));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load dashboard data.");
      }
    };

    loadDashboard();
  }, []);

  const stats = [
    {
      title: "Total Users",
      value: String(counts.users),
      subtitle: "Registered customers",
      color: "blue",
      icon: Users,
      path: "/admin/users"
    },
    {
      title: "Total Staff",
      value: String(counts.staff),
      subtitle: "Active staff members",
      color: "purple",
      icon: UserCog,
      path: "/admin/staff"
    },
    {
      title: "Verified Customers",
      value: String(counts.verifiedCustomers),
      subtitle: "Customers with verified email",
      color: "green",
      icon: ShieldCheck,
      path: "/admin/users"
    },
    {
      title: "Recent Activity",
      value: String(recentActivity.length),
      subtitle: "Latest logged actions",
      color: "gray",
      icon: Activity,
      path: "/admin/activity-logs"
    }
  ];

  const getColorClasses = (color) => {
    const colors = {
      blue: "from-blue-50 to-white border-blue-100 text-blue-600 bg-blue-100",
      purple: "from-purple-50 to-white border-purple-100 text-purple-600 bg-purple-100",
      green: "from-green-50 to-white border-green-100 text-green-600 bg-green-100",
      gray: "from-gray-50 to-white border-gray-100 text-gray-600 bg-gray-100"
    };
    return colors[color];
  };

  return (
    <AdminLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-medium text-foreground mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">System overview and user management</p>
        </div>

        {error ? (
          <Card className="p-4 mb-6 border-red-200 bg-red-50">
            <p className="text-red-700">{error}</p>
          </Card>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat) => {
            const Icon = stat.icon;
            const [gradientFrom, gradientTo, borderColor, textColor, bgColor] = getColorClasses(stat.color).split(" ");

            return (
              <Card
                key={stat.title}
                onClick={() => navigate(stat.path)}
                className={`p-6 bg-gradient-to-br ${gradientFrom} ${gradientTo} ${borderColor} cursor-pointer hover:shadow-lg transition-shadow`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className={`text-sm font-medium mb-1 ${textColor}`}>{stat.title}</p>
                    <p className={`text-3xl font-medium ${textColor.replace("text-", "text-").replace("-600", "-900")}`}>
                      {stat.value}
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">{stat.subtitle}</p>
                  </div>
                  <div className={`w-12 h-12 ${bgColor} rounded-lg flex items-center justify-center`}>
                    <Icon className={`w-6 h-6 ${textColor}`} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h2 className="text-xl font-medium text-foreground mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <button
                onClick={() => navigate("/admin/users")}
                className="w-full p-4 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg text-left transition-colors"
              >
                <p className="font-medium text-blue-900">Manage Users</p>
                <p className="text-sm text-blue-700 mt-1">View, add, edit or remove customer accounts</p>
              </button>

              <button
                onClick={() => navigate("/admin/staff")}
                className="w-full p-4 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg text-left transition-colors"
              >
                <p className="font-medium text-purple-900">Manage Staff</p>
                <p className="text-sm text-purple-700 mt-1">Control staff access and permissions</p>
              </button>

              <button
                onClick={() => navigate("/admin/about")}
                className="w-full p-4 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg text-left transition-colors"
              >
                <p className="font-medium text-gray-900">Developer Information</p>
                <p className="text-sm text-gray-700 mt-1">View system and developer details</p>
              </button>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-medium text-foreground mb-4">Recent Activity</h2>
            <div className="space-y-4">
              {recentActivity.length === 0 ? (
                <p className="text-sm text-muted-foreground">No recent activity yet.</p>
              ) : (
                recentActivity.map((activity, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <div
                      className={`w-2 h-2 rounded-full mt-2 ${
                        activity.type === "user" ? "bg-blue-600" : "bg-purple-600"
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{activity.action}</p>
                      <p className="text-sm text-muted-foreground truncate">{activity.user}</p>
                      <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}

export default AdminDashboard;
