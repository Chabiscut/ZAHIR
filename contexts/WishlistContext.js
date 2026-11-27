"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";

const WishlistContext = createContext(null);
const STORAGE_KEY = "zahir_wishlist";
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function normalizeProduct(product) {
  if (!product || typeof product !== "object") return null;
  const id = String(product._id || "");
  const name = typeof product.name === "string" ? product.name.trim().slice(0, 200) : "";
  if (!OBJECT_ID_PATTERN.test(id) || !name) return null;

  const numeric = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
  const images = Array.isArray(product.images)
    ? product.images.slice(0, 8).filter((image) => image && typeof image.url === "string" && image.url.length <= 2048)
      .map((image) => ({ url: image.url, alt: typeof image.alt === "string" ? image.alt.slice(0, 200) : "" }))
    : [];
  const variants = Array.isArray(product.variants)
    ? product.variants.slice(0, 30).filter((variant) => variant && typeof variant.size === "string")
      .map((variant) => ({ size: variant.size.slice(0, 80), stock: numeric(variant.stock), price: numeric(variant.price) }))
    : [];

  return {
    _id: id,
    name,
    slug: typeof product.slug === "string" ? product.slug.slice(0, 200) : "",
    brand: typeof product.brand === "string" ? product.brand.slice(0, 120) : "",
    fragranceFamily: typeof product.fragranceFamily === "string" ? product.fragranceFamily.slice(0, 120) : "",
    category: typeof product.category === "string" ? product.category.slice(0, 120) : "",
    price: numeric(product.price),
    stock: numeric(product.stock),
    images,
    variants,
  };
}

function normalizeProducts(products) {
  if (!Array.isArray(products)) return [];
  const seen = new Set();
  return products.reduce((items, product) => {
    const normalized = normalizeProduct(product);
    if (normalized && !seen.has(normalized._id)) {
      seen.add(normalized._id);
      items.push(normalized);
    }
    return items;
  }, []);
}

function readGuestWishlist() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? normalizeProducts(JSON.parse(saved)) : [];
  } catch (error) {
    console.error("Could not load the saved wishlist:", error);
    return [];
  }
}

function writeGuestWishlist(items) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error("Could not save the wishlist:", error);
  }
}

export function WishlistProvider({ children }) {
  const { data: session, status } = useSession();
  const userId = status === "authenticated" && typeof session?.user?.id === "string"
    ? session.user.id
    : null;
  const identity = status === "authenticated" ? (userId || "__invalid_session__") : null;
  const [wishlist, setWishlist] = useState({ items: [], loaded: false, identity: null, error: "" });
  const wishlistRef = useRef(wishlist);
  const identityRef = useRef(identity);
  const mutationQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    identityRef.current = identity;
  }, [identity]);

  const setForIdentity = useCallback((nextWishlist, expectedIdentity) => {
    if (identityRef.current !== expectedIdentity) return;
    wishlistRef.current = nextWishlist;
    setWishlist(nextWishlist);
  }, []);

  const fetchAccountWishlist = useCallback(async (expectedUserId) => {
    const response = await fetch("/api/wishlist", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok || data.userId !== expectedUserId || !Array.isArray(data.items)) {
      throw new Error(data.error || "Could not confirm your saved fragrances.");
    }
    return normalizeProducts(data.items);
  }, []);

  useEffect(() => {
    if (status === "loading") return undefined;
    let active = true;
    const currentIdentity = identity;

    if (!userId) {
      if (currentIdentity === "__invalid_session__") {
        const failed = {
          items: [],
          loaded: true,
          identity: currentIdentity,
          error: "Your sign-in could not be verified. Please sign out and sign in again.",
        };
        setForIdentity(failed, currentIdentity);
        return () => { active = false; };
      }

      const guestItems = readGuestWishlist();
      setForIdentity({ items: guestItems, loaded: true, identity: null, error: "" }, null);
      return () => { active = false; };
    }

    const guestItems = readGuestWishlist();
    fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        expectedUserId: userId,
        productIds: guestItems.map((item) => item._id),
      }),
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || data.userId !== userId || !Array.isArray(data.items)) {
          throw new Error(data.error || "Could not sync your saved fragrances.");
        }
        return normalizeProducts(data.items);
      })
      .then((items) => {
        if (!active || identityRef.current !== currentIdentity) return;
        const storedItems = readGuestWishlist();
        const capturedIds = guestItems.map((item) => item._id).sort().join(",");
        const currentIds = storedItems.map((item) => item._id).sort().join(",");
        if (capturedIds === currentIds) {
          try {
            window.localStorage.removeItem(STORAGE_KEY);
          } catch (error) {
            console.error("Could not clear merged guest wishlist:", error);
          }
        }
        setForIdentity({ items, loaded: true, identity: currentIdentity, error: "" }, currentIdentity);
      })
      .catch((error) => {
        if (!active || identityRef.current !== currentIdentity) return;
        setForIdentity({
          items: [],
          loaded: true,
          identity: currentIdentity,
          error: error.message || "Could not sync your saved fragrances.",
        }, currentIdentity);
      });

    return () => { active = false; };
  }, [status, identity, userId, fetchAccountWishlist, setForIdentity]);

  useEffect(() => {
    if (status === "loading" || identity !== null) return undefined;
    const handleStorage = (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      const next = {
        items: readGuestWishlist(),
        loaded: true,
        identity: null,
        error: "",
      };
      wishlistRef.current = next;
      setWishlist(next);
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [identity, status]);

  const isSaved = useCallback((productId) => (
    wishlist.items.some((item) => item._id === String(productId))
  ), [wishlist.items]);

  const toggle = useCallback((product) => {
    if (!wishlist.loaded || (status === "authenticated" && !userId)) return;
    const normalizedProduct = normalizeProduct(product);
    if (!normalizedProduct) return;

    const currentItems = wishlistRef.current.items;
    const saved = currentItems.some((item) => item._id === normalizedProduct._id);
    const nextItems = saved
      ? currentItems.filter((item) => item._id !== normalizedProduct._id)
      : [...currentItems, normalizedProduct];

    if (userId) {
      setForIdentity({ ...wishlistRef.current, items: nextItems, error: "" }, identity);
      mutationQueueRef.current = mutationQueueRef.current.catch(() => {}).then(async () => {
        if (identityRef.current !== identity) return;
        const response = await fetch("/api/wishlist", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            expectedUserId: userId,
            action: saved ? "remove" : "add",
            productId: normalizedProduct._id,
          }),
        });
        const data = await response.json();
        if (!response.ok || data.userId !== userId || !Array.isArray(data.items)) {
          throw new Error(data.error || "Could not update your wishlist.");
        }
        setForIdentity({
          items: normalizeProducts(data.items),
          loaded: true,
          identity,
          error: "",
        }, identity);
      }).catch(async (error) => {
        if (identityRef.current !== identity) return;
        try {
          const items = await fetchAccountWishlist(userId);
          setForIdentity({ items, loaded: true, identity, error: error.message }, identity);
        } catch {
          setForIdentity({ ...wishlistRef.current, error: error.message || "Could not update your wishlist." }, identity);
        }
      });
      return;
    }

    setForIdentity({ ...wishlistRef.current, items: nextItems, error: "" }, null);
    writeGuestWishlist(nextItems);
  }, [wishlist.loaded, status, userId, identity, setForIdentity, fetchAccountWishlist]);

  const remove = useCallback((productId) => {
    const item = wishlist.items.find((product) => product._id === String(productId));
    if (item) toggle(item);
  }, [wishlist.items, toggle]);

  const visibleWishlist = useMemo(() => (
    status === "loading" || wishlist.identity !== identity
      ? { items: [], loaded: false, error: "" }
      : wishlist
  ), [status, wishlist, identity]);
  const value = useMemo(() => ({
    items: visibleWishlist.items,
    isSaved,
    toggle,
    remove,
    count: visibleWishlist.items.length,
    loaded: visibleWishlist.loaded,
    error: visibleWishlist.error,
    accountSynced: Boolean(userId) && visibleWishlist.identity === identity,
  }), [visibleWishlist, isSaved, toggle, remove, userId, identity]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used within WishlistProvider");
  return context;
}
