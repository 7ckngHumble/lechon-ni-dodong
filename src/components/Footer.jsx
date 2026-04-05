import { Heart, Mail, MapPin, Phone, UtensilsCrossed } from "lucide-react";
import { Link } from "react-router-dom";
import { Separator } from "./ui/separator";

function Footer() {
  return (
    <footer className="bg-muted/30 border-t">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1.4fr_0.8fr_0.8fr] md:gap-12">
          <div className="max-w-md space-y-4">
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="h-6 w-6 text-primary" />
              <span className="text-lg font-medium text-primary">Lechon Ni Dodong</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Serving authentic Filipino lechon with the perfect balance of crispy skin and
              tender, flavorful meat since day one.
            </p>
          </div>

          <div className="space-y-4 md:justify-self-center">
            <h3 className="font-medium">Quick Links</h3>
            <div className="flex flex-col space-y-2 text-sm">
              <Link to="/about" className="text-muted-foreground hover:text-primary transition-colors">
                About Us
              </Link>
              <Link
                to="/products"
                className="text-muted-foreground hover:text-primary transition-colors"
              >
                Our Flavors
              </Link>
            </div>
          </div>

          <div className="space-y-4 md:justify-self-end">
            <h3 className="font-medium">Customer Service</h3>
            <div className="flex flex-col space-y-2 text-sm">
              <Link
                to="/orders"
                className="text-muted-foreground hover:text-primary transition-colors"
              >
                Order History
              </Link>
              <Link
                to="/contact"
                className="text-muted-foreground hover:text-primary transition-colors"
              >
                Contacts
              </Link>
            </div>
          </div>

        </div>

        <Separator className="my-8" />

        <div className="space-y-4">
          <div className="flex flex-col items-center justify-center gap-3 text-sm text-muted-foreground md:flex-row md:flex-wrap">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3 w-3" />
              <span>Poblacion, Bonifacio, Misamis Occidental</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Phone className="h-3 w-3" />
              <span>+63 912 345 6789</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Mail className="h-3 w-3" />
              <span>order@lechonnidodong.ph</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <span>Made with</span>
            <Heart className="h-3 w-3 fill-primary text-primary" />
            <span>for lechon lovers</span>
          </div>

          <div className="text-center text-sm text-muted-foreground">
            {"\u00A9"} 2025 Lechon Ni Dodong. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}

export { Footer };
