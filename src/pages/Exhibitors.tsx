import { ReactNode, useDeferredValue, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CalendarPlus, Globe, Instagram, Mail, MapPin, MessageCircle, Phone, Play, Search } from 'lucide-react';
import { ExhibitorCard, Mark, ProductGrid } from '../components/cards';
import { Gate } from '../components/Gate';
import { MeetingSheet } from '../components/MeetingSheet';
import { Chips, Empty, FavButton, PageHeader, Pending, SectionTitle, useTitle } from '../components/ui';
import { useAuth } from '../lib/auth';
import { norm, waLink } from '../lib/format';
import { useCategories, useExhibitors, useFavorites, useProducts } from '../lib/queries';
import type { Exhibitor } from '../lib/types';

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="relative block">
      <span className="sr-only">{placeholder}</span>
      <Search size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
      <input type="search" enterKeyHint="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-11" />
    </label>
  );
}

export function Exhibitors() {
  useTitle('Expositores');
  const [params, setParams] = useSearchParams();
  const cat = params.get('categoria') ?? 'todas';
  // a busca fica no endereço: vem da barra do topo e sobrevive ao voltar
  const q = params.get('q') ?? '';
  const set = (k: string, v: string) =>
    setParams((p) => {
      if (v) p.set(k, v);
      else p.delete(k);
      return p;
    }, { replace: true });
  const term = norm(useDeferredValue(q).trim());
  const query = useExhibitors();
  const cats = useCategories();
  const products = useProducts();

  const list = useMemo(
    () => (query.data ?? []).filter((e) => (cat === 'todas' || e.categories.some((c) => c.slug === cat)) && (!term || norm(e.name).includes(term))),
    [query.data, cat, term],
  );
  const matches = term.length > 1 ? (products.data ?? []).filter((p) => norm(`${p.name} ${p.category} ${p.collection}`).includes(term)).length : 0;
  const top = list.filter((e) => e.plan.highlight);

  return (
    <div className="page">
      <h1 className="h1 mb-4">Expositores</h1>
      <SearchBox value={q} onChange={(v) => set('q', v)} placeholder="Buscar empresa ou produto" />
      <div className="mt-3">
        <Chips label="Filtrar por segmento" value={cat} onChange={(v) => set('categoria', v === 'todas' ? '' : v)} options={[{ id: 'todas', label: 'Todos' }, ...(cats.data ?? []).map((c) => ({ id: c.slug, label: c.name, color: c.color }))]} />
      </div>
      <Pending q={query} />
      {query.data && (
        <>
          <p className="mt-3 text-[13px] text-muted" aria-live="polite">
            {list.length} {list.length === 1 ? 'empresa' : 'empresas'}
          </p>
          {!!matches && (
            <Link to={`/produtos?q=${encodeURIComponent(q.trim())}`} className="link">
              {matches} {matches === 1 ? 'produto encontrado' : 'produtos encontrados'} para “{q.trim()}”
            </Link>
          )}
          {/* destaque comercial primeiro; o restante em ordem alfabética */}
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4">
            {[...top, ...list.filter((e) => !e.plan.highlight)].map((e) => (
              <ExhibitorCard key={e.id} e={e} />
            ))}
          </div>
          {!list.length && (
            <Empty title="Nenhuma empresa encontrada" text="Confira o nome ou mude o segmento.">
              <button className="btn btn-outline btn-sm" onClick={() => setParams({}, { replace: true })}>Limpar busca</button>
            </Empty>
          )}
        </>
      )}
    </div>
  );
}

function Contacts({ e }: { e: Exhibitor }) {
  const p = e.profile;
  const items = [
    p?.whatsapp && { href: waLink(p.whatsapp), icon: MessageCircle, label: 'WhatsApp' },
    p?.phone && { href: `tel:${p.phone.replace(/[^\d+]/g, '')}`, icon: Phone, label: 'Ligar' },
    p?.email && { href: `mailto:${p.email}`, icon: Mail, label: 'E-mail' },
    p?.website && { href: p.website, icon: Globe, label: 'Site' },
    p?.instagram && { href: p.instagram, icon: Instagram, label: 'Instagram' },
  ].filter((x) => !!x);
  if (!items.length) return null;
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      {items.map(({ href, icon: Icon, label }) => (
        <a key={label} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="btn btn-outline btn-sm">
          <Icon size={17} /> {label}
        </a>
      ))}
    </div>
  );
}

const Row = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <p className="mt-2 flex items-center gap-2 text-sm">
    <span className="text-muted">{icon}</span>
    {children}
  </p>
);

export function ExhibitorPage() {
  const id = Number(useParams().id);
  const query = useExhibitors();
  const e = query.data?.find((x) => x.id === id);
  useTitle(e?.name ?? 'Expositor');
  const { user, approved } = useAuth();
  const nav = useNavigate();
  const fav = useFavorites('exhibitor');
  const products = useProducts();
  const [meeting, setMeeting] = useState(false);
  const mine = products.data?.filter((p) => p.exhibitor_id === id) ?? [];

  if (!e)
    return (
      <>
        <PageHeader title="Expositor" back="/expositores" />
        <div className="page">{query.data ? <Empty title="Expositor não encontrado"><Link className="btn btn-dark btn-sm" to="/expositores">Ver expositores</Link></Empty> : <Pending q={query} />}</div>
      </>
    );
  const p = e.profile;
  return (
    <>
      <PageHeader title={e.name} back="/expositores" />
      {p?.cover_url && <img src={p.cover_url} alt="" className="mx-auto aspect-[16/7] max-h-80 w-full object-cover lg:max-w-6xl" />}
      <div className="page">
        <div className="flex items-start gap-3">
          <Mark e={e} size={64} />
          <div className="min-w-0 flex-1">
            <h1 className="h1 [overflow-wrap:anywhere]">{e.name}</h1>
            <p className="mt-0.5 text-sm text-muted">{e.categories.map((c) => c.name).join(', ')}</p>
          </div>
          <FavButton name={e.name} on={fav.has(e.id)} onClick={() => (user ? fav.toggle(e.id) : nav('/entrar', { state: { from: `/expositores/${id}` } }))} className="bg-surface" />
        </div>

        <Row icon={<MapPin size={17} />}>
          {e.stand ? (
            <Link to={`/mapa?estande=${e.stand}`} className="font-semibold text-brand-ink">Estande {e.stand}, ver no mapa</Link>
          ) : (
            'Estande a definir'
          )}
          {p?.city && <span className="text-muted">{p.city}</span>}
        </Row>
        <Contacts e={e} />
        {p?.description ? <p className="mt-5 whitespace-pre-line [overflow-wrap:anywhere]">{p.description}</p> : <p className="mt-5 text-sm text-muted">Esta empresa ainda não preencheu a apresentação.</p>}
        {e.plan.video && p?.video_url && (
          <a href={p.video_url} target="_blank" rel="noreferrer" className="btn btn-outline mt-4 w-full lg:w-auto">
            <Play size={18} /> Assistir ao vídeo da empresa
          </a>
        )}

        {e.plan.meetings && approved && (
          <button className="btn btn-dark mt-5 w-full lg:w-auto" onClick={() => setMeeting(true)}>
            <CalendarPlus size={18} /> Agendar reunião
          </button>
        )}
        {e.plan.catalog && (
          <>
            <SectionTitle title="Produtos" />
            <Gate>
              <Pending q={products} />
              {products.data && (mine.length ? <ProductGrid list={mine} /> : <Empty title="Catálogo em preparação" text="Esta empresa ainda não publicou produtos." />)}
            </Gate>
          </>
        )}
      </div>
      {meeting && <MeetingSheet exhibitor={e} onClose={() => setMeeting(false)} />}
    </>
  );
}
