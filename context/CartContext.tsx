"use client";

import { createContext, useContext, useEffect, useState } from "react";

export const parsePrice = (price: string | number | undefined): number => {
  if (!price) return 0;

  if (typeof price === "number") return price;

  if (typeof price === "string") {
    return parseInt(price.replace(/\D/g, ""), 10);
  }

  return 0;
};

/* ===============================
   Kiểu dữ liệu
================================= */
export type CartItem = {
  id: number;
  name: string;
  price: number; // ✅ luôn là number
  image: string;
  quantity: number;
};

type CartContextType = {
  cart: CartItem[];
  addToCart: (product: any, quantity: number) => void;
  removeFromCart: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalPrice: number;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

/* ===============================
   Provider
================================= */
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isMounted, setIsMounted] = useState(false);

  /* ===============================
     Load từ localStorage
  ================================= */
  useEffect(() => {
    setIsMounted(true);

    const savedCart = localStorage.getItem("shopping-cart");

    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);

        // đảm bảo price luôn là number
        const safeCart = parsed.map((item: any) => ({
          ...item,
          price: parsePrice(item.price),
        }));

        setCart(safeCart);
      } catch (error) {
        console.error("Lỗi đọc Local Storage", error);
      }
    }
  }, []);

  /* ===============================
     Save vào localStorage
  ================================= */
  useEffect(() => {
    if (isMounted) {
      localStorage.setItem("shopping-cart", JSON.stringify(cart));
    }
  }, [cart, isMounted]);

  /* ===============================
     Add to cart
  ================================= */
  const addToCart = (product: any, quantity: number) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);

      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }

      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          image: product.image,
          price: parsePrice(product.price), // ✅ ép về number
          quantity,
        },
      ];
    });
  };

  /* ===============================
     Remove
  ================================= */
  const removeFromCart = (id: number) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  /* ===============================
     Update quantity
  ================================= */
  const updateQuantity = (id: number, quantity: number) => {
    if (quantity < 1) return;

    setCart((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity } : item
      )
    );
  };

  /* ===============================
     Clear cart
  ================================= */
  const clearCart = () => setCart([]);

  /* ===============================
     Tính tổng
  ================================= */
  const totalItems = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const totalPrice = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

/* ===============================
   Hook
================================= */
export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};