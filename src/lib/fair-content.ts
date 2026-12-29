import { useQuery } from '@tanstack/react-query';
import { EVENTS, PLACES, PlaceId, SERVICES, SHUTTLES } from '../data/fair';
import type { Img } from './home';
import { db } from './supabase';

/**
 * Programação e traslado/serviços editados no painel do site (/admin/app-programacao e /admin/app-servicos).
 * Enquanto nada foi salvo lá, o app mostra os exemplos de data/fair.ts com o selo "Exemplo".
 */
export type FairEvent = {
  id: string; date: string; start: string; end: string; title: string; text: string; place: string;
  placeName?: string; speaker?: string; bio?: string; photo?: Img; sponsor?: string;
};
export type Shuttle = { from: string; to: string; days: string; out: string; back: string; info?: string };
export type Service = { name: string; text: string };

async function content<T>(key: string): Promise<T | null> {
  const { data, error } = await db.from('site_content').select('data').eq('key', key).maybeSingle();
  if (error) throw error;
  return (data?.data as T | undefined) ?? null;
}

export const useProgramme = () =>
  useQuery({
    queryKey: ['programme'],
    queryFn: async (): Promise<{ events: FairEvent[]; sample: boolean }> => {
      const c = await content<{ events: FairEvent[] }>('app_programme');
      return c ? { events: c.events, sample: false } : { events: EVENTS, sample: true };
    },
  });
export const useFairServices = () =>
  useQuery({
    queryKey: ['services'],
    queryFn: async (): Promise<{ shuttles: Shuttle[]; services: Service[]; sample: boolean }> => {
      const c = await content<{ shuttles: Shuttle[]; services: Service[] }>('app_services');
      return c ? { ...c, sample: false } : { shuttles: SHUTTLES, services: SERVICES, sample: true };
    },
  });

/** Local desenhado no mapa, se a atividade estiver em um deles. */
export const mapPlace = (e: FairEvent) => PLACES[e.place as PlaceId];
export const placeName = (e: FairEvent) => mapPlace(e)?.name ?? e.placeName ?? '';
/** Sem término informado, a atividade conta como em andamento por uma hora. */
export const endsAt = (e: FairEvent) => (e.end ? new Date(`${e.date}T${e.end}:00-03:00`).getTime() : new Date(`${e.date}T${e.start}:00-03:00`).getTime() + 3_600_000);
