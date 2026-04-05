import { useEffect, useState } from "react";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "../components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import { Package, Eye, Truck, CheckCircle } from "lucide-react";
import { StaffLayout } from "../components/StaffLayout";
import { authHeaders } from "../lib/auth";
import { requestJson } from "../lib/api";

const IN_PROGRESS_STATUSES = ["Being Prepared", "Out for Delivery", "Delivered"];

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

function InProgressOrders() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [actionSuccess, setActionSuccess] = useState({
    open: false,
    title: "",
    message: ""
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    setLoading(true);
    setError("");

    try {
      const [preparedResult, deliveryResult] = await Promise.all([
        requestJson("/api/orders.php?status=Being%20Prepared", { headers: authHeaders() }),
        requestJson("/api/orders.php?status=Out%20for%20Delivery", { headers: authHeaders() })
      ]);

      const preparedResponse = preparedResult.response;
      const preparedData = preparedResult.data;
      const deliveryResponse = deliveryResult.response;
      const deliveryData = deliveryResult.data;

      if (!preparedResponse.ok || !preparedData.success) {
        throw new Error(preparedData.message || "Unable to load in-progress orders.");
      }

      if (!deliveryResponse.ok || !deliveryData.success) {
        throw new Error(deliveryData.message || "Unable to load in-progress orders.");
      }

      setOrders([...(preparedData.data?.orders || []), ...(deliveryData.data?.orders || [])]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load in-progress orders.");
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

  const handleStatusChange = (orderId, newStatus) => {
    const order = orders.find((o) => o.id === orderId);
    if (order && order.status === "Being Prepared" && newStatus === "Out for Delivery") {
      setPendingStatusChange({ orderId, newStatus });
      setShowConfirmDialog(true);
      return;
    }

    requestJson("/api/orders.php", {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({
        orderId,
        status: newStatus
      })
    })
      .then(({ response, data }) => {
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to update order.");
        }
        setActionSuccess({
          open: true,
          title: "Order Status Updated",
          message: `${order?.orderNumber || "The order"} is now marked as ${newStatus}.`
        });
        loadOrders();
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to update order.");
      });
  };

  const confirmStatusChange = () => {
    if (!pendingStatusChange) {
      return;
    }

    requestJson("/api/orders.php", {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({
        orderId: pendingStatusChange.orderId,
        status: pendingStatusChange.newStatus
      })
    })
      .then(({ response, data }) => {
        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to update order.");
        }
        setShowConfirmDialog(false);
        const confirmedOrder = orders.find((o) => o.id === pendingStatusChange.orderId);
        setPendingStatusChange(null);
        setActionSuccess({
          open: true,
          title: "Order Out For Delivery",
          message: `${confirmedOrder?.orderNumber || "The order"} is now marked as Out for Delivery.`
        });
        loadOrders();
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Unable to update order.");
      });
  };

  const cancelStatusChange = () => {
    setShowConfirmDialog(false);
    setPendingStatusChange(null);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Being Prepared":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "Out for Delivery":
        return "bg-orange-100 text-orange-800 border-orange-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <StaffLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-medium text-foreground mb-2">In-Progress Orders</h1>
          <p className="text-muted-foreground">Orders being prepared or out for delivery</p>
        </div>

        {error ? (
          <Card className="p-4 mb-6 border-red-200 bg-red-50">
            <p className="text-red-700">{error}</p>
          </Card>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
          <Card className="p-6 bg-gradient-to-br from-purple-50 to-white border-purple-100">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-purple-600 font-medium mb-1">Being Prepared</p>
                <p className="text-3xl font-medium text-purple-900">
                  {orders.filter((o) => o.status === "Being Prepared").length}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <Package className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-orange-50 to-white border-orange-100">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-orange-600 font-medium mb-1">Out for Delivery</p>
                <p className="text-3xl font-medium text-orange-900">
                  {orders.filter((o) => o.status === "Out for Delivery").length}
                </p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Truck className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </Card>
        </div>

        {loading ? (
          <Card className="p-12">
            <div className="text-center">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-foreground mb-2">Loading Orders</h3>
              <p className="text-muted-foreground">Please wait while we load live orders.</p>
            </div>
          </Card>
        ) : orders.length === 0 ? (
          <Card className="p-12">
            <div className="text-center">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-foreground mb-2">No In-Progress Orders</h3>
              <p className="text-muted-foreground">
                There are no orders being prepared or out for delivery.
              </p>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order.id} className="p-6 hover:shadow-md transition-shadow">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Package className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-xl font-medium text-foreground">{order.orderNumber}</h3>
                        <Badge className={getStatusColor(order.status)}>{order.status}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{order.createdAt}</p>
                    </div>
                  </div>

                  <div className="text-left lg:text-right">
                    <p className="text-sm text-muted-foreground mb-1">Total Amount</p>
                    <p className="text-2xl font-medium text-primary">₱{Number(order.totalAmount || 0).toFixed(2)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-4 p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Customer Name</p>
                    <p className="font-medium text-foreground">{order.customerName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Contact Number</p>
                    <p className="font-medium text-foreground">{order.phone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Delivery Address</p>
                    <p className="font-medium text-foreground">{order.address}</p>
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
                      <div key={idx} className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg">
                        <span className="text-sm font-medium text-foreground">
                          {item.product_name} × {item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col lg:flex-row gap-4 pt-4 border-t border-gray-200">
                  <div className="flex-1">
                    <Label className="text-xs text-muted-foreground mb-2 block">Update Status</Label>
                    <Select value={order.status} onValueChange={(value) => handleStatusChange(order.id, value)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {IN_PROGRESS_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {status}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-end">
                    <Button
                      onClick={() => handleViewOrder(order)}
                      variant="outline"
                      className="border-primary/20 text-primary hover:bg-primary/5"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View Details
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
            <DialogDescription>Complete information about this order</DialogDescription>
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
                  <Badge className={getStatusColor(selectedOrder.status)}>{selectedOrder.status}</Badge>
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
                  <p className="text-sm text-muted-foreground">Total Amount</p>
                  <p className="text-xl font-medium text-primary">₱{Number(selectedOrder.totalAmount || 0).toFixed(2)}</p>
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

              <Button onClick={() => setShowViewDialog(false)} className="w-full bg-primary hover:bg-primary/90">
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Confirm Status Change</DialogTitle>
            <DialogDescription>
              Are you sure you want to mark this order as "Out for Delivery"?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="p-4 bg-orange-50 border border-orange-100 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Order ID</p>
              <p className="font-medium text-foreground mb-3">
                {pendingStatusChange && orders.find((o) => o.id === pendingStatusChange.orderId)?.orderNumber}
              </p>
              <p className="text-sm text-orange-700">
                The order will be marked as out for delivery and the customer will be notified.
              </p>
            </div>

            <div className="flex gap-2">
              <Button onClick={cancelStatusChange} variant="outline" className="flex-1 border-gray-300">
                Cancel
              </Button>
              <Button
                onClick={confirmStatusChange}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
              >
                Confirm
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={actionSuccess.open}
        onOpenChange={(open) => setActionSuccess((current) => ({ ...current, open }))}
      >
        <DialogContent className="sm:max-w-[420px]">
          <div className="space-y-5 text-center py-2">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <div className="space-y-2">
              <DialogTitle>{actionSuccess.title}</DialogTitle>
              <DialogDescription>{actionSuccess.message}</DialogDescription>
            </div>
            <Button
              onClick={() => setActionSuccess((current) => ({ ...current, open: false }))}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </StaffLayout>
  );
}

export default InProgressOrders;
