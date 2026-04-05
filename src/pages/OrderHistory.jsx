import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Package } from "lucide-react";
import { authHeaders } from "../lib/auth";
import { requestJson } from "../lib/api";

function OrderHistory() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadOrders = async () => {
      const token = localStorage.getItem("authToken");
      if (!token) {
        navigate("/", { replace: true });
        return;
      }

      setLoading(true);
      setError("");

      try {
        const { response, data } = await requestJson("/api/orders.php?view=my", {
          headers: authHeaders()
        });

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load orders.");
        }

        setOrders(data.data?.orders || []);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to load orders.";
        setError(message);
        if (message.toLowerCase().includes("unauthorized")) {
          navigate("/", { replace: true });
        }
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [navigate]);

  const getStatusColor = (status) => {
    switch (status) {
      case "Completed":
      case "Delivered":
        return "bg-green-100 text-green-700 border-green-200";
      case "Out for Delivery":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "Being Prepared":
      case "Pending":
      case "Confirmed":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "Cancelled":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const formatDate = (value) => {
    if (!value) {
      return "Unknown";
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  };

  const formatDeliverySchedule = (dateValue, timeValue) => {
    const hasDate = Boolean(dateValue);
    const hasTime = Boolean(timeValue);

    if (!hasDate && !hasTime) {
      return "Not set";
    }

    let formattedDate = dateValue || "";
    if (hasDate) {
      const date = new Date(`${dateValue}T00:00:00`);
      if (!Number.isNaN(date.getTime())) {
        formattedDate = date.toLocaleDateString("en-US", {
          year: "numeric",
          month: "long",
          day: "numeric"
        });
      }
    }

    let formattedTime = timeValue || "";
    if (hasTime) {
      const normalizedTime = String(timeValue).slice(0, 5);
      const time = new Date(`1970-01-01T${normalizedTime}:00`);
      if (!Number.isNaN(time.getTime())) {
        formattedTime = time.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true
        });
      }
    }

    if (formattedDate && formattedTime) {
      return `${formattedDate} at ${formattedTime}`;
    }

    return formattedDate || formattedTime;
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-medium text-foreground mb-2">Order History</h1>
          <p className="text-muted-foreground">View your past and current orders</p>
        </div>

        {error ? (
          <Card className="p-4 mb-6 border-red-200 bg-red-50">
            <p className="text-red-700">{error}</p>
          </Card>
        ) : null}

        <div className="space-y-4">
          {loading ? (
            <Card className="p-12 text-center">
              <p className="text-muted-foreground">Loading your orders...</p>
            </Card>
          ) : orders.length === 0 ? (
            <Card className="p-12 text-center">
              <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-medium text-foreground mb-2">No Orders Yet</h3>
              <p className="text-muted-foreground">You haven't placed any orders yet.</p>
            </Card>
          ) : (
            orders.map((order) => (
              <Card key={order.id} className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                  <div>
                    <h3 className="text-xl font-medium text-foreground">
                      Order #{order.orderNumber}
                    </h3>
                    <p className="text-sm text-muted-foreground">{formatDate(order.createdAt)}</p>
                  </div>
                  <Badge className={`${getStatusColor(order.status)} border w-fit`}>
                    {order.status}
                  </Badge>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Items:</p>
                    <div className="space-y-2">
                      {(order.items || []).map((item) => (
                        <div
                          key={item.id || `${item.product_name}-${item.weight_kg}`}
                          className="flex items-center justify-between gap-3 text-foreground"
                        >
                          <span>
                            {item.product_name}
                            {item.weight_kg ? ` (${Number(item.weight_kg)}kg)` : ""}
                            {item.quantity > 1 ? ` x${item.quantity}` : ""}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            ₱{Number(item.line_total || 0).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Delivery Address:</p>
                    <p className="text-foreground">{order.address}</p>
                  </div>
                  {order.deliveryDate || order.preferredDeliveryTime ? (
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Preferred Delivery Schedule:</p>
                      <p className="text-foreground">
                        {formatDeliverySchedule(order.deliveryDate, order.preferredDeliveryTime)}
                      </p>
                    </div>
                  ) : null}
                  <div className="pt-3 border-t">
                    <div className="flex justify-between items-center">
                      <p className="font-medium text-foreground">Total:</p>
                      <p className="text-xl font-medium text-primary">
                        ₱{Number(order.totalAmount || 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default OrderHistory;
