import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Clock,
  LayoutDashboard,
  List,
  Menu,
  Package,
  Plus,
  ShoppingBag,
  Truck,
  User,
  XCircle
} from "lucide-react";
import logoImage from "../assets/589708e1c77a63b45d95b54bc0b0c219fd848f71.png";

const orderSubmenuItems = [
  { icon: Clock, label: "Upcoming Orders", path: "/staff/orders/upcoming" },
  { icon: Truck, label: "In-Progress Orders", path: "/staff/orders/in-progress" },
  { icon: CheckCircle, label: "Completed Orders", path: "/staff/orders/completed" },
  { icon: XCircle, label: "Cancelled Orders", path: "/staff/orders/cancelled" }
];

const productSubmenuItems = [
  { icon: List, label: "Manage Products", path: "/staff/products" },
  { icon: Plus, label: "Add Product", path: "/staff/add-product" }
];

function StaffLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [ordersExpanded, setOrdersExpanded] = useState(true);
  const [productsExpanded, setProductsExpanded] = useState(true);

  const isActive = (path) => location.pathname === path;
  const isOrdersActive = orderSubmenuItems.some((item) => isActive(item.path));
  const isProductsActive = productSubmenuItems.some((item) => isActive(item.path));

  const goTo = (path) => {
    navigate(path);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center gap-3">
              <img src={logoImage} alt="Lechon Ni Dodong" className="w-12 h-12 object-contain" />
              <div>
                <h1 className="text-lg font-medium text-primary">Lechon Ni Dodong</h1>
                <p className="text-xs text-muted-foreground">Staff Portal</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            <button
              onClick={() => goTo("/staff/dashboard")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive("/staff/dashboard") ? "bg-primary text-white" : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <LayoutDashboard className="w-5 h-5" />
              <span className="font-medium">Dashboard</span>
            </button>

            <div>
              <button
                onClick={() => setOrdersExpanded((value) => !value)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                  isOrdersActive ? "bg-primary/10 text-primary" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Package className="w-5 h-5" />
                  <span className="font-medium">Orders</span>
                </div>
                {ordersExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>

              {ordersExpanded && (
                <div className="mt-1 ml-4 space-y-1">
                  {orderSubmenuItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.path);

                    return (
                      <button
                        key={item.path}
                        onClick={() => goTo(item.path)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors text-sm ${
                          active ? "bg-primary text-white" : "text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="font-medium">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <button
                onClick={() => setProductsExpanded((value) => !value)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-colors ${
                  isProductsActive ? "bg-primary/10 text-primary" : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <div className="flex items-center gap-3">
                  <ShoppingBag className="w-5 h-5" />
                  <span className="font-medium">Products</span>
                </div>
                {productsExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>

              {productsExpanded && (
                <div className="mt-1 ml-4 space-y-1">
                  {productSubmenuItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.path);

                    return (
                      <button
                        key={item.path}
                        onClick={() => goTo(item.path)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors text-sm ${
                          active ? "bg-primary text-white" : "text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span className="font-medium">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          <div className="p-4 border-t border-gray-200">
            <button
              onClick={() => goTo("/staff/profile")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive("/staff/profile") ? "bg-primary text-white" : "text-gray-700 hover:bg-gray-100"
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
              <h1 className="text-lg font-medium text-primary">Staff Portal</h1>
            </div>

            <div className="w-10" />
          </div>
        </header>

        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}

export { StaffLayout };

