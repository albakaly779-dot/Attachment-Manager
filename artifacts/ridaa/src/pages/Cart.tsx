import { Link, useLocation } from "wouter";
import { 
  useGetCart, getGetCartQueryKey,
  useUpdateCartItem, useRemoveCartItem,
  useValidateCoupon
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Minus, Plus, Trash2, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function CartPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [couponCode, setCouponCode] = useState("");

  const { data: cart, isLoading } = useGetCart({ query: { queryKey: getGetCartQueryKey() } });

  const updateItem = useUpdateCartItem({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() })
    }
  });

  const removeItem = useRemoveCartItem({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() })
    }
  });

  const validateCoupon = useValidateCoupon({
    mutation: {
      onSuccess: (data) => {
        toast({ title: "Coupon Applied", description: `Discount applied successfully.` });
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
      },
      onError: () => {
        toast({ title: "Invalid Coupon", description: "This coupon is not valid.", variant: "destructive" });
      }
    }
  });

  const handleUpdateQuantity = (productId: number, variantId: number | null | undefined, currentQuantity: number, change: number) => {
    const newQuantity = currentQuantity + change;
    if (newQuantity < 1) return;
    
    updateItem.mutate({
      productId,
      data: { quantity: newQuantity }
    });
  };

  const handleRemove = (productId: number) => {
    removeItem.mutate({ productId });
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode) return;
    validateCoupon.mutate({ data: { code: couponCode, subtotal: cart?.subtotal } });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-24 animate-pulse">
        <h1 className="font-serif text-4xl mb-12">Your Cart</h1>
        <div className="flex flex-col lg:flex-row gap-12">
          <div className="flex-1 space-y-6">
            {[1,2].map(i => (
              <div key={i} className="h-32 bg-muted w-full"></div>
            ))}
          </div>
          <div className="w-full lg:w-1/3 h-96 bg-muted"></div>
        </div>
      </div>
    );
  }

  if (!cart?.items || cart.items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-32 flex flex-col items-center justify-center text-center">
        <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
          <ShoppingBagIcon className="h-10 w-10 text-muted-foreground" />
        </div>
        <h1 className="font-serif text-3xl mb-2">Your cart is empty</h1>
        <p className="text-muted-foreground mb-8">Looks like you haven't added any items to your cart yet.</p>
        <Button asChild size="lg" className="uppercase tracking-widest px-8">
          <Link href="/products">Continue Shopping</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12 md:py-24">
      <div className="flex flex-col items-center mb-12 text-center">
        <h1 className="font-serif text-4xl tracking-wide uppercase mb-2">Shopping Cart</h1>
        <p className="font-arabic text-primary text-xl">سلة المشتريات</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">
        {/* Cart Items */}
        <div className="flex-1">
          <div className="hidden md:grid grid-cols-12 gap-4 pb-4 border-b border-border text-sm font-serif uppercase tracking-widest text-muted-foreground mb-6">
            <div className="col-span-6">Product</div>
            <div className="col-span-2 text-center">Price</div>
            <div className="col-span-2 text-center">Quantity</div>
            <div className="col-span-2 text-end">Total</div>
          </div>

          <div className="space-y-6">
            {cart.items.map((item) => {
              const imgUrl = item.product.images?.[0]?.url || "https://images.unsplash.com/photo-1583391733959-b3a1a4c9b1a5?q=80&w=200&auto=format&fit=crop";
              const itemTotal = item.price * item.quantity;
              
              return (
                <div key={item.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 py-4 border-b border-border items-center">
                  <div className="col-span-1 md:col-span-6 flex gap-4">
                    <Link href={`/products/${item.product.slug}`} className="block w-24 h-32 bg-muted flex-shrink-0">
                      <img src={imgUrl} alt={item.product.name} className="w-full h-full object-cover" />
                    </Link>
                    <div className="flex flex-col justify-center">
                      <Link href={`/products/${item.product.slug}`} className="hover:text-primary transition-colors">
                        <h3 className="font-arabic text-lg mb-1">{item.product.nameAr}</h3>
                        <p className="font-serif text-sm uppercase tracking-wider">{item.product.name}</p>
                      </Link>
                      {item.variant && (
                        <div className="mt-2 text-sm text-muted-foreground">
                          {item.variant.color && <span className="mr-3">Color: {item.variant.color}</span>}
                          {item.variant.size && <span>Size: {item.variant.size}</span>}
                        </div>
                      )}
                      <button 
                        onClick={() => handleRemove(item.productId)}
                        className="text-xs text-destructive hover:underline mt-4 self-start flex items-center"
                        disabled={removeItem.isPending}
                      >
                        <Trash2 className="h-3 w-3 mr-1" /> Remove
                      </button>
                    </div>
                  </div>
                  
                  <div className="col-span-1 md:col-span-2 flex justify-between md:justify-center items-center">
                    <span className="md:hidden text-sm text-muted-foreground uppercase tracking-widest">Price:</span>
                    <span className="font-medium">SAR {item.price}</span>
                  </div>
                  
                  <div className="col-span-1 md:col-span-2 flex justify-between md:justify-center items-center">
                    <span className="md:hidden text-sm text-muted-foreground uppercase tracking-widest">Quantity:</span>
                    <div className="flex items-center border border-border">
                      <button 
                        onClick={() => handleUpdateQuantity(item.productId, item.variantId, item.quantity, -1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-50"
                        disabled={updateItem.isPending || item.quantity <= 1}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <button 
                        onClick={() => handleUpdateQuantity(item.productId, item.variantId, item.quantity, 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-muted transition-colors disabled:opacity-50"
                        disabled={updateItem.isPending}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="col-span-1 md:col-span-2 flex justify-between md:justify-end items-center">
                    <span className="md:hidden text-sm text-muted-foreground uppercase tracking-widest">Total:</span>
                    <span className="font-medium text-primary">SAR {itemTotal}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Summary */}
        <div className="w-full lg:w-[380px] flex-shrink-0">
          <div className="bg-card p-6 md:p-8 border border-border">
            <h2 className="font-serif text-xl uppercase tracking-widest mb-6 border-b border-border pb-4">Order Summary</h2>
            
            <div className="space-y-4 mb-6">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>SAR {cart.subtotal}</span>
              </div>
              
              {cart.discount && cart.discount > 0 ? (
                <div className="flex justify-between text-primary">
                  <span>Discount</span>
                  <span>- SAR {cart.discount}</span>
                </div>
              ) : null}
              
              <div className="flex justify-between text-muted-foreground">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>
            </div>

            <form onSubmit={handleApplyCoupon} className="flex gap-2 mb-8">
              <Input 
                placeholder="Gift card or discount code" 
                className="rounded-none border-border bg-background"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
              />
              <Button type="submit" variant="outline" className="rounded-none" disabled={validateCoupon.isPending || !couponCode}>
                Apply
              </Button>
            </form>
            
            <div className="flex justify-between items-center border-t border-border pt-6 mb-8">
              <span className="font-serif text-lg uppercase tracking-wide">Total</span>
              <span className="text-2xl font-medium text-primary">SAR {cart.total || cart.subtotal - (cart.discount || 0)}</span>
            </div>
            
            <Button 
              className="w-full h-14 uppercase tracking-widest" 
              onClick={() => setLocation("/checkout")}
            >
              Proceed to Checkout <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            
            <div className="mt-6 text-center">
              <p className="text-xs text-muted-foreground mb-4">Secure payment processing</p>
              <div className="flex justify-center gap-2">
                {/* Payment method icons placeholders */}
                <div className="w-10 h-6 bg-muted rounded"></div>
                <div className="w-10 h-6 bg-muted rounded"></div>
                <div className="w-10 h-6 bg-muted rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Just a small icon component for the empty state
function ShoppingBagIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}
