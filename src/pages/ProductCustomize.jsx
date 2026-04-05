import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Minus, ShoppingCart, Star } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";
import { useCart } from "../contexts/CartContext";
import { requestJson } from "../lib/api";

function formatCurrency(value) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2
  }).format(Number(value || 0));
}

function formatWeight(value) {
  return `${Number(value || 0).toFixed(0)} kg`;
}

function ProductCustomize() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [tierId, setTierId] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true);
      setError("");

      try {
        const { response, data } = await requestJson(
          `/api/products.php?id=${encodeURIComponent(productId)}&include_tiers=1`
        );

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load product.");
        }

        const loadedProduct = data.data?.products?.[0] || null;
        if (!loadedProduct) {
          throw new Error("Product not found.");
        }

        const tiers = loadedProduct.priceTiers || [];

        setProduct({
          ...loadedProduct,
          priceTiers: tiers
        });

        const firstTier = tiers[0];
        setTierId(firstTier ? String(firstTier.id) : "");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load product.");
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [productId]);

  const tiers = useMemo(() => {
    if (!product) {
      return [];
    }

    if (product.priceTiers.length > 0) {
      return product.priceTiers.map((tier) => ({
        value: String(tier.id),
        label: formatWeight(tier.weight_kg || 0),
        kilos: Number(tier.weight_kg || 0),
        price: Number(tier.price || 0)
      }));
    }

    return [];
  }, [product]);

  const selectedTier = tiers.find((tier) => tier.value === tierId) || tiers[0];
  const startingPrice = tiers.length > 0 ? Math.min(...tiers.map((tier) => tier.price)) : 0;
  const selectedPackagePrice = Number(selectedTier?.price || 0);
  const totalPrice = selectedPackagePrice * quantity;

  const handleAddToCart = () => {
    if (!product || !selectedTier) {
      return;
    }

    addToCart(
      {
        id: `${product.id}-${selectedTier.value}`,
        productId: product.id,
        tierId: selectedTier.value,
        name: `${product.name} (${formatWeight(selectedTier.kilos)})`,
        price: selectedPackagePrice,
        unitPrice: selectedPackagePrice,
        weightKg: selectedTier.kilos,
        image: product.image || product.imageUrl,
        description: product.description,
        category: product.category,
        rating: product.rating,
        inStock: Boolean(product.inStock),
        specialInstructions
      },
      quantity
    );
    navigate("/cart");
  };

  const handleQuantityChange = (delta) => {
    setQuantity((prev) => Math.max(1, prev + delta));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Loading product...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-red-600">{error || "Product not found"}</p>
          <Button variant="outline" onClick={() => navigate("/products")}>
            Back to Products
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-white shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <Button variant="ghost" onClick={() => navigate("/products")} className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Menu
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
          <div className="space-y-4">
            <div className="rounded-lg overflow-hidden shadow-lg">
              {product.image ? (
                <img src={product.image} alt={product.name} className="w-full h-96 object-cover" />
              ) : (
                <div className="w-full h-96 bg-muted flex items-center justify-center">
                  <span className="text-muted-foreground">No image available</span>
                </div>
              )}
            </div>
            <Card className="p-4">
              <h3 className="font-medium mb-2">Product Details</h3>
              <p className="text-sm text-muted-foreground">{product.description}</p>
              <div className="flex items-center gap-1 mt-3">
                <div className="flex items-center">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.floor(Number(product.rating || 0))
                          ? "fill-primary text-primary"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground ml-1">({product.rating})</span>
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <div>
              <h1 className="text-3xl font-medium mb-2">{product.name}</h1>
              <p className="text-2xl text-primary font-medium">
                {tiers.length > 0 ? `From ${formatCurrency(startingPrice)}` : "Price unavailable"}
              </p>
            </div>

            <Card className="p-6 space-y-6">
              <div className="space-y-3">
                <Label className="text-base">Size</Label>
                {tiers.length > 0 ? (
                  <RadioGroup value={tierId} onValueChange={setTierId}>
                    {tiers.map((option) => (
                      <div
                        className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-primary/5 cursor-pointer"
                        key={option.value}
                      >
                        <RadioGroupItem value={option.value} id={option.value} />
                        <Label htmlFor={option.value} className="flex-1 cursor-pointer">
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-medium">{option.label}</span>
                            <span className="text-sm font-medium text-primary">
                              {formatCurrency(option.price)}
                            </span>
                          </div>
                          <div className="text-sm text-muted-foreground">Official package price</div>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                ) : (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                    This product does not have any price tier yet. Please add a tier from the staff
                    product manager first.
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <Label className="text-base">Quantity</Label>
                <div className="flex items-center gap-4">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="text-xl font-medium w-12 text-center">{quantity}</span>
                  <Button variant="outline" size="icon" onClick={() => handleQuantityChange(1)}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                <Label htmlFor="instructions" className="text-base">
                  Special Instructions (Optional)
                </Label>
                <Textarea
                  id="instructions"
                  placeholder="e.g., Extra crispy skin, sauce on the side, delivery time preference..."
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  className="min-h-24"
                />
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Starting Price</span>
                  <span>{formatCurrency(startingPrice)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Size Selected</span>
                  <span>{formatWeight(selectedTier?.kilos || 0)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Selected Package Price</span>
                  <span>{formatCurrency(selectedPackagePrice)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Quantity</span>
                  <span>&times; {quantity}</span>
                </div>
                <div className="flex justify-between text-lg font-medium pt-2 border-t">
                  <span>Total</span>
                  <span className="text-primary">{formatCurrency(totalPrice)}</span>
                </div>
              </div>

              <Button
                onClick={handleAddToCart}
                className="w-full bg-primary hover:bg-primary/90"
                size="lg"
                disabled={!selectedTier}
              >
                <ShoppingCart className="h-5 w-5 mr-2" />
                {selectedTier ? "Add to Cart" : "No Price Tier Available"}
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductCustomize;
