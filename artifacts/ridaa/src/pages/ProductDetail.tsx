import { useState } from "react";
import { useRoute } from "wouter";
import { 
  useGetProduct, getGetProductQueryKey, 
  useAddCartItem, getGetCartQueryKey,
  useGetWishlist, getGetWishlistQueryKey,
  useAddToWishlist, useRemoveFromWishlist,
  useListReviews, getListReviewsQueryKey,
  useGetFeaturedProducts, getGetFeaturedProductsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Heart, ShoppingBag, Star, ChevronRight, ChevronLeft, Minus, Plus } from "lucide-react";
import { ProductCard } from "@/components/shared/ProductCard";
import { motion, AnimatePresence } from "framer-motion";

export default function ProductDetail({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  const { data: product, isLoading } = useGetProduct(slug, {
    query: { queryKey: getGetProductQueryKey(slug), enabled: !!slug }
  });

  const { data: wishlist } = useGetWishlist({ 
    query: { queryKey: getGetWishlistQueryKey(), enabled: isAuthenticated } 
  });
  
  const isWishlisted = wishlist?.some(item => item.productId === product?.id);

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

  const handleWishlistToggle = () => {
    if (!isAuthenticated) {
      toast({ title: "يرجى تسجيل الدخول", description: "Please login to use wishlist", variant: "destructive" });
      return;
    }
    if (!product) return;
    
    if (isWishlisted) {
      removeFromWishlist.mutate({ productId: product.id });
    } else {
      addToWishlist.mutate({ data: { productId: product.id } });
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    
    // Find variant id if selected
    let variantId = null;
    if (product.variants?.length > 0) {
      if (!selectedColor || !selectedSize) {
        toast({ title: "Missing selection", description: "Please select color and size", variant: "destructive" });
        return;
      }
      const variant = product.variants.find(v => v.color === selectedColor && v.size === selectedSize);
      if (variant) variantId = variant.id;
    }

    addToCart.mutate({ 
      data: { 
        productId: product.id, 
        variantId: variantId, 
        quantity 
      } 
    });
  };

  // Get related products (mocked with featured)
  const { data: featuredProducts } = useGetFeaturedProducts({ query: { queryKey: getGetFeaturedProductsQueryKey() } });

  // Reviews
  const { data: reviews } = useListReviews(product?.id || 0, {
    query: { queryKey: getListReviewsQueryKey(product?.id || 0), enabled: !!product?.id }
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-12 md:py-24 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          <div className="aspect-[3/4] bg-muted w-full"></div>
          <div className="space-y-6">
            <div className="h-10 bg-muted w-3/4"></div>
            <div className="h-6 bg-muted w-1/4"></div>
            <div className="h-24 bg-muted w-full"></div>
            <div className="h-12 bg-muted w-full"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-32 text-center">
        <h1 className="font-serif text-3xl mb-4">Product Not Found</h1>
        <Button asChild><wouter.Link href="/products">Back to Shop</wouter.Link></Button>
      </div>
    );
  }

  const images = product.images?.length > 0 
    ? product.images.sort((a,b) => a.sortOrder - b.sortOrder).map(i => i.url) 
    : ["https://images.unsplash.com/photo-1583391733959-b3a1a4c9b1a5?q=80&w=800&auto=format&fit=crop"];

  // Unique colors and sizes
  const colors = Array.from(new Set(product.variants?.map(v => v.color).filter(Boolean)));
  const sizes = Array.from(new Set(product.variants?.map(v => v.size).filter(Boolean)));
  
  // Set defaults if not selected and available
  if (colors.length > 0 && !selectedColor) setSelectedColor(colors[0] as string);
  if (sizes.length > 0 && !selectedSize) setSelectedSize(sizes[0] as string);

  const hasDiscount = product.comparePrice && product.comparePrice > product.price;

  return (
    <div className="container mx-auto px-4 py-12 md:py-24">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-24">
        
        {/* Images */}
        <div className="flex flex-col gap-4">
          <div className="relative aspect-[3/4] w-full bg-muted overflow-hidden group">
            <AnimatePresence mode="wait">
              <motion.img 
                key={selectedImageIndex}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
                src={images[selectedImageIndex]} 
                alt={product.name} 
                className="w-full h-full object-cover"
              />
            </AnimatePresence>
            
            {images.length > 1 && (
              <>
                <button 
                  onClick={() => setSelectedImageIndex(prev => prev === 0 ? images.length - 1 : prev - 1)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 h-10 w-10 bg-background/50 hover:bg-background/90 rounded-full flex items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button 
                  onClick={() => setSelectedImageIndex(prev => prev === images.length - 1 ? 0 : prev + 1)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 h-10 w-10 bg-background/50 hover:bg-background/90 rounded-full flex items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
          
          {images.length > 1 && (
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
              {images.map((img, idx) => (
                <button 
                  key={idx} 
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative flex-none w-20 aspect-[3/4] overflow-hidden ${selectedImageIndex === idx ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : 'opacity-70 hover:opacity-100'} transition-all`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">{product.tags?.[0] || "Collection"}</span>
            {product.averageRating > 0 && (
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-primary text-primary" />
                <span className="text-sm">{product.averageRating} ({product.reviewCount})</span>
              </div>
            )}
          </div>
          
          <h1 className="font-arabic text-3xl md:text-4xl text-primary mb-2">{product.nameAr}</h1>
          <h2 className="font-serif text-2xl md:text-3xl uppercase tracking-wide mb-6">{product.name}</h2>
          
          <div className="flex items-center gap-4 mb-8">
            {hasDiscount ? (
              <>
                <span className="font-sans text-xl text-muted-foreground line-through">SAR {product.comparePrice}</span>
                <span className="font-sans text-2xl font-medium text-primary">SAR {product.price}</span>
              </>
            ) : (
              <span className="font-sans text-2xl font-medium">SAR {product.price}</span>
            )}
          </div>

          <p className="font-sans text-muted-foreground leading-relaxed mb-8">{product.description}</p>
          <p className="font-arabic text-muted-foreground leading-relaxed mb-10 text-end" dir="rtl">{product.descriptionAr}</p>

          <hr className="border-border mb-8" />

          {/* Variants */}
          {colors.length > 0 && (
            <div className="mb-6">
              <span className="block text-sm uppercase tracking-widest mb-3">Color</span>
              <div className="flex gap-3">
                {colors.map(color => (
                  <button 
                    key={color as string}
                    onClick={() => setSelectedColor(color as string)}
                    className={`px-4 py-2 border text-sm transition-colors ${selectedColor === color ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-foreground'}`}
                  >
                    {color as string}
                  </button>
                ))}
              </div>
            </div>
          )}

          {sizes.length > 0 && (
            <div className="mb-8">
              <div className="flex justify-between items-center mb-3">
                <span className="block text-sm uppercase tracking-widest">Size</span>
                <a href="#" className="text-xs underline text-muted-foreground hover:text-primary">Size Guide</a>
              </div>
              <div className="flex gap-3 flex-wrap">
                {sizes.map(size => (
                  <button 
                    key={size as string}
                    onClick={() => setSelectedSize(size as string)}
                    className={`w-12 h-12 flex items-center justify-center border text-sm transition-colors ${selectedSize === size ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-foreground'}`}
                  >
                    {size as string}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-4 mb-10">
            <div className="flex items-center border border-border">
              <button 
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                className="w-10 h-12 flex items-center justify-center hover:bg-muted transition-colors"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-12 text-center text-sm font-medium">{quantity}</span>
              <button 
                onClick={() => setQuantity(q => q + 1)}
                className="w-10 h-12 flex items-center justify-center hover:bg-muted transition-colors"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            
            <Button 
              onClick={handleAddToCart}
              disabled={addToCart.isPending || !product.inStock}
              className="flex-1 h-12 uppercase tracking-widest"
            >
              <ShoppingBag className="mr-2 h-4 w-4" />
              {product.inStock === false ? 'Out of Stock' : 'Add to Cart'}
            </Button>
            
            <Button 
              variant="outline" 
              onClick={handleWishlistToggle}
              disabled={addToWishlist.isPending || removeFromWishlist.isPending}
              className={`w-12 h-12 p-0 border-border ${isWishlisted ? 'text-primary border-primary' : ''}`}
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-current' : ''}`} />
            </Button>
          </div>

          {/* Details Tabs */}
          <Tabs defaultValue="fabric" className="w-full">
            <TabsList className="w-full justify-start rounded-none border-b border-border bg-transparent h-auto p-0 mb-6 space-x-8">
              <TabsTrigger value="fabric" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 text-sm uppercase tracking-widest">Fabric & Care</TabsTrigger>
              <TabsTrigger value="shipping" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 text-sm uppercase tracking-widest">Shipping</TabsTrigger>
              <TabsTrigger value="reviews" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 py-3 text-sm uppercase tracking-widest">Reviews</TabsTrigger>
            </TabsList>
            <TabsContent value="fabric" className="text-muted-foreground text-sm leading-relaxed">
              <p>{product.fabric || "Premium imported fabric selected for its perfect drape and comfort. Dry clean only to preserve the delicate embroidery."}</p>
              <p className="mt-2 text-end font-arabic" dir="rtl">{product.fabricAr || "قماش فاخر مستورد تم اختياره لتدلّيه المثالي وراحته. التنظيف الجاف فقط للحفاظ على التطريز الدقيق."}</p>
            </TabsContent>
            <TabsContent value="shipping" className="text-muted-foreground text-sm leading-relaxed">
              <p>Free express shipping within KSA and GCC on orders over SAR 1000.</p>
              <p>International delivery available via DHL Express (3-5 business days).</p>
              <p>Returns accepted within 14 days of delivery for unworn items in original packaging.</p>
            </TabsContent>
            <TabsContent value="reviews" className="text-sm">
              {reviews?.length ? (
                <div className="space-y-6">
                  {reviews.map(review => (
                    <div key={review.id} className="border-b border-border pb-6 last:border-0">
                      <div className="flex items-center gap-2 mb-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`h-3 w-3 ${i < review.rating ? 'fill-primary text-primary' : 'text-muted'}`} />
                        ))}
                      </div>
                      <p className="font-medium mb-1">{review.userName || "Guest User"}</p>
                      <p className="text-muted-foreground">{review.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground italic">No reviews yet for this piece.</p>
              )}
            </TabsContent>
          </Tabs>

        </div>
      </div>

      {/* Related Products */}
      {featuredProducts?.items && featuredProducts.items.length > 0 && (
        <div className="mt-32">
          <div className="text-center mb-12">
            <h3 className="font-arabic text-primary text-xl mb-2">تسوقي أيضاً</h3>
            <h4 className="font-serif text-2xl uppercase tracking-wide">You May Also Like</h4>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {featuredProducts.items.slice(0, 4).map(prod => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
