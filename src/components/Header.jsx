import { ShoppingCart, UtensilsCrossed, Menu, User, ChevronRight, House, ClipboardList, Info, Phone } from "lucide-react";
import { Badge } from "./ui/badge";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "./ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from "./ui/sheet";
const navItems = [
  { id: "home", name: "Home", path: "/dashboard", icon: House },
  { id: "products", name: "Products", path: "/products", icon: UtensilsCrossed },
  { id: "orders", name: "Orders", path: "/orders", icon: ClipboardList },
  { id: "about", name: "About", path: "/about", icon: Info },
  { id: "contact", name: "Contact", path: "/contact", icon: Phone }
];
function Header({ cartCount }) {
  const navigate = useNavigate();
  const location = useLocation();
  const handleNavClick = (path) => {
    navigate(path);
  };
  const isActive = (path) => location.pathname === path;
  const navButtonClass = (path) =>
    isActive(path)
      ? "bg-primary text-white shadow-sm hover:bg-primary/90 hover:text-white"
      : "text-foreground hover:bg-primary/10 hover:text-primary";

  return (
    <header className="border-b bg-white sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between py-4">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => navigate("/dashboard")}
          >
            <UtensilsCrossed className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-xl font-medium text-primary">Lechon Ni Dodong</h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                Authentic Filipino Lechon
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <Button
                key={item.id}
                variant="ghost"
                onClick={() => handleNavClick(item.path)}
                aria-current={isActive(item.path) ? "page" : undefined}
                className={`text-base rounded-full px-5 transition-colors ${navButtonClass(item.path)}`}
              >
                {item.name}
              </Button>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/profile")}
              className="border-primary/20 hover:bg-primary/5"
            >
              <User className="h-4 w-4" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/cart")}
              className="relative border-primary/20 hover:bg-primary/5"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartCount > 0 && (
                <Badge className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs bg-primary text-white">
                  {cartCount}
                </Badge>
              )}
            </Button>

            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="md:hidden border-primary/20">
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent className="w-[86vw] max-w-[360px] border-l border-primary/10 bg-gradient-to-b from-orange-50 via-white to-white p-0">
                <SheetHeader className="border-b border-primary/10 bg-white/90 px-5 py-5 text-left backdrop-blur">
                  <div className="flex items-center gap-3 pr-10">
                    <div className="rounded-2xl bg-primary/10 p-2.5">
                      <UtensilsCrossed className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <SheetTitle className="text-lg text-foreground">Menu</SheetTitle>
                      <SheetDescription className="mt-1">
                        Browse pages and account actions
                      </SheetDescription>
                    </div>
                  </div>
                </SheetHeader>

                <div className="flex flex-col gap-6 px-4 py-5">
                  <div className="grid grid-cols-2 gap-3">
                    <SheetClose asChild>
                      <Button
                        variant="outline"
                        onClick={() => navigate("/profile")}
                        className="h-12 justify-start gap-2 rounded-2xl border-primary/15 bg-white text-foreground hover:bg-primary/5"
                      >
                        <User className="h-4 w-4 text-primary" />
                        Profile
                      </Button>
                    </SheetClose>
                    <SheetClose asChild>
                      <Button
                        variant="outline"
                        onClick={() => navigate("/cart")}
                        className="relative h-12 justify-start gap-2 rounded-2xl border-primary/15 bg-white text-foreground hover:bg-primary/5"
                      >
                        <ShoppingCart className="h-4 w-4 text-primary" />
                        Cart
                        {cartCount > 0 && (
                          <Badge className="ml-auto h-6 min-w-6 rounded-full bg-primary px-1.5 text-white">
                            {cartCount}
                          </Badge>
                        )}
                      </Button>
                    </SheetClose>
                  </div>

                  <div className="space-y-2">
                    <p className="px-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                      Navigate
                    </p>
                  {navItems.map((item) => (
                    <SheetClose asChild key={item.id}>
                      <Button
                        variant="ghost"
                        onClick={() => handleNavClick(item.path)}
                        aria-current={isActive(item.path) ? "page" : undefined}
                        className={`h-13 w-full justify-between rounded-2xl px-4 text-base transition-all ${
                          isActive(item.path)
                            ? "bg-primary text-white shadow-sm hover:bg-primary/90 hover:text-white"
                            : "bg-white/70 text-foreground hover:bg-primary/10 hover:text-primary"
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <item.icon className="h-4 w-4" />
                          {item.name}
                        </span>
                        <ChevronRight className="h-4 w-4 opacity-70" />
                      </Button>
                    </SheetClose>
                  ))}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
export {
  Header
};

