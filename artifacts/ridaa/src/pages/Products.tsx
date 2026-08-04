import { useState } from "react";
import { useLocation } from "wouter";
import { ProductCard } from "@/components/shared/ProductCard";
import { useListProducts, getListProductsQueryKey, useListCategories, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function ProductsPage() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [categoryId, setCategoryId] = useState<number | null>(
    searchParams.get("categoryId") ? Number(searchParams.get("categoryId")) : null
  );
  const [sort, setSort] = useState<any>(searchParams.get("sort") || "newest");
  const [inStock, setInStock] = useState<boolean>(searchParams.get("inStock") === "true");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { data: categories } = useListCategories({ query: { queryKey: getListCategoriesQueryKey() } });
  
  const { data, isLoading } = useListProducts(
    { 
      page, 
      limit: 12, 
      search: search || null, 
      categoryId, 
      sort, 
      inStock: inStock || null 
    },
    { 
      query: { 
        queryKey: getListProductsQueryKey({ page, limit: 12, search: search || null, categoryId, sort, inStock: inStock || null }) 
      } 
    }
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setCategoryId(null);
    setSort("newest");
    setInStock(false);
    setPage(1);
  };

  return (
    <div className="container mx-auto px-4 py-12 md:py-24">
      {/* Header */}
      <div className="flex flex-col items-center mb-16 text-center">
        <h1 className="font-serif text-4xl md:text-5xl tracking-wide uppercase mb-4">The Collection</h1>
        <p className="font-arabic text-primary text-xl">المجموعة الكاملة</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-12">
        {/* Mobile Filter Toggle */}
        <div className="lg:hidden flex items-center justify-between mb-4">
          <Button variant="outline" onClick={() => setMobileFiltersOpen(true)} className="border-border">
            <SlidersHorizontal className="mr-2 h-4 w-4" />
            Filters & Sort
          </Button>
          <p className="text-sm text-muted-foreground">{data?.total || 0} Products</p>
        </div>

        {/* Sidebar Filters */}
        <aside className={`
          fixed inset-0 z-50 bg-background lg:static lg:block lg:w-1/4 xl:w-1/5 lg:bg-transparent lg:z-auto transition-transform duration-300
          ${mobileFiltersOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}
        `}>
          <div className="h-full overflow-y-auto lg:overflow-visible p-6 lg:p-0">
            <div className="flex items-center justify-between lg:hidden mb-8">
              <h2 className="font-serif text-2xl uppercase">Filters</h2>
              <Button variant="ghost" size="icon" onClick={() => setMobileFiltersOpen(false)}>
                <X className="h-6 w-6" />
              </Button>
            </div>

            <div className="space-y-10">
              {/* Search */}
              <div>
                <h3 className="font-serif uppercase tracking-widest text-sm mb-4 border-b border-border pb-2">Search</h3>
                <form onSubmit={handleSearch} className="relative">
                  <Input 
                    type="search" 
                    placeholder="Search collection..." 
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 bg-transparent rounded-none border-border focus-visible:ring-primary"
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                </form>
              </div>

              {/* Categories */}
              <div>
                <h3 className="font-serif uppercase tracking-widest text-sm mb-4 border-b border-border pb-2">Category</h3>
                <div className="space-y-3">
                  <button 
                    onClick={() => { setCategoryId(null); setPage(1); }}
                    className={`block w-full text-start text-sm transition-colors ${categoryId === null ? 'text-primary font-medium' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    All Collections / جميع المجموعات
                  </button>
                  {categories?.map((cat) => (
                    <button 
                      key={cat.id}
                      onClick={() => { setCategoryId(cat.id); setPage(1); }}
                      className={`block w-full text-start text-sm transition-colors ${categoryId === cat.id ? 'text-primary font-medium' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                      {cat.name} / {cat.nameAr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort */}
              <div>
                <h3 className="font-serif uppercase tracking-widest text-sm mb-4 border-b border-border pb-2">Sort By</h3>
                <Select value={sort} onValueChange={(val) => { setSort(val); setPage(1); }}>
                  <SelectTrigger className="w-full rounded-none border-border bg-transparent">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest Arrivals</SelectItem>
                    <SelectItem value="price_asc">Price: Low to High</SelectItem>
                    <SelectItem value="price_desc">Price: High to Low</SelectItem>
                    <SelectItem value="best_selling">Best Selling</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Availability */}
              <div>
                <h3 className="font-serif uppercase tracking-widest text-sm mb-4 border-b border-border pb-2">Availability</h3>
                <div className="flex items-center space-x-2">
                  <Switch 
                    id="in-stock" 
                    checked={inStock} 
                    onCheckedChange={(val) => { setInStock(val); setPage(1); }} 
                  />
                  <Label htmlFor="in-stock" className="text-sm font-normal cursor-pointer">In Stock Only</Label>
                </div>
              </div>

              <Button variant="outline" className="w-full uppercase tracking-widest text-xs rounded-none border-border" onClick={clearFilters}>
                Clear All Filters
              </Button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1">
          <div className="hidden lg:flex items-center justify-between mb-8 pb-4 border-b border-border">
            <p className="text-sm text-muted-foreground">{data?.total || 0} Products Found</p>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="bg-muted aspect-[3/4] w-full mb-4"></div>
                  <div className="h-4 bg-muted w-3/4 mx-auto mb-2"></div>
                  <div className="h-3 bg-muted w-1/2 mx-auto"></div>
                </div>
              ))}
            </div>
          ) : data?.items && data.items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-8">
                {data.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {data.total > 12 && (
                <div className="mt-16 flex justify-center gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="rounded-none border-border"
                  >
                    Previous
                  </Button>
                  <span className="flex items-center px-4 font-serif text-sm">
                    Page {page} of {Math.ceil(data.total / 12)}
                  </span>
                  <Button 
                    variant="outline" 
                    onClick={() => setPage(p => p + 1)}
                    disabled={page >= Math.ceil(data.total / 12)}
                    className="rounded-none border-border"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-32 text-center">
              <h3 className="font-serif text-2xl mb-2 text-muted-foreground">No products found</h3>
              <p className="text-sm text-muted-foreground max-w-md mb-6">
                We couldn't find any products matching your current filters. Try adjusting your search criteria.
              </p>
              <Button variant="outline" onClick={clearFilters} className="rounded-none">
                Clear Filters
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
