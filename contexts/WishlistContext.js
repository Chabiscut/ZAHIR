"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";

const WishlistContext = createContext(null);
const STORAGE_KEY = "zahir_wishlist";
const SERVER_SNAPSHOT = { items: [], loaded: false };
let snapshot = SERVER_SNAPSHOT;
let initialized = false;
const listeners = new Set();

function readStorage() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (Array.isArray(parsed)) return parsed;
    console.error("Could not load the saved wishlist: expected a list of products.");
  } catch (error) {
    console.error("Could not load the saved wishlist:", error);
  }
  return [];
}

function initialize() {
  if (!initialized && typeof window !== "undefined") {
    snapshot = { items: readStorage(), loaded: true };
    initialized = true;
  }
  return snapshot;
}

function getSnapshot() {
  return initialize();
}

function getServerSnapshot() {
  return SERVER_SNAPSHOT;
}

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const handleStorage = (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      snapshot = { items: readStorage(), loaded: true };
      initialized = true;
      notify();
    };
    window.addEventListener("storage", handleStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", handleStorage);
    };
  }
  return () => listeners.delete(listener);
}

function updateItems(updater) {
  const previous = initialize();
  const items = updater(previous.items);
  snapshot = { items, loaded: true };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (error) {
    console.error("Could not save the wishlist:", error);
  }
  notify();
}

export function WishlistProvider({ children }) {
  const wishlist = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isSaved = useCallback((productId) => wishlist.items.some((item) => item._id === String(productId)), [wishlist.items]);
  const toggle = useCallback((product) => {
    const snapshotProduct = {
      ...product,
      _id: String(product._id),
      images: (product.images || []).map((image) => ({ url: image.url, alt: image.alt || "" })),
    };
    updateItems((items) => items.some((item) => item._id === snapshotProduct._id)
      ? items.filter((item) => item._id !== snapshotProduct._id)
      : [...items, snapshotProduct]);
  }, []);
  const remove = useCallback((productId) => {
    updateItems((items) => items.filter((item) => item._id !== String(productId)));
  }, []);
  const value = useMemo(() => ({
    items: wishlist.items,
    isSaved,
    toggle,
    remove,
    count: wishlist.items.length,
    loaded: wishlist.loaded,
  }), [wishlist, isSaved, toggle, remove]);

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("useWishlist must be used within WishlistProvider");
  return context;
}
