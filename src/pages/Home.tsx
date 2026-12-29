import { Link } from 'react-router-dom';
import { BedDouble, BusFront, CalendarDays, Gem, IdCard, Map, Newspaper, Sparkles, Store } from 'lucide-react';
import { Mark, Photo, ProductCard } from '../components/cards';
import { SectionTitle, useTitle } from '../components/ui';
import { FAIR } from '../data/fair';
import { useAuth } from '../lib/auth';
import { fmtDate, mediaUrl } from '../lib/format';
import { useExhibitors, usePosts, useProducts } from '../lib/queries';

const QUICK = [
  { to: '/expositores', label: 'Expositores', icon: Store },
  { to: '/mapa', label: 'Mapa', icon: Map },
  { to: '/programacao', label: 'Programação', icon: CalendarDays },
  { to: '/produtos', label: 'Produtos', icon: Gem },
  { to: '/produtos?lancamentos=1', label: 'Lançamentos', icon: Sparkles },
  { to: '/servicos', label: 'Traslado', icon: BusFront },
  { to: '/hospedagem', label: 'Hospedagem', icon: BedDouble },
  { to: '/em-construcao/credenciamento', label: 'Credencial', icon: IdCard },
];

function countdown() {
  const now = Date.now();
  if (now > FAIR.end.getTime()) return 'Edição encerrada';
  if (now >= FAIR.start.getTime()) return 'A feira está acontecendo';
  const d = Math.ceil((FAIR.start.getTime() - now) / 86_400_000);
  return d === 1 ? 'Falta 1 dia' : `Faltam ${d} dias`;
}

export function Home() {
  useTitle('Início');
  const { user, member } = useAuth();
  const posts = usePosts();
  const exhibitors = useExhibitors();
  const products = useProducts();
  const top = exhibitors.data?.filter((e) => e.plan.highlight) ?? [];
  const topIds = new Set(top.map((e) => e.id));
  const featured = products.data?.filter((p) => topIds.has(p.exhibitor_id)).slice(0, 6) ?? [];

  return (
    <>
      <section className="bg-ink-strong px-4 pb-7 pt-8 text-white">
        <p className="text-sm font-semibold text-white/75">{FAIR.dates}</p>
        <h1 className="mt-1 text-[34px] font-extrabold leading-[1.08] tracking-tight">
          {FAIR.edition} FENINJER<span className="text-brand">+</span>
        </h1>
        <p className="mt-3 text-[15px] text-white/85">
          {FAIR.venue}, {FAIR.halls}
          <br />
          São Paulo, SP
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {member ? (
            <Link to="/painel" className="btn btn-primary">Painel da empresa</Link>
          ) : user ? (
            <Link to="/produtos" className="btn btn-primary">Ver produtos</Link>
          ) : (
            <Link to="/cadastro" className="btn btn-primary">Cadastrar minha loja</Link>
          )}
          <strong className="text-[15px]">{countdown()}</strong>
        </div>
      </section>

      <div className="page">
        <nav aria-label="Acessos rápidos" className="grid grid-cols-4 gap-y-4 pt-2">
          {QUICK.map(({ to, label, icon: Icon }) => (
            <Link key={label} to={to} className="tap flex flex-col items-center gap-1.5 text-center text-xs font-semibold text-ink-strong">
              <span className="grid size-14 place-items-center rounded-2xl bg-surface">
                <Icon size={23} strokeWidth={1.8} />
              </span>
              {label}
            </Link>
          ))}
        </nav>

        {!!top.length && (
          <>
            <SectionTitle title="Expositores em destaque" to="/expositores" />
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
              {top.map((e) => (
                <Link key={e.id} to={`/expositores/${e.id}`} className="card tap flex w-36 shrink-0 flex-col gap-3 p-4">
                  <Mark e={e} size={52} />
                  <span className="line-clamp-2 text-sm font-bold leading-snug text-ink-strong">{e.name}</span>
                </Link>
              ))}
            </div>
          </>
        )}

        {!!featured.length && (
          <>
            <SectionTitle title="Produtos em destaque" to="/produtos" />
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
              {featured.map((p) => (
                <div key={p.id} className="w-40 shrink-0">
                  <ProductCard p={p} />
                </div>
              ))}
            </div>
          </>
        )}

        <section className="mt-8 flex items-center justify-between gap-4 rounded-2xl bg-surface p-4">
          <div>
            <h2 className="h2">Cotação do ouro</h2>
            <p className="text-[13px]">Fonte oficial e horário da atualização a definir.</p>
          </div>
          <p className="shrink-0 text-right">
            <strong className="block text-lg tabular-nums text-ink-strong">R$ 000,00</strong>
            <span className="text-xs">por grama, exemplo</span>
          </p>
        </section>

        <aside aria-label="Espaço publicitário" className="mt-4 grid min-h-24 place-items-center rounded-2xl border border-dashed border-[#c9ced3] p-4 text-center text-sm text-muted">
          Espaço para banner de patrocinador
        </aside>

        {!!posts.data?.length && (
          <>
            <SectionTitle title="Notícias" to="/noticias" label="Ver todas" />
            <div className="flex flex-col gap-4">
              {posts.data.slice(0, 3).map((n) => (
                <Link key={n.id} to={`/noticias/${n.id}`} className="tap flex gap-3">
                  <span className="size-24 shrink-0 overflow-hidden rounded-xl">
                    <Photo src={mediaUrl(n.image?.src)} alt="" />
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-3 font-bold leading-snug text-ink-strong">{n.title}</span>
                    <span className="mt-1 block text-[13px] text-muted">{fmtDate(n.date)}</span>
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}
        {posts.isError && (
          <p className="mt-8 flex items-center gap-2 text-sm text-muted">
            <Newspaper size={18} /> Notícias indisponíveis no momento.
          </p>
        )}
      </div>
    </>
  );
}
