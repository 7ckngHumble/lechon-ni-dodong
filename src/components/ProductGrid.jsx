import { useEffect, useMemo, useState } from "react";
import { ProductCard } from "./ProductCard";
import { requestJson } from "../lib/api";

function ProductGrid({ onAddToCart, selectedCategory, searchQuery }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      setError("");

      try {
        const { response, data } = await requestJson("/api/products.php?include_tiers=1");

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load products.");
        }

        setProducts(
          (data.data?.products || []).map((product) => ({
            ...product,
            image: product.image || product.imageUrl || "",
            inStock: Boolean(product.inStock),
            category: String(product.category || "").toLowerCase(),
            slug: String(product.slug || "").toLowerCase(),
            searchableText: `${product.name || ""} ${product.description || ""} ${product.category || ""} ${
              product.slug || ""
            }`.toLowerCase()
          }))
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load products.");
      } finally {
        setLoading(false);
      }
    };

    loadProducts();

    const handleFocus = () => {
      if (document.visibilityState === "visible") {
        loadProducts();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
    };
  }, []);

  const filteredProducts = useMemo(() => {
    let nextProducts = [...products];

    if (selectedCategory !== "all") {
      nextProducts = nextProducts.filter((product) => {
        const normalized = String(selectedCategory).toLowerCase();
        return (
          product.category === normalized ||
          product.slug.includes(normalized) ||
          product.name.toLowerCase().includes(normalized)
        );
      });
    }

    if (searchQuery.trim()) {
      const normalizedSearch = searchQuery.trim().toLowerCase();
      nextProducts = nextProducts.filter((product) => product.searchableText.includes(normalizedSearch));
    }

    return nextProducts;
  }, [products, searchQuery, selectedCategory]);

  const getCategoryTitle = () => {
    if (selectedCategory === "all") return "All Flavors";
    if (selectedCategory === "lechon") return "Lechon";
    if (selectedCategory === "classic-red") return "Classic Red";
    if (selectedCategory === "spicy") return "Spicy";
    if (selectedCategory === "maalat") return "Maalat";
    return "All Flavors";
  };
  return (
    <section className="py-16 bg-background" id="products">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <h2>{getCategoryTitle()}</h2>
          <p className="text-muted-foreground">
            {filteredProducts.length} flavor{filteredProducts.length !== 1 ? "s" : ""} available
          </p>
        </div>

        {error ? (
          <div className="text-center py-12">
            <p className="text-red-600">{error}</p>
          </div>
        ) : loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading products...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No flavors found matching your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onAddToCart={onAddToCart} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
export {
  ProductGrid
};

