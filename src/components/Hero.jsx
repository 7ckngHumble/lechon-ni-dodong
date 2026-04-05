import { Button } from "./ui/button";
import { useNavigate } from "react-router-dom";
import pricingImage from "../assets/4d1b2b6345db13744ff4302f2716771bc61f3530.png";

function Hero() {
  const navigate = useNavigate();
  const handleOrderClick = () => {
    navigate("/products");
  };
  const handleFlavorsClick = () => {
    navigate("/products");
  };
  return (
    <section className="bg-gradient-to-r from-primary/10 to-primary/5 py-16">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div className="space-y-6">
            <h2 className="text-4xl md:text-5xl font-medium leading-tight">
              Sariwang Lechon, Luto sa Tradisyon
            </h2>
            <p className="text-lg text-muted-foreground">
              Experience the authentic taste of Filipino lechon, perfectly roasted with crispy
              skin and juicy, flavorful meat. Choose from our three specialty flavors: Maalat,
              Classic Red, and Spicy.
            </p>
            <div className="flex gap-4">
              <Button size="lg" className="bg-primary hover:bg-primary/90" onClick={handleOrderClick}>
                Order Now
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-primary/20 hover:bg-primary/5"
                onClick={handleFlavorsClick}
              >
                Our Flavors
              </Button>
            </div>
          </div>

          <div className="relative">
            <img
              src={pricingImage}
              alt="Lechon Ni Dodong - Pricing and Flavors"
              className="rounded-lg shadow-lg w-full h-auto object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
export {
  Hero
};

