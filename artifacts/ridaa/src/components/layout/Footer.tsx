import { Link } from "wouter";
import { FaInstagram, FaTwitter, FaTiktok, FaSnapchatGhost } from "react-icons/fa";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card mt-auto">
      <div className="container mx-auto px-4 py-16 md:py-24">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-4 lg:gap-16">
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="inline-block mb-6">
              <span className="font-serif text-3xl font-medium tracking-wide">
                Ridaa <span className="font-arabic font-normal text-primary mx-1">|</span> رداء
              </span>
            </Link>
            <p className="max-w-md text-muted-foreground font-sans leading-relaxed">
              We weave heritage into modern elegance. Ridaa represents the sanctuary of modesty, designed for the woman who wears her identity with grace. Midnight-dark, gold-touched, unhurried.
            </p>
            <div className="mt-8 flex gap-4">
              <a href="#" className="flex h-10 w-10 items-center justify-center rounded-full bg-background border border-border text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all">
                <FaInstagram size={18} />
              </a>
              <a href="#" className="flex h-10 w-10 items-center justify-center rounded-full bg-background border border-border text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all">
                <FaTwitter size={18} />
              </a>
              <a href="#" className="flex h-10 w-10 items-center justify-center rounded-full bg-background border border-border text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all">
                <FaTiktok size={18} />
              </a>
              <a href="#" className="flex h-10 w-10 items-center justify-center rounded-full bg-background border border-border text-foreground hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all">
                <FaSnapchatGhost size={18} />
              </a>
            </div>
          </div>
          
          <div>
            <h3 className="mb-6 font-serif text-lg font-medium tracking-wide">المساعدة / Help</h3>
            <ul className="flex flex-col gap-4 font-sans text-sm text-muted-foreground">
              <li><Link href="/shipping" className="hover:text-primary transition-colors">الشحن والتوصيل / Shipping & Delivery</Link></li>
              <li><Link href="/returns" className="hover:text-primary transition-colors">الاسترجاع / Returns</Link></li>
              <li><Link href="/faq" className="hover:text-primary transition-colors">الأسئلة الشائعة / FAQ</Link></li>
              <li><Link href="/contact" className="hover:text-primary transition-colors">تواصل معنا / Contact Us</Link></li>
            </ul>
          </div>
          
          <div>
            <h3 className="mb-6 font-serif text-lg font-medium tracking-wide">رداء / Ridaa</h3>
            <ul className="flex flex-col gap-4 font-sans text-sm text-muted-foreground">
              <li><Link href="/about" className="hover:text-primary transition-colors">قصتنا / Our Story</Link></li>
              <li><Link href="/boutiques" className="hover:text-primary transition-colors">فروعنا / Boutiques</Link></li>
              <li><Link href="/careers" className="hover:text-primary transition-colors">الوظائف / Careers</Link></li>
              <li><Link href="/terms" className="hover:text-primary transition-colors">الشروط والأحكام / Terms & Conditions</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="mt-16 flex flex-col md:flex-row items-center justify-between border-t border-border pt-8 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} Ridaa | رداء. All rights reserved.</p>
          <div className="mt-4 flex gap-4 md:mt-0">
            <span>Riyadh, KSA</span>
            <span className="text-border">|</span>
            <span>London, UK</span>
            <span className="text-border">|</span>
            <span>Dubai, UAE</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
