import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/shared/ProductCard";
import { useGetFeaturedProducts, getGetFeaturedProductsQueryKey, useGetNewArrivals, getGetNewArrivalsQueryKey } from "@workspace/api-client-react";

// Mock categories since API might not have them populated yet
const CATEGORIES = [
  { id: 1, name: 'Classic Abayas', nameAr: 'عبايات كلاسيكية', slug: 'classic-abayas', image: '/attached_assets/generated_images/category_abaya.jpg' },
  { id: 2, name: 'Occasion Wear', nameAr: 'عبايات مناسبات', slug: 'occasion', image: '/attached_assets/generated_images/category_kaftan.jpg' },
  { id: 3, name: 'Winter Collection', nameAr: 'المجموعة الشتوية', slug: 'winter', image: 'https://images.unsplash.com/photo-1596455607563-ad6193f76b13?q=80&w=800&auto=format&fit=crop' },
  { id: 4, name: 'Perfumes', nameAr: 'عطور', slug: 'perfumes', image: '/attached_assets/generated_images/category_perfume.jpg' },
];

export default function HomePage() {
  const { data: featuredProducts, isLoading: loadingFeatured } = useGetFeaturedProducts({ query: { queryKey: getGetFeaturedProductsQueryKey() } });
  const { data: newArrivals, isLoading: loadingNew } = useGetNewArrivals({ query: { queryKey: getGetNewArrivalsQueryKey() } });

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[90vh] w-full overflow-hidden flex items-center justify-center">
        <div className="absolute inset-0 z-0">
          <img 
            src="/attached_assets/generated_images/hero.jpg" 
            alt="Ridaa Luxury" 
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-background/60"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent"></div>
        </div>
        
        <div className="relative z-10 container mx-auto px-4 flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
          >
            <h2 className="font-arabic text-primary text-xl md:text-2xl mb-4 tracking-widest">تألقي بهويتك</h2>
            <h1 className="font-serif text-5xl md:text-7xl lg:text-8xl text-foreground font-medium tracking-wide mb-6">
              Midnight Elegance
            </h1>
            <p className="font-sans max-w-lg mx-auto text-muted-foreground text-sm md:text-base leading-relaxed mb-10">
              Discover our exclusive collection of luxury abayas, where traditional Arabian heritage meets contemporary haute couture. 
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" asChild className="text-sm tracking-widest uppercase font-semibold">
                <Link href="/products">
                  Shop Collection
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="text-sm tracking-widest uppercase font-semibold border-primary text-primary hover:bg-primary hover:text-primary-foreground">
                <Link href="/products?isNew=true">
                  New Arrivals
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center mb-16 text-center">
            <h2 className="font-arabic text-primary text-xl mb-2">تسوقي حسب الفئة</h2>
            <h3 className="font-serif text-3xl md:text-4xl tracking-wide uppercase">Categories</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {CATEGORIES.map((category, idx) => (
              <motion.div 
                key={category.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: idx * 0.1 }}
              >
                <Link href={`/products?category=${category.slug}`} className="group relative h-[400px] w-full overflow-hidden block">
                  <img 
                    src={category.image} 
                    alt={category.name} 
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-background/30 group-hover:bg-background/40 transition-colors duration-500"></div>
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                    <h4 className="font-arabic text-2xl text-foreground mb-2 transform translate-y-4 group-hover:translate-y-0 transition-transform duration-500">{category.nameAr}</h4>
                    <p className="font-serif text-sm tracking-widest uppercase text-foreground/90 opacity-0 group-hover:opacity-100 transition-opacity duration-500">{category.name}</p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-24 bg-card">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between mb-16">
            <div>
              <h2 className="font-arabic text-primary text-xl mb-2 text-start">مختارات مميزة</h2>
              <h3 className="font-serif text-3xl md:text-4xl tracking-wide uppercase text-start">Featured Edit</h3>
            </div>
            <Link href="/products?isFeatured=true" className="group flex items-center gap-2 text-sm uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors mt-6 md:mt-0">
              <span>View All</span>
              <ArrowLeft className="h-4 w-4 transform group-hover:-translate-x-2 transition-transform rtl:hidden" />
              <ArrowRight className="h-4 w-4 transform group-hover:translate-x-2 transition-transform hidden rtl:block" />
            </Link>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {loadingFeatured ? (
              // Skeletons
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="bg-muted aspect-[3/4] w-full mb-4"></div>
                  <div className="h-4 bg-muted w-3/4 mx-auto mb-2"></div>
                  <div className="h-3 bg-muted w-1/2 mx-auto"></div>
                </div>
              ))
            ) : featuredProducts?.items && featuredProducts.items.length > 0 ? (
              featuredProducts.items.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))
            ) : (
              // Empty State Fallback
              <div className="col-span-full text-center py-12 text-muted-foreground">
                No featured products available at the moment.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Craftsmanship Section */}
      <section className="py-24 relative bg-background overflow-hidden">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div 
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="relative aspect-square w-full max-w-md mx-auto lg:mx-0"
            >
              <img 
                src="/attached_assets/generated_images/about.jpg" 
                alt="Craftsmanship" 
                className="w-full h-full object-cover rounded-sm"
              />
              <div className="absolute -inset-4 border border-primary/30 -z-10 translate-x-4 -translate-y-4"></div>
            </motion.div>
            
            <motion.div 
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="flex flex-col text-center lg:text-start rtl:lg:text-end"
            >
              <h2 className="font-arabic text-primary text-2xl mb-4">قصة رداء</h2>
              <h3 className="font-serif text-4xl md:text-5xl tracking-wide uppercase mb-8">The Art of<br/>Modesty</h3>
              <p className="font-sans text-muted-foreground leading-relaxed mb-6">
                Every Ridaa garment is a testament to meticulous craftsmanship and uncompromising quality. We source the finest silks, crepes, and linens from around the world, entrusting them to master tailors who understand the delicate balance of drape and structure.
              </p>
              <p className="font-sans text-muted-foreground leading-relaxed mb-10">
                Our embroidery features pure gold threads, hand-stitched over hundreds of hours, creating heirlooms that transcend seasons and trends.
              </p>
              <Button variant="link" asChild className="self-center lg:self-start p-0 text-primary hover:text-primary/80 uppercase tracking-widest">
                <Link href="/about">
                  Discover Our Heritage <ArrowLeft className="ml-2 h-4 w-4 rtl:hidden" /><ArrowRight className="mr-2 h-4 w-4 hidden rtl:block" />
                </Link>
              </Button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="py-24 bg-background border-t border-border">
        <div className="container mx-auto px-4">
          <div className="flex flex-col items-center mb-16 text-center">
            <h2 className="font-arabic text-primary text-xl mb-2">وصل حديثاً</h2>
            <h3 className="font-serif text-3xl md:text-4xl tracking-wide uppercase">New Arrivals</h3>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {loadingNew ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="bg-muted aspect-[3/4] w-full mb-4"></div>
                </div>
              ))
            ) : newArrivals?.items && newArrivals.items.length > 0 ? (
              newArrivals.items.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))
            ) : null}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="py-24 bg-card border-t border-border">
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <h2 className="font-arabic text-primary text-2xl mb-4">النشرة البريدية</h2>
          <h3 className="font-serif text-3xl tracking-wide uppercase mb-6">Join The Atelier</h3>
          <p className="font-sans text-muted-foreground mb-10">
            Subscribe to receive exclusive access to new collections, private sales, and styling inspiration.
          </p>
          <form className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto" onSubmit={(e) => e.preventDefault()}>
            <input 
              type="email" 
              placeholder="Your email address" 
              className="flex h-12 w-full rounded-none border border-border bg-background px-4 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50"
              required
            />
            <Button type="submit" className="h-12 uppercase tracking-widest">
              Subscribe
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
