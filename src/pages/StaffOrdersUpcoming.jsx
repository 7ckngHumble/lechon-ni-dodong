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
import { Package, CheckCircle, XCircle, Eye } from "lucide-react";
import { StaffLayout } from "../components/StaffLayout";
import { authHeaders } from "../lib/auth";
import { requestJson } from "../lib/api";

const CANCEL_REASONS = [
  "Size/Kilo Unavailable",
  "Ingredient Shortage",
  "Delivery Area Not Covered",
  "Payment Issue",
  "Other"
];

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

function UpcomingOrders() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [orderToConfirm, setOrderToConfirm] = useState(null);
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
      const { response, data } = await requestJson("/api/orders.php?status=Pending", {
        headers: authHeaders()
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load upcoming orders.");
      }

      setOrders(data.data?.orders || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load upcoming orders.");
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

  const handleOpenCancelDialog = (order) => {
    setSelectedOrder(order);
    setShowCancelDialog(true);
    setCancelReason("");
  };

  const handleCancelOrder = async () => {
    if (!selectedOrder || !cancelReason) {
      return;
    }

    try {
      const { response, data } = await requestJson("/api/orders.php", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          orderId: selectedOrder.id,
          status: "Cancelled",
          reason: cancelReason
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to cancel order.");
      }

      setShowCancelDialog(false);
      setSelectedOrder(null);
      setActionSuccess({
        open: true,
        title: "Order Cancelled",
        message: `${selectedOrder.orderNumber} was cancelled successfully.`
      });
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to cancel order.");
    }
  };

  const handleOpenConfirmDialog = (order) => {
    setSelectedOrder(order);
    setShowConfirmDialog(true);
    setOrderToConfirm(order);
  };

  const handleConfirmOrder = async () => {
    if (!orderToConfirm) {
      return;
    }

    try {
      const { response, data } = await requestJson("/api/orders.php", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          orderId: orderToConfirm.id,
          status: "Being Prepared"
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to confirm order.");
      }

      setShowConfirmDialog(false);
      setOrderToConfirm(null);
      setSelectedOrder(null);
      setActionSuccess({
        open: true,
        title: "Order Moved To In-Progress",
        message: `${orderToConfirm.orderNumber} is now marked as Being Prepared.`
      });
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to confirm order.");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <StaffLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-medium text-foreground mb-2">Upcoming Orders</h1>
          <p className="text-muted-foreground">Pending orders awaiting confirmation</p>
        </div>

        {error ? (
          <Card className="p-4 mb-6 border-red-200 bg-red-50">
            <p className="text-red-700">{error}</p>
          </Card>
        ) : null}

        <Card className="p-6 bg-gradient-to-br from-yellow-50 to-white border-yellow-100 mb-8">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-yellow-600 font-medium mb-1">Pending Orders</p>
              <p className="text-3xl font-medium text-yellow-900">
                {orders.filter((o) => o.status === "Pending").length}
              </p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <Package className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </Card>

        {loading ? (
          <Card className="p-12">
            <p className="text-center text-muted-foreground">Loading upcoming orders...</p>
          </Card>
        ) : orders.length === 0 ? (
          <Card className="p-12">
            <div className="text-center">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-foreground mb-2">No Upcoming Orders</h3>
              <p className="text-muted-foreground">There are no pending orders at the moment.</p>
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

                <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-200">
                  <Button
                    onClick={() => handleViewOrder(order)}
                    variant="outline"
                    className="border-primary/20 text-primary hover:bg-primary/5"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    View
                  </Button>
                  <Button
                    onClick={() => handleOpenConfirmDialog(order)}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Confirm
                  </Button>
                  <Button
                    onClick={() => handleOpenCancelDialog(order)}
                    variant="outline"
                    className="border-red-200 text-red-600 hover:bg-red-50"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Cancel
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

      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Cancel Order</DialogTitle>
            <DialogDescription>Please select a reason for cancelling this order</DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4">
              <div className="p-4 bg-red-50 border border-red-100 rounded-lg">
                <p className="text-sm text-muted-foreground">Order ID</p>
                <p className="font-medium text-foreground mb-2">{selectedOrder.orderNumber}</p>
                <p className="text-sm text-muted-foreground">Customer</p>
                <p className="font-medium text-foreground">{selectedOrder.customerName}</p>
              </div>
              <div>
                <Label htmlFor="cancelReason">Cancellation Reason</Label>
                <Select value={cancelReason} onValueChange={setCancelReason}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a reason" />
                  </SelectTrigger>
                  <SelectContent>
                    {CANCEL_REASONS.map((reason) => (
                      <SelectItem key={reason} value={reason}>
                        {reason}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => setShowCancelDialog(false)}
                  variant="outline"
                  className="flex-1 border-gray-300"
                >
                  Go Back
                </Button>
                <Button
                  onClick={handleCancelOrder}
                  disabled={!cancelReason}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                >
                  Confirm Cancellation
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Confirm Order</DialogTitle>
            <DialogDescription>
              Are you sure you want to move this order to in-progress?
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4">
              <div className="space-y-3 border border-blue-100 rounded-lg p-4 bg-blue-50/50">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Order ID</Label>
                    <p className="font-medium text-foreground">{selectedOrder.orderNumber}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Order Date</Label>
                    <p className="font-medium text-foreground">{selectedOrder.createdAt}</p>
                  </div>
                </div>
                <div className="border-t border-blue-100 pt-3">
                  <Label className="text-xs text-muted-foreground">Customer Name</Label>
                  <p className="font-medium text-foreground">{selectedOrder.customerName}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Contact Number</Label>
                  <p className="font-medium text-foreground">{selectedOrder.phone}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Delivery Address</Label>
                  <p className="font-medium text-foreground">{selectedOrder.address}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Delivery Date</Label>
                    <p className="font-medium text-foreground">
                      {formatDisplayDate(selectedOrder.deliveryDate)}
                    </p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Preferred Delivery Time</Label>
                    <p className="font-medium text-foreground">
                      {formatDisplayTime(selectedOrder.preferredDeliveryTime)}
                    </p>
                  </div>
                </div>
                <div className="border-t border-blue-100 pt-3">
                  <Label className="text-xs text-muted-foreground mb-2 block">Order Items</Label>
                  <div className="space-y-1.5">
                    {selectedOrder.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center">
                        <span className="text-sm text-foreground">
                          {item.product_name} × {item.quantity}
                        </span>
                        <span className="text-sm font-medium text-foreground">
                          ₱{Number(item.line_total || 0).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border-t border-blue-100 pt-3">
                  <div className="flex justify-between items-center">
                    <Label className="text-sm font-medium text-foreground">Total Amount</Label>
                    <p className="text-xl font-medium text-primary">₱{Number(selectedOrder.totalAmount || 0).toFixed(2)}</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => setShowConfirmDialog(false)}
                  variant="outline"
                  className="flex-1 border-gray-300"
                >
                  Go Back
                </Button>
                <Button
                  onClick={handleConfirmOrder}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  Start Preparing
                </Button>
              </div>
            </div>
          )}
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

export default UpcomingOrders;
