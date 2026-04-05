import { Header } from "../components/Header";
import { Contact } from "../components/Contact";
import { Footer } from "../components/Footer";
import { useCart } from "../contexts/CartContext";

function ContactPage() {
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
      <Contact />
      <Footer />
    </div>
  );
}
export default ContactPage;

