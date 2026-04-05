import { useEffect, useMemo, useState } from "react";
import { Card } from "../components/ui/card";
import { Package, Clock, Truck, CheckCircle } from "lucide-react";
import { StaffLayout } from "../components/StaffLayout";
import { useNavigate } from "react-router-dom";
import { authHeaders } from "../lib/auth";
import { requestJson } from "../lib/api";

function StaffDashboard() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const { response, data } = await requestJson("/api/orders.php", {
          headers: authHeaders()
        });

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load dashboard data.");
        }

        setOrders(data.data?.orders || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, []);

  const stats = useMemo(() => {
    const upcomingOrders = orders.filter((order) => (order.rawStatus || order.status) === "Pending");
    const inProgressOrders = orders.filter((order) =>
      ["Being Prepared", "Out for Delivery"].includes(order.rawStatus || order.status)
    );
    const completedOrders = orders.filter((order) => ["Delivered", "Completed"].includes(order.rawStatus || order.status));
    const cancelledOrders = orders.filter((order) => (order.rawStatus || order.status) === "Cancelled");

    return [
      {
        title: "Upcoming Orders",
        value: String(upcomingOrders.length),
        subtitle: "Awaiting confirmation",
        color: "yellow",
        icon: Clock,
        path: "/staff/orders/upcoming"
      },
      {
        title: "In-Progress",
        value: String(inProgressOrders.length),
        subtitle: "Being Prepared & Out for Delivery",
        color: "orange",
        icon: Truck,
        path: "/staff/orders/in-progress"
      },
      {
        title: "Completed",
        value: String(completedOrders.length),
        subtitle: "Successfully Delivered",
        color: "green",
        icon: CheckCircle,
        path: "/staff/orders/completed"
      },
      {
        title: "Cancelled",
        value: String(cancelledOrders.length),
        subtitle: "Cancelled Orders",
        color: "red",
        icon: Package,
        path: "/staff/orders/cancelled"
      }
    ];
  }, [orders]);

  const getColorClasses = (color) => {
    const colors = {
      yellow: "from-yellow-50 to-white border-yellow-100 text-yellow-600 bg-yellow-100",
      orange: "from-orange-50 to-white border-orange-100 text-orange-600 bg-orange-100",
      green: "from-green-50 to-white border-green-100 text-green-600 bg-green-100",
      red: "from-red-50 to-white border-red-100 text-red-600 bg-red-100"
    };
    return colors[color];
  };

  const todayOrders = orders.filter((order) => {
    if (!order.createdAt) {
      return false;
    }

    const orderDate = new Date(order.createdAt);
    if (Number.isNaN(orderDate.getTime())) {
      return false;
    }

    const today = new Date();
    return (
      orderDate.getFullYear() === today.getFullYear() &&
      orderDate.getMonth() === today.getMonth() &&
      orderDate.getDate() === today.getDate()
    );
  });

  const completedOrders = orders.filter((order) => ["Delivered", "Completed"].includes(order.rawStatus || order.status));
  const bestSellingProduct = useMemo(() => {
    const counts = new Map();

    for (const order of orders) {
      for (const item of order.items || []) {
        const name = item.product_name || item.productName || "Unknown Product";
        const quantity = Number(item.quantity || 0);
        counts.set(name, (counts.get(name) || 0) + quantity);
      }
    }

    let bestName = "No sales yet";
    let bestQty = 0;

    for (const [name, qty] of counts.entries()) {
      if (qty > bestQty) {
        bestName = name;
        bestQty = qty;
      }
    }

    return bestName;
  }, [orders]);

  return (
    <StaffLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-medium text-foreground mb-2">Order Dashboard</h1>
          <p className="text-muted-foreground">Overview of all orders and their statuses</p>
        </div>

        {error ? (
          <Card className="p-4 mb-6 border-red-200 bg-red-50">
            <p className="text-red-700">{error}</p>
          </Card>
        ) : null}

        {loading ? (
          <Card className="p-6 mb-8">
            <p className="text-muted-foreground">Loading live order data...</p>
          </Card>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat) => {
            const Icon = stat.icon;
            const [gradientFrom, gradientTo, borderColor, textColor, bgColor] =
              getColorClasses(stat.color).split(" ");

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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="p-6">
            <h2 className="text-xl font-medium text-foreground mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <button
                onClick={() => navigate("/staff/orders/upcoming")}
                className="w-full p-4 bg-yellow-50 hover:bg-yellow-100 border border-yellow-200 rounded-lg text-left transition-colors"
              >
                <p className="font-medium text-yellow-900">View Pending Orders</p>
                <p className="text-sm text-yellow-700 mt-1">Review and confirm new orders</p>
              </button>

              <button
                onClick={() => navigate("/staff/orders/in-progress")}
                className="w-full p-4 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-lg text-left transition-colors"
              >
                <p className="font-medium text-orange-900">Track Active Orders</p>
                <p className="text-sm text-orange-700 mt-1">
                  Monitor orders in preparation and delivery
                </p>
              </button>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-xl font-medium text-foreground mb-4">Today's Summary</h2>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <span className="text-sm text-muted-foreground">Total Orders Today</span>
                <span className="text-xl font-medium text-blue-900">{todayOrders.length}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <span className="text-sm text-muted-foreground">Total Completed</span>
                <span className="text-xl font-medium text-green-900">{completedOrders.length}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                <span className="text-sm text-muted-foreground">Best Selling Product</span>
                <span className="text-xl font-medium text-orange-900">{bestSellingProduct}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </StaffLayout>
  );
}

export default StaffDashboard;
