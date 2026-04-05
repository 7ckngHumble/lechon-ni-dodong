import { useState } from "react";
import { Header } from "../components/Header";
import { ProductGrid } from "../components/ProductGrid";
import { Footer } from "../components/Footer";
import { useCart } from "../contexts/CartContext";

function Products() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const { cartItems, addToCart } = useCart();
  const handleAddToCart = (product) => {
    addToCart(product);
  };
  const cartTotal = cartItems.reduce((total, item) => total + item.quantity, 0);
  return (
    <div className="min-h-screen bg-background">
      <Header
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartTotal}
        total={cartTotal}
      />
      <ProductGrid onAddToCart={handleAddToCart} selectedCategory={selectedCategory} searchQuery={searchQuery} />
      <Footer />
    </div>
  );
}
export default Products;

