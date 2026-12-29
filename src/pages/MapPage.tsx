import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { Mark } from '../components/cards';
import { Sample, Sheet, useTitle } from '../components/ui';
import { PLACES, PlaceId } from '../data/fair';
import { useProgramme } from '../lib/fair-content';
import { initials, norm } from '../lib/format';
import { useExhibitors } from '../lib/queries';
import { SearchBox } from './Exhibitors';

/** Planta de exemplo: 20 estandes por hall (D-01…D-20, E-01…E-20). Trocar pela planta oficial. */
const COLS = [22, 72, 122, 172];
const STANDS = (['D', 'E'] as const).flatMap((hall, h) =>
  Array.from({ length: 20 }, (_, i) => ({ id: `${hall}-${String(i + 1).padStart(2, '0')}`, x: COLS[i % 4], y: (h ? 346 : 46) + Math.floor(i / 4) * 40 })),
);
const AREAS: { id: PlaceId; x: number; y: number; w: number; h: number; label: string[] }[] = [
  { id: 'auditorio', x: 226, y: 46, w: 92, h: 94, label: ['Auditório'] },
  { id: 'espaco-design', x: 226, y: 150, w: 92, h: 90, label: ['Espaço', 'Design'] },
  { id: 'lounge', x: 22, y: 268, w: 296, h: 36, label: ['Lounge'] },
  { id: 'arena', x: 226, y: 346, w: 92, h: 94, label: ['Arena de', 'Negócios'] },
  { id: 'praca', x: 226, y: 450, w: 92, h: 90, label: ['Praça de', 'alimentação'] },
  { id: 'entrada', x: 90, y: 568, w: 160, h: 30, label: ['Entrada'] },
];

export function MapPage() {
  useTitle('Mapa');
  const [params, setParams] = useSearchParams();
  const [zoom, setZoom] = useState(1);
  const [q, setQ] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const { data = [] } = useExhibitors();
  const byStand = useMemo(() => new Map(data.filter((e) => e.stand).map((e) => [e.stand!, e])), [data]);
  const events = useProgramme().data?.events ?? [];
  const stand = params.get('estande');
  const local = params.get('local') as PlaceId | null;
  const sel = stand ? byStand.get(stand) : undefined;
  const place = local ? PLACES[local] : undefined;
  const pick = (p: Record<string, string>) => setParams(p, { replace: true });
  const found = q.trim() ? data.filter((e) => norm(e.name).includes(norm(q.trim()))).slice(0, 5) : [];

  useEffect(() => {
    const s = STANDS.find((x) => x.id === stand);
    if (!s || !box.current) return;
    setZoom(2);
    requestAnimationFrame(() => {
      const el = box.current;
      if (!el) return;
      const k = el.scrollWidth / 340;
      el.scrollTo({ left: (s.x + 22) * k - el.clientWidth / 2, top: (s.y + 17) * k - el.clientHeight / 3 });
    });
  }, [stand]);

  const key = (fn: () => void) => (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };
  return (
    <div className="page page-narrow">
      <h1 className="h1 mb-3">Mapa da feira</h1>
      <Sample>Planta e estandes ilustrativos, até recebermos a planta oficial.</Sample>
      <SearchBox value={q} onChange={setQ} placeholder="Buscar expositor no mapa" />
      {!!q.trim() && (
        <div className="card mt-2 px-3">
          {found.map((e) =>
            e.stand ? (
              <button key={e.id} className="row w-full text-left" onClick={() => (pick({ estande: e.stand! }), setQ(''))}>
                <span className="min-w-0 flex-1 font-semibold">{e.name}</span>
                <span className="tag">{e.stand}</span>
              </button>
            ) : (
              <Link key={e.id} to={`/expositores/${e.id}`} className="row">
                <span className="min-w-0 flex-1 font-semibold">{e.name}</span>
                <span className="text-[13px] text-muted">Estande a definir</span>
              </Link>
            ),
          )}
          {!found.length && <p className="py-4 text-sm">Nenhum expositor com esse nome.</p>}
        </div>
      )}
      <div className="relative mt-4 overflow-hidden rounded-xl border border-line">
        <div ref={box} className="max-h-[64dvh] overflow-auto overscroll-contain bg-surface">
          <svg viewBox="0 0 340 610" style={{ width: `${zoom * 100}%`, maxWidth: 'none' }} className="block" role="group" aria-label="Planta da feira">
            {[{ y: 16, t: 'HALL D' }, { y: 316, t: 'HALL E' }].map((h) => (
              <g key={h.t}>
                <rect x="12" y={h.y} width="316" height="240" rx="8" fill="#fff" stroke="#e0d9cd" />
                <text x="22" y={h.y + 20} fontSize="11" fontWeight="800" fill="#45403a">{h.t}</text>
              </g>
            ))}
            {AREAS.map((a) => {
              const on = local === a.id;
              const open = () => pick({ local: a.id });
              return (
                <g key={a.id} role="button" tabIndex={0} aria-label={PLACES[a.id].name} onClick={open} onKeyDown={key(open)} className="cursor-pointer">
                  <rect x={a.x} y={a.y} width={a.w} height={a.h} rx="6" fill={on ? '#211e1a' : '#ece5d9'} />
                  {a.label.map((t, i) => (
                    <text key={t} x={a.x + a.w / 2} y={a.y + a.h / 2 + (i - (a.label.length - 1) / 2) * 13 + 4} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={on ? '#fff' : '#45403a'}>{t}</text>
                  ))}
                </g>
              );
            })}
            {STANDS.map((s) => {
              const e = byStand.get(s.id);
              const on = s.id === stand;
              const open = () => pick({ estande: s.id });
              const fill = on ? '#c43e00' : e?.plan.highlight ? '#f5dfb8' : '#fff';
              return (
                <g key={s.id} {...(e ? { role: 'button', tabIndex: 0, 'aria-label': `${e.name}, estande ${s.id}`, onClick: open, onKeyDown: key(open), className: 'cursor-pointer' } : { 'aria-hidden': true })}>
                  <rect x={s.x} y={s.y} width="44" height="34" rx="4" fill={e ? fill : '#f7f5f1'} stroke={e ? (on ? '#c43e00' : '#45403a') : '#e8e3da'} strokeWidth={e ? 1.2 : 1} />
                  <text x={s.x + 22} y={s.y + (e ? 15 : 20)} textAnchor="middle" fontSize="8" fill={on ? '#fff' : e ? '#211e1a' : '#6e6860'}>{s.id}</text>
                  {e && <text x={s.x + 22} y={s.y + 27} textAnchor="middle" fontSize="10" fontWeight="800" fill={on ? '#fff' : '#211e1a'}>{initials(e.name)}</text>}
                </g>
              );
            })}
          </svg>
        </div>
        <div className="absolute bottom-3 right-3 flex flex-col overflow-hidden rounded-xl border border-line bg-white">
          <button className="grid size-11 place-items-center disabled:opacity-30" aria-label="Aproximar" disabled={zoom >= 3} onClick={() => setZoom((z) => z + 0.5)}><Plus size={20} /></button>
          <button className="grid size-11 place-items-center border-t border-line disabled:opacity-30" aria-label="Afastar" disabled={zoom <= 1} onClick={() => setZoom((z) => z - 0.5)}><Minus size={20} /></button>
        </div>
      </div>
      <Sheet open={!!sel || !!place} onClose={() => pick({})} title={sel?.name ?? place?.name ?? ''}>
        {sel && (
          <>
            <div className="flex items-center gap-3">
              <Mark e={sel} />
              <p className="text-sm">Estande {sel.stand}<br /><span className="text-muted">{sel.categories.map((c) => c.name).join(', ')}</span></p>
            </div>
            <Link to={`/expositores/${sel.id}`} className="btn btn-primary mt-5 w-full">Ver perfil</Link>
          </>
        )}
        {place && (
          <>
            <p>{place.text}</p>
            {events.some((e) => e.place === local) && <Link to="/programacao" className="btn btn-primary mt-5 w-full">Ver programação</Link>}
          </>
        )}
      </Sheet>
    </div>
  );
}
