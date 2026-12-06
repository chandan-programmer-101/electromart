import { createContext, useContext, useEffect, useState } from "react";

const ShopContext = createContext(null);

const readArray = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
};

const readObject = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || null;
  } catch {
    return null;
  }
};

export function ShopProvider({ children }) {
  const [cart, setCart] = useState(() => readArray("cart"));
  const [wishlist, setWishlist] = useState(() => readArray("wishlist"));
  const [buyNowItem, setBuyNowItem] = useState(() => readObject("buyNow"));

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    if (buyNowItem) {
      localStorage.setItem("buyNow", JSON.stringify(buyNowItem));
    } else {
      localStorage.removeItem("buyNow");
    }
  }, [buyNowItem]);

  // ----- CART -----
  const sameItem = (a, b) => (a.id && b.id ? a.id === b.id : a.name === b.name);
  const matchKey = (item, key) => item.id === key || item.name === key;

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => sameItem(item, product));
      if (existing) {
        return prev.map((item) =>
          sameItem(item, product) ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const removeFromCart = (key) =>
    setCart((prev) => prev.filter((item) => !matchKey(item, key)));

  const changeQty = (key, delta) =>
    setCart((prev) =>
      prev.map((item) =>
        matchKey(item, key) ? { ...item, qty: Math.max(1, item.qty + delta) } : item
      )
    );

  const clearCart = () => setCart([]);

  // ----- BUY NOW (sirf ek product, cart se alag) -----
  const buyNow = (product) => setBuyNowItem({ ...product, qty: 1 });

  const clearBuyNow = () => setBuyNowItem(null);

  // ----- WISHLIST -----
  const toggleWishlist = (product) => {
    setWishlist((prev) =>
      prev.some((item) => sameItem(item, product))
        ? prev.filter((item) => !sameItem(item, product))
        : [...prev, product]
    );
  };

  const isInWishlist = (key) => wishlist.some((item) => matchKey(item, key));

  // ----- COUNTS -----
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const wishlistCount = wishlist.length;

  return (
    <ShopContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        changeQty,
        clearCart,
        buyNowItem,
        buyNow,
        clearBuyNow,
        wishlist,
        toggleWishlist,
        isInWishlist,
        cartCount,
        wishlistCount,
      }}
    >
      {children}
    </ShopContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useShop = () => useContext(ShopContext);