import { Playfair_Display, Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AuthSessionProvider from "@/components/AuthSessionProvider";
import { CartProvider } from "@/contexts/CartContext";
import { WishlistProvider } from "@/contexts/WishlistContext";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata = {
  title: "ZAHIR — Premium Fragrances",
  description: "Discover ZAHIR, a premium perfume brand offering authentic fragrances delivered across Bangladesh.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="zahir" data-scroll-behavior="smooth" className={`${playfair.variable} ${inter.variable}`}>
      <body>
        <AuthSessionProvider>
          <CartProvider>
            <WishlistProvider>
              <Navbar />
              <main style={{ flex: 1 }}>{children}</main>
              <Footer />
            </WishlistProvider>
          </CartProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
