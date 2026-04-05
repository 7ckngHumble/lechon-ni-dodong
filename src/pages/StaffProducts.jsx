import { useEffect, useState } from "react";
import { StaffLayout } from "../components/StaffLayout";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Plus, Edit, Trash2, Save, X, RefreshCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from "../components/ui/alert-dialog";
import { authHeaders } from "../lib/auth";
import { apiClient, requestJson } from "../lib/api";

function normalizeProduct(product) {
  const priceTiers = Array.isArray(product.priceTiers)
    ? product.priceTiers.map((tier) => ({
        id: String(tier.id ?? `${product.id}-${tier.weight_kg}`),
        weight: String(tier.weight_kg ?? tier.weight ?? ""),
        price: String(tier.price ?? "")
      }))
    : [];

  return {
    id: product.id,
    name: product.name || "",
    description: product.description || "",
    imageUrl: product.imageUrl || product.image || "",
    stockStatus: product.stockStatus || product.stock_status || "available",
    priceTiers:
      priceTiers.length > 0
        ? priceTiers
        : [
            {
              id: `${product.id}-1`,
              weight: "1",
              price: String(product.price ?? 0)
            }
          ]
  };
}

function StaffProducts() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [editFormData, setEditFormData] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    productId: null
  });

  useEffect(() => {
    if (!message) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setMessage("");
    }, 3000);

    return () => clearTimeout(timer);
  }, [message]);

  const loadProducts = async () => {
    setLoading(true);
    setError("");

    try {
      const { response, data } = await requestJson("/api/products.php?include_tiers=1&include_inactive=1", {
        headers: authHeaders()
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load products.");
      }

      setProducts((data.data?.products || []).map(normalizeProduct));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load products.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleEdit = (product) => {
    setEditingProductId(product.id);
    setEditFormData(normalizeProduct(product));
    setError("");
    setMessage("");
  };

  const handleCancelEdit = () => {
    setEditingProductId(null);
    setEditFormData(null);
  };

  const handleImageSelect = async (event) => {
    if (!editFormData) {
      return;
    }

    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setUploadingImage(true);
    setError("");
    setMessage("");

    try {
      const formDataUpload = new FormData();
      formDataUpload.append("file", file);

      const response = await apiClient.post("/api/upload.php", formDataUpload, {
        headers: {
          ...authHeaders()
        }
      });

      if (!response.data?.success) {
        throw new Error(response.data?.message || "Unable to upload image.");
      }

      setEditFormData({ ...editFormData, imageUrl: response.data.data?.url || "" });
      setMessage("Image uploaded. Save changes to apply.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to upload image.");
    } finally {
      setUploadingImage(false);
      event.target.value = "";
    }
  };

  const handlePriceTierChange = (tierId, field, value) => {
    if (!editFormData) {
      return;
    }

    setEditFormData({
      ...editFormData,
      priceTiers: editFormData.priceTiers.map((tier) =>
        tier.id === tierId ? { ...tier, [field]: value } : tier
      )
    });
  };

  const handleAddPriceTier = () => {
    if (!editFormData) {
      return;
    }

    const newTier = {
      id: `${editFormData.id}-${Date.now()}`,
      weight: "",
      price: ""
    };

    setEditFormData({
      ...editFormData,
      priceTiers: [...editFormData.priceTiers, newTier]
    });
  };

  const handleRemovePriceTier = (tierId) => {
    if (!editFormData || editFormData.priceTiers.length <= 1) {
      return;
    }

    setEditFormData({
      ...editFormData,
      priceTiers: editFormData.priceTiers.filter((tier) => tier.id !== tierId)
    });
  };

  const handleSaveEdit = async () => {
    if (!editFormData) {
      return;
    }

    setError("");
    setMessage("");

    try {
      const normalizedPriceTiers = editFormData.priceTiers
        .map((tier) => ({
          weightKg: Number(tier.weight || 0),
          price: Number(tier.price || 0)
        }))
        .filter((tier) => tier.weightKg > 0 && tier.price > 0);

      const { response, data } = await requestJson("/api/products.php", {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          id: editFormData.id,
          name: editFormData.name,
          description: editFormData.description,
          imageUrl: editFormData.imageUrl,
          stockStatus: editFormData.stockStatus,
          priceTiers: normalizedPriceTiers
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update product.");
      }

      setEditingProductId(null);
      setEditFormData(null);
      setMessage(data.message || "Product updated successfully.");
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update product.");
    }
  };

  const handleDeleteClick = (productId) => {
    setDeleteDialog({ open: true, productId });
    setError("");
    setMessage("");
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.productId) {
      return;
    }

    try {
      const { response, data } = await requestJson("/api/products.php", {
        method: "DELETE",
        headers: authHeaders(),
        body: JSON.stringify({
          id: deleteDialog.productId
        })
      });

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete product.");
      }

      setDeleteDialog({ open: false, productId: null });
      setMessage(data.message || "Product deleted successfully.");
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete product.");
    }
  };

  const handleRefresh = async () => {
    await loadProducts();
  };

  return (
    <StaffLayout>
      <div className="p-6 lg:p-8">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-medium text-foreground mb-2">Manage Products</h1>
            <p className="text-muted-foreground">Edit live menu pricing that customers see</p>
          </div>
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleRefresh}
              className="border-primary/20 text-primary hover:bg-primary/5"
            >
              <RefreshCcw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button
              onClick={() => navigate("/staff/add-product")}
              className="bg-primary hover:bg-primary/90 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add New Product
            </Button>
          </div>
        </div>

        {error ? (
          <Card className="p-4 mb-6 border-red-200 bg-red-50">
            <p className="text-red-700">{error}</p>
          </Card>
        ) : null}

        {message ? (
          <Card className="p-4 mb-6 border-green-200 bg-green-50">
            <p className="text-green-700">{message}</p>
          </Card>
        ) : null}

        {loading ? (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground">Loading products...</p>
          </Card>
        ) : (
          <div className="space-y-6">
            {products.map((product) => {
              const isEditing = editingProductId === product.id;
              const currentData = isEditing && editFormData ? editFormData : product;

              return (
                <Card className="p-6" key={product.id}>
                  <div className="flex flex-col lg:flex-row gap-6">
                    <div className="w-full lg:w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0">
                      {currentData.imageUrl ? (
                        <img
                          src={currentData.imageUrl}
                          alt={currentData.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-muted-foreground text-sm">No image</span>
                      )}
                    </div>

                    <div className="flex-1 space-y-4">
                      {isEditing ? (
                        <>
                          <div className="space-y-2">
                            <Label>Product Name</Label>
                            <Input
                              value={currentData.name}
                              onChange={(e) =>
                                setEditFormData(
                                  editFormData ? { ...editFormData, name: e.target.value } : null
                                )
                              }
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea
                              value={currentData.description}
                              onChange={(e) =>
                                setEditFormData(
                                  editFormData
                                    ? { ...editFormData, description: e.target.value }
                                    : null
                                )
                              }
                              rows={3}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>Image URL</Label>
                            <div className="flex flex-col gap-2">
                              <Input
                                value={currentData.imageUrl}
                                onChange={(e) =>
                                  setEditFormData(
                                    editFormData ? { ...editFormData, imageUrl: e.target.value } : null
                                  )
                                }
                                placeholder="https://example.com/image.jpg"
                              />
                              <Input
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                onChange={handleImageSelect}
                                disabled={uploadingImage}
                              />
                              <p className="text-xs text-muted-foreground">
                                Upload a JPG, PNG, or WEBP file (max 5MB).
                              </p>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <Label>Stock Status</Label>
                            <select
                              value={currentData.stockStatus}
                              onChange={(e) =>
                                setEditFormData(
                                  editFormData ? { ...editFormData, stockStatus: e.target.value } : null
                                )
                              }
                              className="w-full px-3 py-2 border border-input rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                            >
                              <option value="available">Available</option>
                              <option value="limited">Limited Stock</option>
                              <option value="out_of_stock">Out of Stock</option>
                            </select>
                          </div>

                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <Label>Official Price Tiers (Weight in kg / Price in &#8369;)</Label>
                              <Button type="button" size="sm" variant="outline" onClick={handleAddPriceTier}>
                                <Plus className="w-4 h-4 mr-1" />
                                Add Tier
                              </Button>
                            </div>

                            {currentData.priceTiers.map((tier) => (
                              <div className="flex gap-3 items-center" key={tier.id}>
                                <div className="flex-1">
                                  <Input
                                    type="number"
                                    placeholder="Weight (kg)"
                                    value={tier.weight}
                                    onChange={(e) =>
                                      handlePriceTierChange(tier.id, "weight", e.target.value)
                                    }
                                    min="0"
                                    step="0.1"
                                  />
                                </div>
                                <div className="flex-1">
                                  <Input
                                    type="number"
                                    placeholder="Price (&#8369;)"
                                    value={tier.price}
                                    onChange={(e) =>
                                      handlePriceTierChange(tier.id, "price", e.target.value)
                                    }
                                    min="0"
                                    step="0.01"
                                  />
                                </div>
                                {currentData.priceTiers.length > 1 && (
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

                          <div className="flex gap-3 pt-4">
                            <Button
                              onClick={handleSaveEdit}
                              className="bg-primary hover:bg-primary/90 text-white"
                            >
                              <Save className="w-4 h-4 mr-2" />
                              Save Changes
                            </Button>
                            <Button onClick={handleCancelEdit} variant="outline">
                              <X className="w-4 h-4 mr-2" />
                              Cancel
                            </Button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <h2 className="text-2xl font-medium text-foreground mb-2">
                              {currentData.name}
                            </h2>
                            <p className="text-muted-foreground">{currentData.description}</p>
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm text-muted-foreground">Pricing Options:</Label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                              {currentData.priceTiers.map((tier) => (
                                <div
                                  className="bg-orange-50 border border-orange-200 rounded-lg p-3"
                                  key={tier.id}
                                >
                                  <p className="text-sm text-muted-foreground">Weight</p>
                                  <p className="text-lg font-medium text-foreground">
                                    {tier.weight} kg
                                  </p>
                                  <p className="text-xl font-medium text-primary mt-1">
                                    &#8369;{tier.price}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div>
                            <span
                              className={`inline-block px-3 py-1 rounded-full text-sm ${
                                currentData.stockStatus === "available"
                                  ? "bg-green-100 text-green-800"
                                  : currentData.stockStatus === "limited"
                                    ? "bg-yellow-100 text-yellow-800"
                                    : "bg-red-100 text-red-800"
                              }`}
                            >
                              {currentData.stockStatus === "available"
                                ? "In Stock"
                                : currentData.stockStatus === "limited"
                                  ? "Limited Stock"
                                  : "Out of Stock"}
                            </span>
                          </div>

                          <div className="flex gap-3 pt-4">
                            <Button onClick={() => handleEdit(product)} variant="outline">
                              <Edit className="w-4 h-4 mr-2" />
                              Edit Product
                            </Button>
                            <Button
                              onClick={() => handleDeleteClick(product.id)}
                              variant="outline"
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {!loading && products.length === 0 ? (
          <Card className="p-12 text-center">
            <p className="text-muted-foreground">No products found.</p>
          </Card>
        ) : null}

        <AlertDialog
          open={deleteDialog.open}
          onOpenChange={(open) => setDeleteDialog({ open, productId: null })}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Product</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this product? This action cannot be undone and the
                product will be removed from the menu.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete Product
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </StaffLayout>
  );
}

export default StaffProducts;
