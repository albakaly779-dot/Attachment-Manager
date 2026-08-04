import { Link } from "wouter";
import { Heart, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard as ProductCardType } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { 
  useGetWishlist, getGetWishlistQueryKey, 
  useAddToWishlist, useRemoveFromWishlist,
  useAddCartItem, getGetCartQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface ProductCardProps {
  product: ProductCardType;
}

export function ProductCard({ product }: ProductCardProps) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: wishlist } = useGetWishlist({ 
    query: { queryKey: getGetWishlistQueryKey(), enabled: isAuthenticated } 
  });
  
  const isWishlisted = wishlist?.some(item => item.productId === product.id);

  const addToWishlist = useAddToWishlist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey() });
        toast({ title: "أضيف للمفضلة", description: "Added to wishlist" });
      }
    }
  });

  const removeFromWishlist = useRemoveFromWishlist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey() });
        toast({ title: "أزيل من المفضلة", description: "Removed from wishlist" });
      }
    }
  });

  const addToCart = useAddCartItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "أضيف للسلة", description: "Added to cart successfully" });
      }
    }
  });

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast({ title: "يرجى تسجيل الدخول", description: "Please login to use wishlist", variant: "destructive" });
      return;
    }
    
    if (isWishlisted) {
      removeFromWishlist.mutate({ productId: product.id });
    } else {
      addToWishlist.mutate({ data: { productId: product.id } });
    }
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    addToCart.mutate({ data: { productId: product.id, quantity: 1 } });
  };

  const mainImage = product.images?.[0]?.url || "https://images.unsplash.com/photo-1583391733959-b3a1a4c9b1a5?q=80&w=600&auto=format&fit=crop";
  const hoverImage = product.images?.[1]?.url || mainImage;
  const hasDiscount = product.comparePrice && product.comparePrice > product.price;

  return (
    <Link href={`/products/${product.slug}`}>
      <motion.div 
        className="group relative flex flex-col h-full bg-card overflow-hidden"
        whileHover={{ y: -5 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        {/* Image Container */}
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
          <img 
            src={mainImage} 
            alt={product.name}
            className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 group-hover:opacity-0"
          />
          <img 
            src={hoverImage} 
            alt={`${product.name} alternate view`}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-0 transition-opacity duration-700 group-hover:opacity-100"
          />

          {/* Badges */}
          <div className="absolute top-4 left-4 flex flex-col gap-2">
            {product.isNew && (
              <span className="bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-wider px-2 py-1">New</span>
            )}
            {hasDiscount && (
              <span className="bg-destructive text-destructive-foreground text-[10px] font-bold uppercase tracking-wider px-2 py-1">
                Sale
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="absolute top-4 right-4 flex flex-col gap-2 opacity-0 transform translate-x-4 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0">
            <button 
              onClick={handleWishlistToggle}
              className={`flex h-9 w-9 items-center justify-center rounded-full bg-background/80 backdrop-blur-sm text-foreground hover:bg-primary hover:text-primary-foreground transition-colors ${isWishlisted ? 'text-primary' : ''}`}
              disabled={addToWishlist.isPending || removeFromWishlist.isPending}
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Add to Cart Overlay */}
          <div className="absolute bottom-0 left-0 w-full p-4 translate-y-full opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <Button 
              onClick={handleAddToCart} 
              className="w-full bg-background/90 backdrop-blur-sm text-foreground hover:bg-primary hover:text-primary-foreground"
              disabled={!product.inStock || addToCart.isPending}
            >
              <ShoppingBag className="mr-2 h-4 w-4" />
              {product.inStock === false ? 'Out of Stock' : 'أضف للسلة / Add to Cart'}
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-col pt-4 pb-2 px-2 flex-grow text-center">
          <h3 className="font-arabic text-lg font-medium tracking-wide mb-1 line-clamp-1">{product.nameAr}</h3>
          <p className="font-serif text-sm text-muted-foreground uppercase tracking-widest mb-3 line-clamp-1">{product.name}</p>
          <div className="mt-auto flex items-center justify-center gap-2">
            {hasDiscount ? (
              <>
                <span className="font-sans text-sm text-muted-foreground line-through">SAR {product.comparePrice}</span>
                <span className="font-sans text-base font-medium text-primary">SAR {product.price}</span>
              </>
            ) : (
              <span className="font-sans text-base font-medium">SAR {product.price}</span>
            )}
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
