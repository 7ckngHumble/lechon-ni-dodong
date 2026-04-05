import { useState } from "react";
import { Header } from "../components/Header";
import { Hero } from "../components/Hero";
import { Footer } from "../components/Footer";
import { useCart } from "../contexts/CartContext";

function Dashboard() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const { cartItems } = useCart();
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
      <Hero />
      <Footer />
    </div>
  );
}
export default Dashboard;

