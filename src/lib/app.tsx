import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './auth';
import type { Product } from './types';

/** Itens separados para orçamento (ficam no aparelho até o envio) e avisos rápidos. */
export type CartItem = { product_id: number; exhibitor_id: number; exhibitor: string; name: string; ref: string; qty: number; note: string };
type Toast = { id: number; text: string; to?: string; toLabel?: string };
type App = {
  cart: CartItem[];
  addToCart: (p: Product, qty?: number) => void;
  setItem: (productId: number, patch: Partial<Pick<CartItem, 'qty' | 'note'>>) => void;
  removeItem: (productId: number) => void;
  clearExhibitor: (exhibitorId: number) => void;
  toast: Toast | null;
  notify: (text: string, to?: string, toLabel?: string) => void;
};
const Ctx = createContext<App | null>(null);
const read = (k: string): CartItem[] => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? '[]');
  } catch {
    return [];
  }
};

export function AppProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const key = user ? `feninjer-orcamento-${user.id}` : null;
  const [state, setState] = useState<{ key: string | null; cart: CartItem[] }>({ key: null, cart: [] });
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => setState({ key, cart: key ? read(key) : [] }), [key]);
  useEffect(() => {
    if (!state.key) return;
    try {
      localStorage.setItem(state.key, JSON.stringify(state.cart));
    } catch {
      /* armazenamento cheio ou bloqueado: segue em memória */
    }
  }, [state]);

  const update = useCallback((fn: (c: CartItem[]) => CartItem[]) => setState((s) => ({ ...s, cart: fn(s.cart) })), []);
  const notify = useCallback((text: string, to?: string, toLabel?: string) => setToast({ id: Date.now(), text, to, toLabel }), []);

  const value = useMemo<App>(
    () => ({
      cart: state.cart,
      toast,
      notify,
      addToCart: (p, qty = 1) =>
        update((c) =>
          c.some((i) => i.product_id === p.id)
            ? c.map((i) => (i.product_id === p.id ? { ...i, qty: i.qty + qty } : i))
            : [...c, { product_id: p.id, exhibitor_id: p.exhibitor_id, exhibitor: p.exhibitor, name: p.name, ref: p.ref, qty, note: '' }],
        ),
      setItem: (id, patch) => update((c) => c.map((i) => (i.product_id === id ? { ...i, ...patch } : i))),
      removeItem: (id) => update((c) => c.filter((i) => i.product_id !== id)),
      clearExhibitor: (id) => update((c) => c.filter((i) => i.exhibitor_id !== id)),
    }),
    [state.cart, toast, notify, update],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp fora do provider');
  return c;
}
