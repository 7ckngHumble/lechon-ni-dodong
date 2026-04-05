import { Header } from "../components/Header";
import { About } from "../components/About";
import { Footer } from "../components/Footer";
import { useCart } from "../contexts/CartContext";

function AboutPage() {
  const { cartItems } = useCart();
  const cartTotal = cartItems.reduce((total, item) => total + item.quantity, 0);
  return (
    <div className="min-h-screen bg-background">
      <Header
        selectedCategory="all"
        onCategoryChange={() => {}}
        searchQuery=""
        onSearchChange={() => {}}
        cartCount={cartTotal}
        total={cartTotal}
      />
      <About />
      <Footer />
    </div>
  );
}
export default AboutPage;

