import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import ChatBox from "@/components/ChatBox";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "lab 4 5",
  description: "Bài 4 5 Next.js Shopping Cart",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className={inter.className}>
        <CartProvider>
          {children}
          <ChatBox />
        </CartProvider>
      </body>
    </html>
  );
}