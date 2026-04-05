import { Header } from "../components/Header";
import { ShoppingCart } from "../components/ShoppingCart";
import { Footer } from "../components/Footer";
import { useCart } from "../contexts/CartContext";
import { useNavigate } from "react-router-dom";

function CartPage() {
  const navigate = useNavigate();
  const { cartItems, removeFromCart, updateQuantity, cartTotal, clearCart } = useCart();
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  return (
    <div className="min-h-screen bg-background">
      <Header
        selectedCategory="all"
        onCategoryChange={() => {}}
        searchQuery=""
        onSearchChange={() => {}}
        cartCount={cartCount}
        total={cartTotal}
      />
      <div className="container mx-auto px-4 py-8 min-h-[calc(100vh-200px)]">
        <h1 className="text-3xl font-medium mb-8">Shopping Cart</h1>
        {cartItems.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg">Your cart is empty</p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            <ShoppingCart
              isOpen={true}
              onClose={() => navigate("/products")}
              items={cartItems}
              onRemoveItem={removeFromCart}
              onUpdateQuantity={updateQuantity}
              total={cartTotal}
              onClearCart={clearCart}
            />
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
export default CartPage;

