import { useEffect, useState } from "react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import { Package, Eye, XCircle } from "lucide-react";
import { StaffLayout } from "../components/StaffLayout";
import { authHeaders } from "../lib/auth";
import { requestJson } from "../lib/api";

function formatDisplayDate(dateValue) {
  if (!dateValue) {
    return "Not set";
  }

  const date = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return dateValue;
  }

  return new Intl.DateTimeFormat("en-PH", {
    month: "long",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

function formatDisplayTime(timeValue) {
  if (!timeValue) {
    return "Not set";
  }

  const date = new Date(`1970-01-01T${timeValue}`);
  if (Number.isNaN(date.getTime())) {
    return timeValue;
  }

  return new Intl.DateTimeFormat("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }).format(date);
}

function CancelledOrders() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const { response, data } = await requestJson("/api/orders.php?status=Cancelled", {
        headers: authHeaders()
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load cancelled orders.");
      }

      setOrders(data.data?.orders || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load cancelled orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleViewOrder = (order) => {
    setSelectedOrder(order);
    setShowViewDialog(true);
  };

  return (
    <StaffLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-medium text-foreground mb-2">Cancelled Orders</h1>
          <p className="text-muted-foreground">Orders that were cancelled</p>
        </div>

        {error ? (
          <Card className="p-4 mb-6 border-red-200 bg-red-50">
            <p className="text-red-700">{error}</p>
          </Card>
        ) : null}

        <Card className="p-6 bg-gradient-to-br from-red-50 to-white border-red-100 mb-8">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-red-600 font-medium mb-1">Total Cancelled</p>
              <p className="text-3xl font-medium text-red-900">{orders.length}</p>
              <p className="text-sm text-muted-foreground mt-2">
                Lost Revenue: ₱{orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0).toFixed(2)}
              </p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <XCircle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </Card>

        {loading ? (
          <Card className="p-12">
            <p className="text-center text-muted-foreground">Loading cancelled orders...</p>
          </Card>
        ) : orders.length === 0 ? (
          <Card className="p-12">
            <div className="text-center">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-foreground mb-2">No Cancelled Orders</h3>
              <p className="text-muted-foreground">There are no cancelled orders.</p>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order.id} className="p-6 hover:shadow-md transition-shadow border-red-100">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                      <XCircle className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-xl font-medium text-foreground">{order.orderNumber}</h3>
                        <Badge className="bg-red-100 text-red-800 border-red-200">Cancelled</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">Ordered: {order.createdAt}</p>
                    </div>
                  </div>

                  <div className="text-left lg:text-right">
                    <p className="text-sm text-muted-foreground mb-1">Order Amount</p>
                    <p className="text-2xl font-medium text-red-600">
                      ₱{Number(order.totalAmount || 0).toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4 p-4 bg-red-50/50 rounded-lg">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Customer Name</p>
                    <p className="font-medium text-foreground">{order.customerName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Contact Number</p>
                    <p className="font-medium text-foreground">{order.phone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Cancellation Reason</p>
                    <p className="font-medium text-red-700">{order.cancelReason || "Not provided"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Delivery Schedule</p>
                    <p className="font-medium text-foreground">{formatDisplayDate(order.deliveryDate)}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatDisplayTime(order.preferredDeliveryTime)}
                    </p>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-sm font-medium text-muted-foreground mb-2">Items Ordered</p>
                  <div className="flex flex-wrap gap-2">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="px-3 py-1.5 bg-white border border-red-200 rounded-lg">
                        <span className="text-sm font-medium text-foreground">
                          {item.product_name} × {item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <Button
                    onClick={() => handleViewOrder(order)}
                    variant="outline"
                    className="border-red-200 text-red-700 hover:bg-red-50"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    View Details
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Cancelled Order Details</DialogTitle>
            <DialogDescription>Complete information about this cancelled order</DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Order ID</p>
                  <p className="font-medium text-foreground">{selectedOrder.orderNumber}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Status</p>
                  <Badge className="bg-red-100 text-red-800 border-red-200">Cancelled</Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Customer</p>
                  <p className="font-medium text-foreground">{selectedOrder.customerName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium text-foreground">{selectedOrder.phone}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-muted-foreground">Delivery Address</p>
                  <p className="font-medium text-foreground">{selectedOrder.address}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Delivery Date</p>
                  <p className="font-medium text-foreground">{formatDisplayDate(selectedOrder.deliveryDate)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Preferred Delivery Time</p>
                  <p className="font-medium text-foreground">
                    {formatDisplayTime(selectedOrder.preferredDeliveryTime)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Order Date</p>
                  <p className="font-medium text-foreground">{selectedOrder.createdAt}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Cancelled Date</p>
                  <p className="font-medium text-foreground">{selectedOrder.updatedAt}</p>
                </div>
                <div className="col-span-2 p-3 bg-red-50 border border-red-100 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">Cancellation Reason</p>
                  <p className="font-medium text-red-700">{selectedOrder.cancelReason || "Not provided"}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-muted-foreground">Order Amount</p>
                  <p className="text-xl font-medium text-red-600">
                    ₱{Number(selectedOrder.totalAmount || 0).toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-sm text-muted-foreground mb-3">Order Items</p>
                <div className="space-y-2">
                  {selectedOrder.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center p-3 bg-muted/30 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-foreground">{item.product_name}</p>
                        <p className="text-sm text-muted-foreground">
                          ₱{Number(item.unit_price || 0).toFixed(2)} package × {item.quantity}
                        </p>
                      </div>
                      <p className="font-medium text-foreground">₱{Number(item.line_total || 0).toFixed(2)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <Button onClick={() => setShowViewDialog(false)} className="w-full bg-red-600 hover:bg-red-700 text-white">
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </StaffLayout>
  );
}
export default CancelledOrders;
