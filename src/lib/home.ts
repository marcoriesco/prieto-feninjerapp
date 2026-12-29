import { useQuery } from '@tanstack/react-query';
import { FAIR, NOTICES } from '../data/fair';
import { db } from './supabase';

/**
 * Conteúdo da home editado no painel do site (/admin/app-home), guardado em site_content (chave app_home).
 * Sem nada salvo, valem os padrões abaixo.
 */
export const MODULES = ['resumo', 'comunicados', 'credencial', 'programacao', 'lancamentos', 'expositores', 'destaques', 'banners', 'traslado', 'hospedagem', 'ouro', 'noticias', 'sobre', 'contatos'] as const;
export type ModuleId = (typeof MODULES)[number];
export type Img = { src: string; alt?: string } | null;
export type Notice = { id: string; title: string; text: string; at: string; href: string };
export type Banner = { advertiser: string; image: Img; href: string; from: string; until: string };
export type HomeConfig = {
  hero: { image: Img; text: string; button: string; href: string };
  about: string;
  liveFirst: boolean;
  modules: { id: ModuleId; on: boolean }[];
  notices: Notice[];
  banners: Banner[];
  gold: { value: string; unit: string; source: string; at: string };
  contacts: { phone: string; whatsapp: string; visitor: string; exhibitor: string; instagram: string };
};

const DEFAULTS: HomeConfig = {
  hero: { image: null, text: '', button: '', href: '' },
  about:
    'A Feira Nacional da Indústria de Joias, Relógios e Afins é o maior e mais importante evento do setor joalheiro na América do Sul. Ao longo de 83 edições, tornou-se referência em joia com design e garantia de qualidade.',
  liveFirst: true,
  modules: MODULES.map((id) => ({ id, on: true })),
  notices: [],
  banners: [],
  gold: { value: '', unit: '', source: '', at: '' },
  contacts: { phone: '(11) 3016-5850', whatsapp: '5511994871526', visitor: 'cadastro@feninjer.com.br', exhibitor: 'ceu@ibgm.com.br', instagram: 'https://www.instagram.com/feninjer' },
};

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
/** Só caminhos do próprio app ou https; qualquer outra coisa vira texto sem link. */
export const safeHref = (h?: string) => (h && (/^\/(?!\/)/.test(h) || /^https:\/\//i.test(h)) ? h : '');

function normalize(raw: Partial<HomeConfig> | null): HomeConfig {
  if (!raw) return DEFAULTS;
  const saved = (raw.modules ?? []).filter((m) => MODULES.includes(m.id));
  // módulo criado depois da última gravação entra no fim, visível
  const rest = DEFAULTS.modules.filter((m) => !saved.some((s) => s.id === m.id));
  return {
    hero: { ...DEFAULTS.hero, ...raw.hero },
    about: raw.about ?? DEFAULTS.about,
    liveFirst: raw.liveFirst ?? true,
    modules: [...saved, ...rest],
    notices: [...(raw.notices ?? [])].sort((a, b) => b.at.localeCompare(a.at)),
    banners: raw.banners ?? [],
    gold: { ...DEFAULTS.gold, ...raw.gold },
    contacts: { ...DEFAULTS.contacts, ...raw.contacts },
  };
}

export const useHomeConfig = () =>
  useQuery({
    queryKey: ['home'],
    queryFn: async () => {
      const { data, error } = await db.from('site_content').select('data').eq('key', 'app_home').maybeSingle();
      if (error) throw error;
      return normalize((data?.data as Partial<HomeConfig> | undefined) ?? null);
    },
  });
/** Nunca trava a home: se a leitura falhar, usa os padrões. */
export function useHome() {
  const q = useHomeConfig();
  return { home: q.data ?? DEFAULTS, ready: !q.isPending };
}

export function visibleModules(h: HomeConfig): ModuleId[] {
  const ids = h.modules.filter((m) => m.on).map((m) => m.id);
  const now = Date.now();
  const live = now >= FAIR.start.getTime() && now <= FAIR.end.getTime();
  return live && h.liveFirst && ids.includes('programacao') ? ['programacao', ...ids.filter((i) => i !== 'programacao')] : ids;
}
export const activeBanners = (h: HomeConfig) => {
  const d = today();
  return h.banners.filter((b) => b.image && (!b.from || b.from <= d) && (!b.until || b.until >= d));
};

/* Comunicados lidos ficam no aparelho. */
const SEEN = 'feninjer-avisos-vistos';
export const seenAt = () => {
  try {
    return localStorage.getItem(SEEN) ?? '';
  } catch {
    return '';
  }
};
export const markSeen = (at: string) => {
  try {
    localStorage.setItem(SEEN, at);
  } catch {
    /* sem armazenamento: o aviso continua marcado como novo */
  }
};
export const SAMPLE_NOTICES: Notice[] = NOTICES.map((n) => ({ ...n, at: '', href: '' }));
