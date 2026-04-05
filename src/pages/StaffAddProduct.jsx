import { useState } from "react";
import { StaffLayout } from "../components/StaffLayout";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Plus, ArrowLeft, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "../components/ui/alert-dialog";
import { authHeaders } from "../lib/auth";
import { apiClient, requestJson } from "../lib/api";

function StaffAddProduct() {
  const navigate = useNavigate();
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    imageUrl: "",
    stock: "available"
  });
  const [imageFile, setImageFile] = useState(null);
  const [priceTiers, setPriceTiers] = useState([{ id: "1", weight: "", price: "" }]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0] || null;
    setImageFile(file);
  };

  const handleUploadImage = async () => {
    if (!imageFile) {
      setError("Please choose an image to upload.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const formDataUpload = new FormData();
      formDataUpload.append("file", imageFile);

      const response = await apiClient.post("/api/upload.php", formDataUpload, {
        headers: {
          ...authHeaders()
        }
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Unable to upload image.");
      }

      setFormData((prev) => ({ ...prev, imageUrl: response.data.data?.url || "" }));
      setImageFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to upload image.");
    } finally {
      setUploading(false);
    }
  };

  const handlePriceTierChange = (id, field, value) => {
    setPriceTiers(priceTiers.map((tier) => (tier.id === id ? { ...tier, [field]: value } : tier)));
  };

  const handleAddPriceTier = () => {
    const newTier = {
      id: Date.now().toString(),
      weight: "",
      price: ""
    };
    setPriceTiers([...priceTiers, newTier]);
  };

  const handleRemovePriceTier = (id) => {
    if (priceTiers.length > 1) {
      setPriceTiers(priceTiers.filter((tier) => tier.id !== id));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const { response, data } = await requestJson("/api/products.php", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          name: formData.name,
          description: formData.description,
          imageUrl: formData.imageUrl,
          stockStatus: formData.stock,
          priceTiers: priceTiers.map((tier) => ({
            weightKg: Number(tier.weight || 0),
            price: Number(tier.price || 0)
          }))
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to add product.");
      }

      setShowSuccessDialog(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add product.");
    } finally {
      setLoading(false);
    }
  };

  const handleSuccessDialogClose = () => {
    setShowSuccessDialog(false);
    setFormData({
      name: "",
      description: "",
      imageUrl: "",
      stock: "available"
    });
    setImageFile(null);
    setPriceTiers([{ id: "1", weight: "", price: "" }]);
  };

  const isFormValid =
    formData.name && formData.description && priceTiers.every((tier) => tier.weight && tier.price);

  return (
    <StaffLayout>
      <div className="p-6 lg:p-8 max-w-4xl mx-auto">
        <button
          onClick={() => navigate("/staff/products")}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Products</span>
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-medium text-foreground mb-2">Add New Product</h1>
          <p className="text-muted-foreground">Add a new lechon flavor to your menu</p>
        </div>

        {error ? (
          <Card className="p-4 mb-6 border-red-200 bg-red-50">
            <p className="text-red-700">{error}</p>
          </Card>
        ) : null}

        <Card className="p-6 lg:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Product Name *</Label>
              <Input
                id="name"
                name="name"
                type="text"
                placeholder="e.g., Spicy Lechon"
                value={formData.name}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Describe the flavor, ingredients, or special characteristics..."
                value={formData.description}
                onChange={handleInputChange}
                rows={4}
                required
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Price Tiers (Weight in kg / Price in &#8369;) *</Label>
                <Button type="button" size="sm" variant="outline" onClick={handleAddPriceTier}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Tier
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Add different pricing options based on weight (e.g., 1kg for &#8369;500, 2kg for &#8369;950)
              </p>
              {priceTiers.map((tier) => (
                <div className="flex gap-3 items-center" key={tier.id}>
                  <div className="flex-1">
                    <Input
                      type="number"
                      placeholder="Weight (kg)"
                      value={tier.weight}
                      onChange={(e) => handlePriceTierChange(tier.id, "weight", e.target.value)}
                      min="0"
                      step="0.1"
                      required
                    />
                  </div>
                  <div className="flex-1">
                    <Input
                      type="number"
                      placeholder="Price (&#8369;)"
                      value={tier.price}
                      onChange={(e) => handlePriceTierChange(tier.id, "price", e.target.value)}
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>
                  {priceTiers.length > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => handleRemovePriceTier(tier.id)}
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label htmlFor="imageFile">Product Image (Optional)</Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  id="imageFile"
                  name="imageFile"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageSelect}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleUploadImage}
                  disabled={!imageFile || uploading}
                >
                  {uploading ? "Uploading..." : "Upload"}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Upload a JPG, PNG, or WEBP file (max 5MB).
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock">Stock Status</Label>
              <select
                id="stock"
                name="stock"
                value={formData.stock}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="available">Available</option>
                <option value="limited">Limited Stock</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
            </div>

            <div className="flex gap-4 pt-4">
              <Button
                type="submit"
                disabled={!isFormValid || loading}
                className="flex-1 bg-primary hover:bg-primary/90 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                {loading ? "Adding..." : "Add Product"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/staff/products")}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>

        {formData.name && (
          <Card className="p-6 mt-8">
            <h2 className="text-xl font-medium text-foreground mb-4">Product Preview</h2>
            <div className="flex flex-col md:flex-row gap-6">
              <div className="w-full md:w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                {formData.imageUrl ? (
                  <img
                    src={formData.imageUrl}
                    alt={formData.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = "";
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <span className="text-muted-foreground text-sm">No image</span>
                )}
              </div>

              <div className="flex-1">
                <h3 className="text-2xl font-medium text-foreground mb-3">{formData.name}</h3>
                <p className="text-muted-foreground mb-4">
                  {formData.description || "No description provided"}
                </p>

                {priceTiers.some((tier) => tier.weight && tier.price) && (
                  <div className="mb-4">
                    <p className="text-sm text-muted-foreground mb-2">Pricing Options:</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {priceTiers
                        .filter((tier) => tier.weight && tier.price)
                        .map((tier) => (
                          <div
                            className="bg-orange-50 border border-orange-200 rounded-lg p-3"
                            key={tier.id}
                          >
                            <p className="text-sm text-muted-foreground">Weight</p>
                            <p className="text-lg font-medium text-foreground">{tier.weight} kg</p>
                            <p className="text-xl font-medium text-primary mt-1">&#8369;{tier.price}</p>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                <div className="inline-block">
                  <span
                    className={`px-3 py-1 rounded-full text-sm ${
                      formData.stock === "available"
                        ? "bg-green-100 text-green-800"
                        : formData.stock === "limited"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-red-100 text-red-800"
                    }`}
                  >
                    {formData.stock === "available"
                      ? "In Stock"
                      : formData.stock === "limited"
                        ? "Limited Stock"
                        : "Out of Stock"}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        )}

        <AlertDialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Product Added Successfully!</AlertDialogTitle>
              <AlertDialogDescription>
                The new product &quot;{formData.name}&quot; has been added to your menu. Customers can now
                view and order this product.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction onClick={handleSuccessDialogClose}>
                Add Another Product
              </AlertDialogAction>
              <AlertDialogAction
                onClick={() => {
                  setShowSuccessDialog(false);
                  navigate("/staff/products");
                }}
                className="bg-primary hover:bg-primary/90"
              >
                View All Products
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </StaffLayout>
  );
}

export default StaffAddProduct;
