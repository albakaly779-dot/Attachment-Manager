import { useState } from "react";
import { useLocation, Link } from "wouter";
import { 
  useGetCart, getGetCartQueryKey,
  useCreateOrder, getListOrdersQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ChevronRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const shippingSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().min(8, "Valid phone number required"),
  address: z.string().min(5, "Full address required"),
  city: z.string().min(2, "City required"),
  state: z.string().optional(),
  country: z.string().min(2, "Country required"),
  postalCode: z.string().optional(),
  notes: z.string().optional(),
});

type ShippingFormValues = z.infer<typeof shippingSchema>;

export default function CheckoutPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [shippingData, setShippingData] = useState<ShippingFormValues | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"cash_on_delivery" | "online">("online");
  const [isSuccess, setIsSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");

  const { data: cart, isLoading } = useGetCart({ query: { queryKey: getGetCartQueryKey() } });

  const createOrder = useCreateOrder({
    mutation: {
      onSuccess: (data) => {
        setIsSuccess(true);
        setOrderNumber(data.orderNumber);
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
      },
      onError: (error: any) => {
        toast({ title: "Checkout Failed", description: error.message || "An error occurred during checkout", variant: "destructive" });
      }
    }
  });

  const form = useForm<ShippingFormValues>({
    resolver: zodResolver(shippingSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      country: "Saudi Arabia",
      postalCode: "",
      notes: "",
    }
  });

  const onShippingSubmit = (values: ShippingFormValues) => {
    setShippingData(values);
    setStep(2);
  };

  const handlePlaceOrder = () => {
    if (!shippingData) return;
    
    createOrder.mutate({
      data: {
        shippingAddress: shippingData,
        paymentMethod: paymentMethod as any,
        notes: shippingData.notes,
        couponCode: cart?.couponCode
      }
    });
  };

  if (isLoading) {
    return <div className="container mx-auto px-4 py-24 min-h-screen flex items-center justify-center">Loading checkout...</div>;
  }

  if (isSuccess) {
    return (
      <div className="container mx-auto px-4 py-32 text-center max-w-lg min-h-[70vh] flex flex-col items-center justify-center">
        <CheckCircle2 className="h-20 w-20 text-primary mb-6 mx-auto" />
        <h1 className="font-serif text-4xl mb-4">Order Confirmed</h1>
        <p className="font-arabic text-xl text-primary mb-6">تم تأكيد الطلب</p>
        <p className="text-muted-foreground mb-8">
          Thank you for shopping with Ridaa. Your order number is <span className="font-bold text-foreground">#{orderNumber}</span>. 
          We'll send you an email with your order details and tracking information once it ships.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild variant="outline" className="uppercase tracking-widest rounded-none border-border">
            <Link href="/account/orders">View Order</Link>
          </Button>
          <Button asChild className="uppercase tracking-widest rounded-none">
            <Link href="/products">Continue Shopping</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!cart?.items || cart.items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-32 text-center">
        <h1 className="font-serif text-3xl mb-4">Your cart is empty</h1>
        <Button asChild><Link href="/products">Return to Shop</Link></Button>
      </div>
    );
  }

  const subtotal = cart.subtotal;
  const shipping = 0; // Mock free shipping
  const total = cart.total || (subtotal - (cart.discount || 0) + shipping);

  return (
    <div className="bg-muted/30 min-h-screen pb-24">
      {/* Checkout Header */}
      <div className="bg-background border-b border-border py-6 mb-8">
        <div className="container mx-auto px-4 text-center">
          <Link href="/" className="inline-block">
            <span className="font-serif text-2xl font-medium tracking-wide">
              Ridaa <span className="font-arabic font-normal text-primary mx-1">|</span> رداء
            </span>
          </Link>
        </div>
      </div>

      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">
          
          {/* Main Checkout Area */}
          <div className="flex-1 order-2 lg:order-1">
            {/* Steps Progress */}
            <div className="flex items-center text-sm font-serif uppercase tracking-widest text-muted-foreground mb-10 overflow-x-auto pb-4 scrollbar-hide">
              <Link href="/cart" className="hover:text-primary transition-colors flex-shrink-0">Cart</Link>
              <ChevronRight className="h-4 w-4 mx-2 flex-shrink-0" />
              <span className={`flex-shrink-0 ${step >= 1 ? 'text-foreground font-medium' : ''}`}>Shipping</span>
              <ChevronRight className="h-4 w-4 mx-2 flex-shrink-0" />
              <span className={`flex-shrink-0 ${step >= 2 ? 'text-foreground font-medium' : ''}`}>Payment</span>
              <ChevronRight className="h-4 w-4 mx-2 flex-shrink-0" />
              <span className={`flex-shrink-0 ${step === 3 ? 'text-foreground font-medium' : ''}`}>Review</span>
            </div>

            {/* Step 1: Shipping */}
            {step === 1 && (
              <div className="bg-background p-6 md:p-8 border border-border">
                <h2 className="font-serif text-2xl uppercase tracking-widest mb-6">Shipping Address</h2>
                
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onShippingSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="fullName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Full Name *</FormLabel>
                            <FormControl>
                              <Input {...field} className="rounded-none bg-background border-border" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number *</FormLabel>
                            <FormControl>
                              <Input {...field} type="tel" className="rounded-none bg-background border-border" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Street Address *</FormLabel>
                          <FormControl>
                            <Input {...field} className="rounded-none bg-background border-border" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <FormField
                        control={form.control}
                        name="city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>City *</FormLabel>
                            <FormControl>
                              <Input {...field} className="rounded-none bg-background border-border" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="state"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>State/Province</FormLabel>
                            <FormControl>
                              <Input {...field} className="rounded-none bg-background border-border" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="postalCode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Postal Code</FormLabel>
                            <FormControl>
                              <Input {...field} className="rounded-none bg-background border-border" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country *</FormLabel>
                          <FormControl>
                            <Input {...field} disabled className="rounded-none bg-muted border-border" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Order Notes (Optional)</FormLabel>
                          <FormControl>
                            <Textarea {...field} className="rounded-none bg-background border-border min-h-[100px]" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-between items-center pt-6 border-t border-border mt-8">
                      <Button type="button" variant="ghost" onClick={() => setLocation("/cart")} className="text-muted-foreground hover:text-foreground">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Return to Cart
                      </Button>
                      <Button type="submit" size="lg" className="uppercase tracking-widest px-8">
                        Continue to Payment
                      </Button>
                    </div>
                  </form>
                </Form>
              </div>
            )}

            {/* Step 2: Payment */}
            {step === 2 && (
              <div className="bg-background p-6 md:p-8 border border-border">
                <h2 className="font-serif text-2xl uppercase tracking-widest mb-6">Payment Method</h2>
                
                <RadioGroup value={paymentMethod} onValueChange={(val: any) => setPaymentMethod(val)} className="space-y-4 mb-10">
                  <div className={`flex items-center space-x-3 space-x-reverse border border-border p-4 cursor-pointer transition-colors ${paymentMethod === 'online' ? 'bg-primary/5 border-primary' : 'hover:bg-muted/50'}`} onClick={() => setPaymentMethod('online')}>
                    <RadioGroupItem value="online" id="online" />
                    <Label htmlFor="online" className="flex-1 cursor-pointer font-medium text-base">Credit Card / Mada / Apple Pay</Label>
                    <div className="flex gap-2">
                      <div className="w-8 h-5 bg-muted rounded"></div>
                      <div className="w-8 h-5 bg-muted rounded"></div>
                    </div>
                  </div>
                  
                  <div className={`flex items-center space-x-3 space-x-reverse border border-border p-4 cursor-pointer transition-colors ${paymentMethod === 'cash_on_delivery' ? 'bg-primary/5 border-primary' : 'hover:bg-muted/50'}`} onClick={() => setPaymentMethod('cash_on_delivery')}>
                    <RadioGroupItem value="cash_on_delivery" id="cod" />
                    <Label htmlFor="cod" className="flex-1 cursor-pointer font-medium text-base">Cash on Delivery</Label>
                  </div>
                </RadioGroup>

                <div className="flex justify-between items-center pt-6 border-t border-border">
                  <Button type="button" variant="ghost" onClick={() => setStep(1)} className="text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to Shipping
                  </Button>
                  <Button onClick={() => setStep(3)} size="lg" className="uppercase tracking-widest px-8">
                    Review Order
                  </Button>
                </div>
              </div>
            )}

            {/* Step 3: Review */}
            {step === 3 && (
              <div className="space-y-8">
                <div className="bg-background p-6 md:p-8 border border-border">
                  <div className="flex justify-between items-center mb-6 border-b border-border pb-4">
                    <h2 className="font-serif text-2xl uppercase tracking-widest">Review & Place Order</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="font-serif uppercase tracking-widest text-sm text-muted-foreground">Shipping Address</h3>
                        <button onClick={() => setStep(1)} className="text-xs text-primary hover:underline uppercase">Edit</button>
                      </div>
                      {shippingData && (
                        <div className="text-sm space-y-1 bg-muted/30 p-4 border border-border">
                          <p className="font-medium">{shippingData.fullName}</p>
                          <p>{shippingData.address}</p>
                          <p>{shippingData.city}{shippingData.state ? `, ${shippingData.state}` : ''} {shippingData.postalCode}</p>
                          <p>{shippingData.country}</p>
                          <p className="mt-2 text-muted-foreground">{shippingData.phone}</p>
                        </div>
                      )}
                    </div>
                    
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <h3 className="font-serif uppercase tracking-widest text-sm text-muted-foreground">Payment Method</h3>
                        <button onClick={() => setStep(2)} className="text-xs text-primary hover:underline uppercase">Edit</button>
                      </div>
                      <div className="text-sm bg-muted/30 p-4 border border-border h-[calc(100%-24px)] flex items-center">
                        <p className="font-medium">
                          {paymentMethod === 'online' ? 'Online Payment (Credit Card / Apple Pay)' : 'Cash on Delivery'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-6 border-t border-border mt-8">
                    <Button type="button" variant="ghost" onClick={() => setStep(2)} className="text-muted-foreground hover:text-foreground">
                      <ArrowLeft className="mr-2 h-4 w-4" /> Back to Payment
                    </Button>
                    <Button 
                      onClick={handlePlaceOrder} 
                      size="lg" 
                      className="uppercase tracking-widest px-8"
                      disabled={createOrder.isPending}
                    >
                      {createOrder.isPending ? 'Processing...' : 'Place Order'}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary Sidebar */}
          <div className="w-full lg:w-[380px] order-1 lg:order-2">
            <div className="bg-background border border-border sticky top-24">
              <div className="p-6 border-b border-border bg-card">
                <h2 className="font-serif text-xl uppercase tracking-widest">Order Summary</h2>
              </div>
              
              <div className="p-6 max-h-[40vh] overflow-y-auto">
                <div className="space-y-4">
                  {cart.items.map(item => {
                    const imgUrl = item.product.images?.[0]?.url || "https://images.unsplash.com/photo-1583391733959-b3a1a4c9b1a5?q=80&w=200&auto=format&fit=crop";
                    return (
                      <div key={item.id} className="flex gap-4">
                        <div className="w-16 h-20 bg-muted relative">
                          <img src={imgUrl} alt={item.product.name} className="w-full h-full object-cover" />
                          <span className="absolute -top-2 -right-2 bg-primary text-primary-foreground text-xs w-5 h-5 flex items-center justify-center rounded-full">
                            {item.quantity}
                          </span>
                        </div>
                        <div className="flex-1 flex flex-col justify-center">
                          <h4 className="text-sm font-serif uppercase tracking-wider line-clamp-1">{item.product.name}</h4>
                          <h4 className="text-sm font-arabic line-clamp-1">{item.product.nameAr}</h4>
                          <p className="text-xs text-muted-foreground mt-1">SAR {item.price}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              
              <div className="p-6 bg-card border-t border-border">
                <div className="space-y-3 text-sm mb-4">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>SAR {subtotal}</span>
                  </div>
                  {cart.discount && cart.discount > 0 ? (
                    <div className="flex justify-between text-primary">
                      <span>Discount</span>
                      <span>- SAR {cart.discount}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between text-muted-foreground">
                    <span>Shipping</span>
                    <span>{shipping === 0 ? 'Free' : `SAR ${shipping}`}</span>
                  </div>
                </div>
                
                <div className="flex justify-between items-center border-t border-border pt-4">
                  <span className="font-serif text-lg uppercase tracking-wide">Total</span>
                  <span className="text-xl font-medium text-primary">SAR {total}</span>
                </div>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
