import { createContext, useContext } from "react";

export interface ProductNavContextValue {
  effectiveSlug: string | null;
  isOverlayOpen: boolean;
  openProduct: (slug: string) => void;
  closeProduct: () => void;
}

const ProductNavContext = createContext<ProductNavContextValue>({
  effectiveSlug: null,
  isOverlayOpen: false,
  openProduct: () => {},
  closeProduct: () => {},
});

export const ProductNavProvider = ProductNavContext.Provider;

export function useProductNav(): ProductNavContextValue {
  return useContext(ProductNavContext);
}

export function safeDecodeURIComponent(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}
