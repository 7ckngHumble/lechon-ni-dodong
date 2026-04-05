import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FileText, Info, LayoutDashboard, Menu, ShieldCheck, User, UserCog, Users } from "lucide-react";
import logoImage from "../assets/589708e1c77a63b45d95b54bc0b0c219fd848f71.png";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/admin/dashboard" },
  { icon: Users, label: "Manage Users", path: "/admin/users" },
  { icon: UserCog, label: "Manage Staff", path: "/admin/staff" },
  { icon: FileText, label: "Activity Logs", path: "/admin/activity-logs" },
  { icon: Info, label: "About", path: "/admin/about" }
];

function AdminLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  const goTo = (path) => {
    navigate(path);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-gray-900 text-white border-r border-gray-800 transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-gray-800">
            <div className="flex items-center gap-3">
              <img src={logoImage} alt="Lechon Ni Dodong" className="w-12 h-12 object-contain" />
              <div>
                <h1 className="text-lg font-medium text-white">Lechon Ni Dodong</h1>
                <p className="text-xs text-gray-400 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  Admin Portal
                </p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);

              return (
                <button
                  key={item.path}
                  onClick={() => goTo(item.path)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    active ? "bg-white text-gray-900" : "text-gray-300 hover:bg-gray-800"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-gray-800">
            <button
              onClick={() => goTo("/admin/profile")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive("/admin/profile") ? "bg-white text-gray-900" : "text-gray-300 hover:bg-gray-800"
              }`}
            >
              <User className="w-5 h-5" />
              <span className="font-medium">Profile</span>
            </button>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden bg-white border-b border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <Menu className="w-6 h-6 text-gray-700" />
            </button>
            <div className="flex items-center gap-2">
              <img src={logoImage} alt="Lechon Ni Dodong" className="w-8 h-8 object-contain" />
              <h1 className="text-lg font-medium text-gray-900">Admin Portal</h1>
            </div>
            <div className="w-10" />
          </div>
        </header>

        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}

export { AdminLayout };

