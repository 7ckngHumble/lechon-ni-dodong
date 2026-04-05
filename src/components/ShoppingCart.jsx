import { Minus, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "./ui/sheet";
import { Badge } from "./ui/badge";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { authHeaders } from "../lib/auth";
import { requestJson } from "../lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "./ui/dialog";

function ShoppingCart({ isOpen, onClose, items, onRemoveItem, onUpdateQuantity, total, onClearCart }) {
  const navigate = useNavigate();
  const [showOrderDialog, setShowOrderDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [latestOrderNumber, setLatestOrderNumber] = useState("");
  const [address, setAddress] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [preferredDeliveryTime, setPreferredDeliveryTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const handlePlaceOrder = () => {
    setShowOrderDialog(true);
  };

  const handleConfirmOrder = async () => {
    setSubmitting(true);
    setSubmitError("");

    try {
      const user = JSON.parse(localStorage.getItem("authUser") || "{}");
      const { response, data } = await requestJson("/api/orders.php", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.productId || item.id,
            productName: item.name,
            quantity: item.quantity,
            weightKg: item.weightKg || item.weight || 1,
            tierId: item.tierId || null,
            unitPrice: item.unitPrice || item.price,
            specialInstructions: item.specialInstructions || "",
            imageUrl: item.image || item.imageUrl || ""
          })),
          address,
          phone: phoneNumber,
          deliveryDate,
          preferredDeliveryTime,
          paymentMethod: "Cash on Delivery",
          customerName: user.full_name || user.fullName || "",
          email: user.email || ""
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to place order.");
      }

      setShowOrderDialog(false);
      setAddress("");
      setPhoneNumber("");
      setDeliveryDate("");
      setPreferredDeliveryTime("");
      setLatestOrderNumber(data.data?.orderNumber || "");
      setShowSuccessDialog(true);
      if (typeof onClearCart === "function") {
        onClearCart();
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Unable to place order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent className="w-full sm:max-w-xl lg:max-w-2xl">
          <SheetHeader className="border-b border-border/60 px-6 py-5">
            <SheetTitle className="flex items-center justify-between gap-3 pr-10 text-xl">
              Your Order
              <Badge className="bg-primary text-white">
                {items.length} item{items.length !== 1 ? "s" : ""}
              </Badge>
            </SheetTitle>
          </SheetHeader>

          <div className="flex h-full flex-col px-6 pb-6">
            {items.length === 0 ? (
              <div className="flex flex-1 items-center justify-center py-12">
                <div className="max-w-sm space-y-3 text-center">
                  <p className="text-muted-foreground">Your order is empty</p>
                  <Button
                    onClick={onClose}
                    variant="outline"
                    className="border-primary/20 hover:bg-primary/5"
                  >
                    Browse Flavors
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-4 overflow-auto py-5 pr-1">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex gap-4 rounded-xl border border-primary/10 bg-background/80 p-4 shadow-sm"
                    >
                      <img src={item.image} alt={item.name} className="h-16 w-16 rounded object-cover" />
                      <div className="flex-1 space-y-2">
                        <h4 className="font-medium line-clamp-2">{item.name}</h4>
                        <p className="text-sm text-muted-foreground">
                          {"\u20B1"}
                          {item.price.toFixed(2)} package price
                        </p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                              className="h-8 w-8 p-0 border-primary/20"
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center font-medium">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                              className="h-8 w-8 p-0 border-primary/20"
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onRemoveItem(item.id)}
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <p className="text-sm font-medium text-primary">
                          Subtotal: {"\u20B1"}
                          {(item.price * item.quantity).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border/60 bg-background/95 pt-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-medium">Total:</span>
                    <span className="text-xl font-medium text-primary">
                      {"\u20B1"}
                      {total.toFixed(2)}
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Button
                      className="w-full bg-primary hover:bg-primary/90"
                      size="lg"
                      onClick={handlePlaceOrder}
                    >
                      Place Order
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full border-primary/20 hover:bg-primary/5"
                      onClick={onClose}
                    >
                      Continue Ordering
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={showOrderDialog} onOpenChange={setShowOrderDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirm Order</DialogTitle>
            <DialogDescription>
              Please provide your address and phone number to confirm your order.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="address">Delivery Address</Label>
              <Input
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter your complete delivery address"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Contact Number</Label>
              <Input
                id="phone"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Enter your phone number"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="deliveryDate">Delivery Date</Label>
                <Input
                  id="deliveryDate"
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="preferredDeliveryTime">Preferred Delivery Time</Label>
                <Input
                  id="preferredDeliveryTime"
                  type="time"
                  value={preferredDeliveryTime}
                  onChange={(e) => setPreferredDeliveryTime(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Payment Method</Label>
              <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-3">
                <span className="font-medium">Cash on Delivery</span>
              </div>
            </div>
            <div className="space-y-2 border-t pt-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Amount:</span>
                <span className="font-medium text-primary">
                  {"\u20B1"}
                  {total.toFixed(2)}
                </span>
              </div>
            </div>
            {submitError ? <p className="text-sm text-red-600">{submitError}</p> : null}
          </div>

          <div className="space-y-2">
            <Button
              className="w-full bg-primary hover:bg-primary/90"
              size="lg"
              onClick={handleConfirmOrder}
              disabled={submitting || !address || !phoneNumber || !deliveryDate || !preferredDeliveryTime}
            >
              {submitting ? "Placing Order..." : "Confirm Order"}
            </Button>
            <Button
              variant="outline"
              className="w-full border-primary/20 hover:bg-primary/5"
              onClick={() => setShowOrderDialog(false)}
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="sm:max-w-[430px]">
          <DialogHeader>
            <DialogTitle>Order Placed Successfully</DialogTitle>
            <DialogDescription>
              Your order has been received and we&apos;ll contact you soon to confirm the details.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-2xl border border-primary/15 bg-primary/5 p-4">
            <p className="text-sm text-muted-foreground">Order Reference</p>
            <p className="mt-1 text-2xl font-medium text-primary">
              {latestOrderNumber || "Your order has been submitted"}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              You can track this order anytime from your order history page.
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              className="w-full bg-primary hover:bg-primary/90"
              onClick={() => {
                setShowSuccessDialog(false);
                navigate("/orders");
              }}
            >
              View Order History
            </Button>
            <Button
              variant="outline"
              className="w-full border-primary/20 hover:bg-primary/5"
              onClick={() => {
                setShowSuccessDialog(false);
                onClose();
              }}
            >
              Continue Shopping
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export { ShoppingCart };
