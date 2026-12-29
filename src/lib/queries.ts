import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './auth';
import { db } from './supabase';
import type { Category, Exhibitor, HotelsContent, Meeting, Plan, Post, Product, Profile, Quote } from './types';

function ok<T>(r: { data: T | null; error: unknown }): T {
  if (r.error) throw r.error;
  return r.data as T;
}

type ExhibitorRow = {
  id: number; name: string; stand: string | null; plan: Plan; profile: Profile | null; links: { category: Category | null }[];
};
export const useExhibitors = () =>
  useQuery({
    queryKey: ['exhibitors'],
    queryFn: async (): Promise<Exhibitor[]> => {
      const rows = ok(
        await db
          .from('exhibitors')
          .select('id,name,stand,plan:exhibitor_plans(*),profile:exhibitor_profiles(*),links:exhibitor_category_links(category:exhibitor_categories(id,slug,name,color))')
          .eq('active', true)
          .order('name'),
      ) as unknown as ExhibitorRow[];
      return rows
        .map(({ links, ...e }) => ({ ...e, categories: links.flatMap((l) => (l.category ? [l.category] : [])) }))
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));
    },
  });

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => ok(await db.from('exhibitor_categories').select('id,slug,name,color').eq('active', true).order('sort_order')) as Category[],
  });
}
export function useProductCategories() {
  return useQuery({
    queryKey: ['product-categories'],
    queryFn: async () => ok(await db.from('product_categories').select('id,name').order('sort_order')) as { id: number; name: string }[],
  });
}

/** Fotos ficam em bucket privado: gera links temporários (1 h) para todas de uma vez. */
async function withUrls(rows: unknown[] | null): Promise<Product[]> {
  const list = (rows ?? []) as (Product & { ex: { name: string } | null; cat: { name: string } | null })[];
  const paths = [...new Set(list.flatMap((p) => p.images))];
  const map = new Map<string, string>();
  if (paths.length) {
    const { data } = await db.storage.from('product-images').createSignedUrls(paths, 3600);
    for (const d of data ?? []) if (d.path && d.signedUrl) map.set(d.path, d.signedUrl);
  }
  return list.map(({ ex, cat, ...p }) => ({ ...p, exhibitor: ex?.name ?? '', category: cat?.name ?? '', urls: p.images.flatMap((i) => map.get(i) ?? []) }));
}
const PRODUCT = '*,ex:exhibitors(name),cat:product_categories(name)';

/** Catálogo visível ao comprador aprovado (o banco já filtra pelo acesso). */
export function useProducts() {
  const { approved, user } = useAuth();
  return useQuery({
    queryKey: ['products', user?.id],
    enabled: approved,
    staleTime: 30 * 60_000,
    queryFn: async () => withUrls(ok(await db.from('products').select(PRODUCT).eq('active', true).order('created_at', { ascending: false }))),
  });
}
export function useMyProducts(exhibitorId: number) {
  return useQuery({
    queryKey: ['my-products', exhibitorId],
    queryFn: async () => withUrls(ok(await db.from('products').select(PRODUCT).eq('exhibitor_id', exhibitorId).order('created_at', { ascending: false }))),
  });
}

export const usePosts = () =>
  useQuery({
    queryKey: ['posts'],
    queryFn: async () => ok(await db.from('posts').select('id,title,excerpt,date,image').eq('status', 'publish').order('date', { ascending: false }).limit(12)) as Post[],
  });
export const usePost = (id: number) =>
  useQuery({
    queryKey: ['post', id],
    queryFn: async () => ok(await db.from('posts').select('id,title,excerpt,date,image,content').eq('id', id).eq('status', 'publish').maybeSingle()) as Post | null,
  });
export const useHotels = () =>
  useQuery({
    queryKey: ['hotels'],
    queryFn: async () => (ok(await db.from('site_content').select('data').eq('key', 'hotels').maybeSingle()) as { data: HotelsContent } | null)?.data ?? null,
  });

/* ---------------------------------------------------------------- favoritos e listas */
type FavKind = 'exhibitor' | 'product';
const FAV = { exhibitor: ['favorite_exhibitors', 'exhibitor_id'], product: ['favorite_products', 'product_id'] } as const;

export function useFavorites(kind: FavKind) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [table, col] = FAV[kind];
  const key = ['fav', kind, user?.id];
  const q = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async () => (ok(await db.from(table).select(col)) as unknown as Record<string, number>[]).map((r) => r[col]),
  });
  const ids = q.data ?? [];
  const m = useMutation({
    mutationFn: async ({ id, on }: { id: number; on: boolean }) => {
      const r = on ? await db.from(table).insert({ [col]: id } as never) : await db.from(table).delete().eq(col, id);
      if (r.error && r.error.code !== '23505') throw r.error;
    },
    onMutate: ({ id, on }) => {
      const prev = qc.getQueryData<number[]>(key);
      qc.setQueryData<number[]>(key, (v = []) => (on ? [...v, id] : v.filter((x) => x !== id)));
      return { prev };
    },
    onError: (_e, _v, c) => qc.setQueryData(key, c?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: key }),
  });
  return { ids, loading: q.isLoading, has: (id: number) => ids.includes(id), toggle: (id: number) => m.mutate({ id, on: !ids.includes(id) }) };
}

export type BuyerList = { id: number; name: string; items: { product_id: number }[] };
export function useLists() {
  const { user, approved } = useAuth();
  return useQuery({
    queryKey: ['lists', user?.id],
    enabled: approved,
    queryFn: async () => ok(await db.from('buyer_lists').select('id,name,items:buyer_list_products(product_id)').order('created_at')) as BuyerList[],
  });
}

/* ---------------------------------------------------------------- orçamentos e reuniões */
type Side = { buyer: string } | { exhibitor: number };
const sideCol = (s: Side) => ('buyer' in s ? { buyer_id: s.buyer } : { exhibitor_id: s.exhibitor });

export function useQuotes(side: Side | null) {
  return useQuery({
    queryKey: ['quotes', side],
    enabled: !!side,
    queryFn: async () => ok(await db.from('quote_requests').select('*,exhibitors(name),quote_items(*)').match(sideCol(side!)).order('created_at', { ascending: false })) as unknown as Quote[],
  });
}
export function useMeetings(side: Side | null) {
  return useQuery({
    queryKey: ['meetings', side],
    enabled: !!side,
    queryFn: async () => ok(await db.from('meetings').select('*,exhibitors(name,stand)').match(sideCol(side!)).order('starts_at')) as unknown as Meeting[],
  });
}
/** Atualiza e confere se alguma linha mudou (o RLS devolve 0 linhas em vez de erro). */
export async function updateRow(table: 'quote_requests' | 'meetings' | 'buyers', col: string, id: number | string, patch: Record<string, unknown>) {
  const rows = ok(await db.from(table).update(patch).eq(col, id).select(col));
  if (!(rows as unknown[]).length) throw { code: '42501' };
}
