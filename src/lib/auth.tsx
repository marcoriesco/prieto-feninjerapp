import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { db } from './supabase';
import type { Buyer } from './types';

type Auth = {
  ready: boolean;
  user: User | null;
  buyer: Buyer | null;
  /** expositor ao qual a conta pertence */
  member: { exhibitor_id: number } | null;
  approved: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};
const Ctx = createContext<Auth | null>(null);

type Access = Pick<Auth, 'buyer' | 'member'>;

async function loadAccess(user: User): Promise<Access> {
  const [b, m] = await Promise.all([
    db.from('buyers').select('user_id,name,company,cnpj,email,phone,city,status').eq('user_id', user.id).maybeSingle(),
    db.from('exhibitor_members').select('exhibitor_id').eq('user_id', user.id).maybeSingle(),
  ]);
  if (b.error) throw b.error;
  if (m.error) throw m.error;
  let buyer = b.data as Buyer | null;
  // com confirmação de e-mail, o cadastro só pode ser gravado no primeiro login
  const d = user.user_metadata as Partial<Buyer>;
  if (!buyer && !m.data && d.company && d.cnpj && d.name) {
    const { data } = await db
      .from('buyers')
      .insert({ name: d.name, company: d.company, cnpj: d.cnpj, phone: d.phone ?? '', city: d.city ?? '', email: user.email })
      .select('user_id,name,company,cnpj,email,phone,city,status')
      .maybeSingle();
    buyer = data as Buyer | null;
  }
  return { buyer, member: m.data };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [access, setAccess] = useState<Access>({ buyer: null, member: null });
  const [loadedFor, setLoadedFor] = useState<string | null>(null); // '' = visitante
  const uid = user?.id ?? '';

  useEffect(() => {
    db.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      if (!data.session) setLoadedFor('');
    });
    // sem chamadas ao Supabase aqui dentro (recomendação oficial: evita travar o cliente)
    const { data } = db.auth.onAuthStateChange((_e, s) => setUser((u) => (u?.id === s?.user.id ? u : (s?.user ?? null))));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let live = true;
    if (!user) {
      setAccess({ buyer: null, member: null });
      setLoadedFor((v) => (v === null ? v : ''));
      return;
    }
    loadAccess(user)
      .catch(() => ({ buyer: null, member: null }))
      .then((a) => {
        if (!live) return;
        setAccess(a);
        setLoadedFor(user.id);
      });
    return () => {
      live = false;
    };
  }, [user]);

  const refresh = useCallback(async () => {
    if (!user) return;
    setAccess(await loadAccess(user));
    qc.invalidateQueries();
  }, [user, qc]);

  const signOut = useCallback(async () => {
    await db.auth.signOut({ scope: 'local' });
    qc.clear();
  }, [qc]);

  const value = useMemo<Auth>(
    () => ({ ready: loadedFor === uid, user, ...access, approved: access.buyer?.status === 'aprovado', refresh, signOut }),
    [loadedFor, uid, user, access, refresh, signOut],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth fora do provider');
  return c;
}
