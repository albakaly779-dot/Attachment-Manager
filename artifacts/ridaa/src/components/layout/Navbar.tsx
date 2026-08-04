import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Search, ShoppingBag, Heart, User as UserIcon, Menu, X, LogOut, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetCart, getGetCartQueryKey } from "@workspace/api-client-react";
import { useGetWishlist, getGetWishlistQueryKey } from "@workspace/api-client-react";
import { useState, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [, setLocation] = useLocation();

  const { data: cart } = useGetCart({ query: { queryKey: getGetCartQueryKey() } });
  const { data: wishlist } = useGetWishlist({ query: { queryKey: getGetWishlistQueryKey(), enabled: isAuthenticated } });

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const cartItemsCount = cart?.itemCount || 0;
  const wishlistItemsCount = wishlist?.length || 0;

  const handleLogout = () => {
    logout();
    setLocation("/");
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        isScrolled ? "glass shadow-sm" : "bg-transparent absolute"
      }`}
    >
      <div className="container mx-auto px-4">
        <div className="flex h-20 items-center justify-between">
          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(true)}>
              <Menu className="h-6 w-6" />
            </Button>
          </div>

          {/* Logo */}
          <div className="flex-1 text-center md:text-start md:flex-none">
            <Link href="/" className="inline-block">
              <span className="font-serif text-2xl md:text-3xl font-medium tracking-wide">
                Ridaa <span className="font-arabic font-normal text-primary mx-1">|</span> رداء
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex flex-1 items-center justify-center gap-8 font-sans text-sm font-medium">
            <Link href="/" className="hover:text-primary transition-colors">الرئيسية / Home</Link>
            <Link href="/products" className="hover:text-primary transition-colors">المجموعة / Collection</Link>
            <Link href="/products?isBestSeller=true" className="hover:text-primary transition-colors">الأكثر مبيعاً / Best Sellers</Link>
            {isAdmin && <Link href="/admin" className="text-primary hover:text-primary/80 transition-colors">Admin Dashboard</Link>}
          </nav>

          {/* Icons */}
          <div className="flex items-center gap-2 md:gap-4 flex-none">
            <Button variant="ghost" size="icon" className="hover:text-primary">
              <Search className="h-5 w-5" />
            </Button>
            
            {isAuthenticated ? (
              <Link href="/account/wishlist" className="relative group p-2 flex items-center justify-center hover:text-primary transition-colors">
                <Heart className="h-5 w-5" />
                {wishlistItemsCount > 0 && (
                  <span className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {wishlistItemsCount}
                  </span>
                )}
              </Link>
            ) : (
              <Link href="/auth/login" className="p-2 flex items-center justify-center hover:text-primary transition-colors">
                <Heart className="h-5 w-5" />
              </Link>
            )}

            <Link href="/cart" className="relative group p-2 flex items-center justify-center hover:text-primary transition-colors">
              <ShoppingBag className="h-5 w-5" />
              {cartItemsCount > 0 && (
                <span className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {cartItemsCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="hover:text-primary rounded-full">
                    <UserIcon className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="flex items-center justify-start gap-2 p-2">
                    <div className="flex flex-col space-y-1 leading-none">
                      {user?.name && <p className="font-medium">{user.name}</p>}
                      {user?.email && <p className="w-[200px] truncate text-sm text-muted-foreground">{user.email}</p>}
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/account" className="cursor-pointer flex w-full">حسابي / Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/account/orders" className="cursor-pointer flex w-full">طلباتي / Orders</Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/admin" className="cursor-pointer flex w-full text-primary">لوحة التحكم / Admin</Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:bg-destructive/10 cursor-pointer">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>تسجيل الخروج / Logout</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link href="/auth/login" className="hidden md:flex p-2 items-center justify-center hover:text-primary transition-colors">
                <UserIcon className="h-5 w-5" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm md:hidden">
          <div className="fixed inset-y-0 right-0 w-full max-w-sm bg-card p-6 shadow-xl border-l border-border">
            <div className="flex items-center justify-between mb-8">
              <span className="font-serif text-2xl font-medium tracking-wide">
                Ridaa <span className="font-arabic font-normal text-primary mx-1">|</span> رداء
              </span>
              <Button variant="ghost" size="icon" onClick={() => setMobileMenuOpen(false)}>
                <X className="h-6 w-6" />
              </Button>
            </div>
            
            <nav className="flex flex-col gap-6 text-lg font-medium">
              <Link href="/" onClick={() => setMobileMenuOpen(false)} className="hover:text-primary">الرئيسية / Home</Link>
              <Link href="/products" onClick={() => setMobileMenuOpen(false)} className="hover:text-primary">المجموعة / Collection</Link>
              <Link href="/products?isBestSeller=true" onClick={() => setMobileMenuOpen(false)} className="hover:text-primary">الأكثر مبيعاً / Best Sellers</Link>
              
              <div className="h-px bg-border my-2" />
              
              {isAuthenticated ? (
                <>
                  <Link href="/account" onClick={() => setMobileMenuOpen(false)} className="hover:text-primary">حسابي / Profile</Link>
                  <Link href="/account/orders" onClick={() => setMobileMenuOpen(false)} className="hover:text-primary">طلباتي / Orders</Link>
                  <Link href="/account/wishlist" onClick={() => setMobileMenuOpen(false)} className="hover:text-primary">المفضلة / Wishlist</Link>
                  {isAdmin && <Link href="/admin" onClick={() => setMobileMenuOpen(false)} className="text-primary">لوحة التحكم / Admin</Link>}
                  <button onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="text-start text-destructive mt-4">
                    تسجيل الخروج / Logout
                  </button>
                </>
              ) : (
                <Link href="/auth/login" onClick={() => setMobileMenuOpen(false)} className="hover:text-primary text-primary">تسجيل الدخول / Login</Link>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
