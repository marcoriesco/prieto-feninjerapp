import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
if (!url || !key) throw new Error('Defina VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY (veja .env.example)');

export const db = createClient(url, key, { auth: { flowType: 'pkce', storageKey: 'feninjer-app' } });

/** Mensagens do banco que já vêm prontas para o usuário (raise exception com P0001). */
export function errorText(e: unknown, fallback = 'Não foi possível concluir. Tente de novo.') {
  const x = e as { code?: string; message?: string } | null;
  if (x?.code === 'P0001' && x.message) return x.message;
  if (x?.code === '42501') return 'Você não tem permissão para esta ação.';
  if (x?.message && /fetch|network/i.test(x.message)) return 'Sem conexão. Verifique a internet e tente de novo.';
  return fallback;
}
