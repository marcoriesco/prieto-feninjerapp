import { Fragment, ReactNode, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AtSign, BedDouble, Bookmark, BusFront, CalendarDays, ChevronRight, Gem, IdCard, Mail, Map, MapPin, MessageCircle, Phone, Shuffle, Sparkles, Store } from 'lucide-react';
import { ExhibitorRow, Mark, Photo, ProductCard } from '../components/cards';
import { Gate } from '../components/Gate';
import { Pending, SectionTitle, Status, useTitle } from '../components/ui';
import { DAYS, FAIR } from '../data/fair';
import { useAuth } from '../lib/auth';
import { endsAt, placeName, useFairServices, useProgramme } from '../lib/fair-content';
import { fmtDate, fmtDateTime, mediaUrl, waLink } from '../lib/format';
import { activeBanners, HomeConfig, ModuleId, SAMPLE_NOTICES, safeHref, useHome, visibleModules } from '../lib/home';
import { useExhibitors, useFavorites, useHotels, useMeetings, useMyProducts, usePosts, useProducts, useQuotes } from '../lib/queries';
import type { Exhibitor, Meeting } from '../lib/types';
import { useSaved } from './Info';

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
const Scroller = ({ children }: { children: ReactNode }) => <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">{children}</div>;
const SampleTag = () => <span className="tag">Exemplo</span>;

export function Home() {
  useTitle('Início');
  const { ready, user, buyer, member } = useAuth();
  const company = useExhibitors().data?.find((e) => e.id === member?.exhibitor_id);
  const { home, ready: loaded } = useHome();
  const blocks: Record<ModuleId, ReactNode> = {
    resumo: ready && (buyer ? <BuyerSummary uid={buyer.user_id} /> : company && <CompanySummary e={company} />),
    comunicados: <NoticesSummary h={home} />,
    credencial: ready && <Credential name={buyer?.name ?? company?.name} company={buyer?.company} status={buyer?.status} logged={!!user} />,
    programacao: <ProgrammeSummary />,
    lancamentos: <Launches />,
    expositores: <RandomExhibitors />,
    destaques: <Highlights />,
    banners: <Banners h={home} />,
    traslado: <Shuttles />,
    hospedagem: <HotelsSummary />,
    ouro: <Gold h={home} />,
    noticias: <Headlines />,
    sobre: <About h={home} />,
    contatos: <Contacts h={home} />,
  };
  return (
    <>
      <Hero name={buyer?.name.split(' ')[0] ?? company?.name} h={home} />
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
        {/* espera a organização definida no painel para as seções não trocarem de lugar na tela */}
        {loaded && visibleModules(home).map((id) => <Fragment key={id}>{blocks[id]}</Fragment>)}
      </div>
    </>
  );
}

/** Link interno, externo ou nenhum, conforme o que foi cadastrado no painel. */
function Go({ href, className, children, label }: { href: string; className?: string; children: ReactNode; label?: string }) {
  const h = safeHref(href);
  if (!h) return <div className={className}>{children}</div>;
  if (h.startsWith('/')) return <Link to={h} className={className} aria-label={label}>{children}</Link>;
  return <a href={h} target="_blank" rel="noreferrer" className={className} aria-label={label}>{children}</a>;
}

function Hero({ name, h }: { name?: string; h: HomeConfig }) {
  const { ready, user } = useAuth();
  return (
    <section className="bg-ink-strong text-white">
      {h.hero.image && (
        <Go href={h.hero.href} className="block aspect-[16/9] overflow-hidden" label={h.hero.image.alt || h.hero.button || 'Destaque da feira'}>
          <img src={mediaUrl(h.hero.image.src)} alt={h.hero.image.alt ?? ''} className="size-full object-cover" />
        </Go>
      )}
      <div className="px-4 pb-6 pt-6">
      {name && <p className="mb-1 text-[15px] font-semibold text-white/85 [overflow-wrap:anywhere]">Olá, {name}</p>}
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-[30px] font-extrabold leading-[1.08] tracking-tight">
          {FAIR.edition} FENINJER<span className="text-brand">+</span>
        </h1>
        <strong className="shrink-0 pb-0.5 text-[15px]">{countdown()}</strong>
      </div>
      <p className="mt-2 text-sm text-white/85">
        {FAIR.dates}
        <br />
        Seg a qua, 10h às 20h. Qui, 10h às 18h.
        <br />
        {FAIR.venue}, {FAIR.halls}, São Paulo
      </p>
      <a href={FAIR.maps} target="_blank" rel="noreferrer" className="tap mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold underline underline-offset-4">
        <MapPin size={17} /> Como chegar
      </a>
      {h.hero.text && <p className="mt-2 font-semibold [overflow-wrap:anywhere]">{h.hero.text}</p>}
      {h.hero.button && safeHref(h.hero.href) && <Go href={h.hero.href} className="btn mt-3 bg-white text-ink-strong">{h.hero.button}</Go>}
      {ready && !user && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to="/entrar" className="btn btn-primary">Entrar</Link>
          <Link to="/cadastro" className="btn border border-white/40 text-white">Cadastrar minha loja</Link>
        </div>
      )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ resumo pessoal */
function Tiles({ items }: { items: { to: string; label: string; value?: number; note?: string }[] }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((i) => (
        <Link key={i.label} to={i.to} className="card tap min-w-0 p-3">
          <strong className="block text-2xl leading-tight tabular-nums text-ink-strong">{i.value ?? '…'}</strong>
          <span className="block text-[13px] leading-snug">{i.label}</span>
          {i.note && <span className="mt-1 block text-xs font-bold text-brand-ink">{i.note}</span>}
        </Link>
      ))}
    </div>
  );
}
function NextMeeting({ list, to, who }: { list?: Meeting[]; to: string; who: (m: Meeting) => string | undefined }) {
  const m = list?.find((x) => ['solicitada', 'reagendada', 'aceita'].includes(x.status) && new Date(x.starts_at).getTime() + x.duration_min * 60_000 > Date.now());
  if (!m) return null;
  return (
    <Link to={to} className="card tap mt-2 flex items-center gap-3 p-3">
      <CalendarDays size={21} className="shrink-0 text-muted" />
      <span className="min-w-0 flex-1 text-sm">
        <span className="block text-[13px] text-muted">Próxima reunião</span>
        <strong className="block text-ink-strong first-letter:uppercase">{fmtDateTime(m.starts_at)}</strong>
        <span className="block truncate">{who(m)}</span>
      </span>
      <Status s={m.status} />
    </Link>
  );
}
const open = (l?: Meeting[]) => l?.filter((m) => ['solicitada', 'reagendada', 'aceita'].includes(m.status));

function BuyerSummary({ uid }: { uid: string }) {
  const quotes = useQuotes({ buyer: uid });
  const meetings = useMeetings({ buyer: uid });
  const fe = useFavorites('exhibitor');
  const fp = useFavorites('product');
  const answered = quotes.data?.filter((q) => q.status === 'respondida').length;
  const toAccept = meetings.data?.filter((m) => m.status === 'reagendada').length;
  return (
    <section>
      <SectionTitle title="Seu resumo" to="/minha-area" label="Minha área" />
      <Tiles
        items={[
          { to: '/minha-area/orcamentos', label: 'Orçamentos', value: quotes.data?.length, note: answered ? `${answered} com resposta` : undefined },
          { to: '/minha-area/reunioes', label: 'Reuniões', value: open(meetings.data)?.length, note: toAccept ? `${toAccept} com novo horário` : undefined },
          { to: '/minha-area/favoritos', label: 'Favoritos', value: fe.loading || fp.loading ? undefined : fe.ids.length + fp.ids.length },
        ]}
      />
      <NextMeeting list={meetings.data} to="/minha-area/reunioes" who={(m) => m.exhibitors?.name} />
    </section>
  );
}
function CompanySummary({ e }: { e: Exhibitor }) {
  const quotes = useQuotes({ exhibitor: e.id });
  const meetings = useMeetings({ exhibitor: e.id });
  const products = useMyProducts(e.id);
  const waiting = quotes.data?.filter((q) => q.status === 'enviada' || q.status === 'em_analise').length;
  return (
    <section>
      <SectionTitle title="Sua empresa" to="/painel" label="Abrir painel" />
      <Tiles
        items={[
          { to: '/painel/orcamentos', label: 'Orçamentos', value: quotes.data?.length, note: waiting ? `${waiting} para responder` : undefined },
          { to: '/painel/reunioes', label: 'Reuniões', value: open(meetings.data)?.length },
          { to: '/painel/produtos', label: 'Produtos ativos', value: products.data?.filter((p) => p.active).length },
        ]}
      />
      <NextMeeting list={meetings.data} to="/painel/reunioes" who={(m) => m.buyer_company} />
    </section>
  );
}

function Credential({ name, company, status, logged }: { name?: string; company?: string; status?: string; logged: boolean }) {
  return (
    <section>
      <SectionTitle title="Credencial" />
      <Link to="/em-construcao/cracha" className="card tap block overflow-hidden">
        <span className="flex items-center justify-between gap-3 bg-ink-strong px-4 py-2.5 text-[13px] font-bold text-white">
          {FAIR.edition} FENINJER+
          <span className="rounded-md bg-white/15 px-2 py-0.5 text-xs">Em construção</span>
        </span>
        <span className="flex items-center gap-4 p-4">
          <span className="min-w-0 flex-1">
            <strong className="block text-lg leading-snug text-ink-strong [overflow-wrap:anywhere]">{name ?? 'Seu crachá digital'}</strong>
            {company && <span className="block text-sm [overflow-wrap:anywhere]">{company}</span>}
            <span className="mt-1 block text-[13px] text-muted">
              {!logged ? 'Entre para ver seus dados.' : 'O QR Code de acesso à feira vai aparecer aqui.'}
            </span>
            {status && <span className="mt-2 flex items-center gap-2 text-[13px]">Cadastro <Status s={status} /></span>}
          </span>
          <span className="grid size-16 shrink-0 place-items-center rounded-xl border border-dashed border-[#c9ced3] text-muted">
            <IdCard size={28} strokeWidth={1.6} />
          </span>
        </span>
      </Link>
    </section>
  );
}

/* ------------------------------------------------------------ feira */
function ProgrammeSummary() {
  const saved = useSaved();
  const q = useProgramme();
  const events = q.data?.events ?? [];
  // dia da feira em curso; antes dela, o primeiro dia com atividade
  const next = events.filter((e) => endsAt(e) > Date.now());
  const list = next.length ? next : events;
  const same = list.filter((e) => e.date === list[0].date).slice(0, 4);
  return (
    <section>
      <SectionTitle title="Programação" to="/programacao" label="Ver completa" />
      <Pending q={q} />
      {q.data && !events.length && <p className="text-sm">A programação será publicada em breve.</p>}
      {!!same.length && <p className="-mt-2 mb-1 flex items-center gap-2 text-sm">{DAYS.find((d) => d.date === same[0].date)?.label} de fevereiro {q.data?.sample && <SampleTag />}</p>}
      {same.map((e) => (
        <Link key={e.id} to="/programacao" className="row">
          <strong className="w-12 shrink-0 text-sm tabular-nums text-ink-strong">{e.start}</strong>
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            <span className="block font-bold leading-snug text-ink-strong">{e.title}</span>
            <span className="text-[13px] text-muted">{[placeName(e), e.speaker].filter(Boolean).join(', ')}</span>
          </span>
          {saved.ids.includes(e.id) && <Bookmark size={18} className="shrink-0 fill-brand text-brand" aria-label="Salvo" />}
        </Link>
      ))}
    </section>
  );
}

function Launches() {
  const { approved } = useAuth();
  const q = useProducts();
  const top = useTopIds();
  // empresas com destaque comercial aparecem primeiro
  const list = (q.data ?? []).filter((p) => p.is_launch).sort((a, b) => Number(top.has(b.exhibitor_id)) - Number(top.has(a.exhibitor_id))).slice(0, 8);
  if (approved && q.data && !list.length) return null;
  return (
    <section>
      <SectionTitle title="Lançamentos" to={approved ? '/produtos?lancamentos=1' : undefined} />
      <Gate>
        <Pending q={q} />
        <Scroller>{list.map((p) => <div key={p.id} className="w-40 shrink-0"><ProductCard p={p} /></div>)}</Scroller>
      </Gate>
    </section>
  );
}
function useTopIds() {
  const { data } = useExhibitors();
  return useMemo(() => new Set(data?.filter((e) => e.plan.highlight).map((e) => e.id)), [data]);
}

const pick = (list: Exhibitor[], n: number) => {
  const a = [...list];
  for (let i = 0; i < Math.min(n, a.length); i++) {
    const j = i + Math.floor(Math.random() * (a.length - i));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
};
/** Cinco empresas sorteadas a cada visita, para todas terem espaço na home. */
function RandomExhibitors() {
  const q = useExhibitors();
  const [round, setRound] = useState(0);
  const ids = q.data?.map((e) => e.id).join();
  // só sorteia de novo quando a lista de empresas muda ou a pessoa pede
  const list = useMemo(() => pick(q.data ?? [], 5), [ids, round]);
  return (
    <section>
      <SectionTitle title="Conheça os expositores" to="/expositores" label={q.data ? `Ver os ${q.data.length}` : 'Ver todos'} />
      <Pending q={q} />
      {list.map((e) => <ExhibitorRow key={e.id} e={e} />)}
      {!!list.length && (
        <button className="btn btn-outline btn-sm mt-3 w-full" onClick={() => setRound((r) => r + 1)}>
          <Shuffle size={17} /> Mostrar outros
        </button>
      )}
    </section>
  );
}

function Highlights() {
  const { data } = useExhibitors();
  const products = useProducts();
  const ids = useTopIds();
  const top = data?.filter((e) => ids.has(e.id)) ?? [];
  const featured = products.data?.filter((p) => ids.has(p.exhibitor_id) && !p.is_launch).slice(0, 6) ?? [];
  if (!top.length) return null;
  return (
    <section>
      <SectionTitle title="Em destaque" />
      <Scroller>
        {top.map((e) => (
          <Link key={e.id} to={`/expositores/${e.id}`} className="card tap flex w-36 shrink-0 flex-col gap-3 p-4">
            <Mark e={e} size={52} />
            <span className="line-clamp-2 text-sm font-bold leading-snug text-ink-strong">{e.name}</span>
          </Link>
        ))}
      </Scroller>
      {!!featured.length && <div className="mt-4"><Scroller>{featured.map((p) => <div key={p.id} className="w-40 shrink-0"><ProductCard p={p} /></div>)}</Scroller></div>}
    </section>
  );
}

function Shuttles() {
  const q = useFairServices();
  const list = q.data?.shuttles ?? [];
  return (
    <section>
      <SectionTitle title="Traslado" to="/servicos" label="Ver detalhes" />
      <Pending q={q} />
      {q.data && !list.length && <p className="text-sm">Rotas e horários serão publicados em breve.</p>}
      {!!list.length && (
        <div className="card px-4">
          {list.slice(0, 3).map((s, i) => (
            <Link key={i} to="/servicos" className="row">
              <BusFront size={21} className="shrink-0 text-muted" />
              <span className="min-w-0 flex-1 text-sm [overflow-wrap:anywhere]">
                <strong className="block text-ink-strong">{s.from}</strong>
                Até {s.to}
                <span className="block text-[13px] text-muted">{q.data?.sample ? 'Horários a confirmar' : s.out ? `Ida: ${s.out}` : s.days}</span>
              </span>
              {q.data?.sample && <SampleTag />}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
function HotelsSummary() {
  const { data } = useHotels();
  if (!data?.hotels.length) return null;
  return (
    <section>
      <SectionTitle title="Hospedagem" to="/hospedagem" label={`Ver os ${data.hotels.length}`} />
      <Scroller>
        {data.hotels.map((h, i) => (
          <Link key={i} to="/hospedagem" className="card tap w-60 shrink-0 overflow-hidden">
            <span className="block aspect-[16/9]"><Photo src={mediaUrl(h.image?.src)} alt="" /></span>
            <span className="block p-3">
              <strong className="line-clamp-2 leading-snug text-ink-strong">{h.name.replace(/\n/g, ' ')}</strong>
              <span className="mt-0.5 block truncate text-[13px] text-muted">{h.distance}</span>
              {h.single && <span className="mt-1.5 block text-sm">Individual <strong className="text-ink-strong">{h.single}</strong></span>}
            </span>
          </Link>
        ))}
      </Scroller>
    </section>
  );
}

function NoticesSummary({ h }: { h: HomeConfig }) {
  const real = h.notices.length > 0;
  return (
    <section>
      <SectionTitle title="Comunicados" to="/notificacoes" />
      <div className="card px-4">
        {(real ? h.notices : SAMPLE_NOTICES).slice(0, 2).map((n) => (
          <Go key={n.id} href={n.href || '/notificacoes'} className="row">
            <span className="min-w-0 flex-1 text-sm">
              <strong className="block text-ink-strong [overflow-wrap:anywhere]">{n.title}</strong>
              <span className="line-clamp-2 [overflow-wrap:anywhere]">{n.text}</span>
              {n.at && <span className="block text-[13px] text-muted">{fmtDate(n.at)}</span>}
            </span>
            {!real && <SampleTag />}
          </Go>
        ))}
      </div>
    </section>
  );
}
function Gold({ h: { gold } }: { h: HomeConfig }) {
  const real = !!gold.value;
  return (
    <section className="mt-8 flex items-center justify-between gap-4 rounded-2xl bg-surface p-4">
      <div className="min-w-0">
        <h2 className="h2">Cotação do ouro</h2>
        <p className="text-[13px]">{real ? <>Fonte: {gold.source}<br />Atualizada em {fmtDateTime(gold.at)}</> : 'Fonte oficial e horário da atualização a definir.'}</p>
      </div>
      <p className="shrink-0 text-right">
        <strong className="block text-lg tabular-nums text-ink-strong">{real ? gold.value : 'R$ 000,00'}</strong>
        <span className="text-xs">{real ? gold.unit : 'por grama, exemplo'}</span>
      </p>
    </section>
  );
}
function Banners({ h }: { h: HomeConfig }) {
  const list = activeBanners(h);
  if (!list.length)
    return (
      <aside aria-label="Espaço publicitário" className="mt-8 grid min-h-24 place-items-center rounded-2xl border border-dashed border-[#c9ced3] p-4 text-center text-sm text-muted">
        Espaço para banner de patrocinador
      </aside>
    );
  return (
    <aside aria-label="Publicidade" className="mt-8">
      <p className="mb-1.5 text-xs text-muted">Publicidade</p>
      <Scroller>
        {list.map((b, i) => (
          <Go key={i} href={b.href} className={`tap block shrink-0 overflow-hidden rounded-2xl ${list.length > 1 ? 'w-[88%]' : 'w-full'}`} label={b.advertiser}>
            <img src={mediaUrl(b.image!.src)} alt={b.image!.alt || b.advertiser} loading="lazy" className="aspect-[3/1] w-full object-cover" />
          </Go>
        ))}
      </Scroller>
    </aside>
  );
}
function About({ h }: { h: HomeConfig }) {
  if (!h.about) return null;
  return (
    <section>
      <SectionTitle title="Sobre a FENINJER+" />
      <p className="whitespace-pre-line text-[15px] [overflow-wrap:anywhere]">{h.about}</p>
      <a href="https://feninjer.com.br/sobre-a-feninjer/" target="_blank" rel="noreferrer" className="link">Conhecer a história</a>
    </section>
  );
}
function Contacts({ h: { contacts: c } }: { h: HomeConfig }) {
  const list = [
    { on: c.phone, href: `tel:+55${c.phone.replace(/\D/g, '')}`, icon: Phone, label: 'Telefone', text: c.phone },
    { on: c.whatsapp, href: waLink(c.whatsapp), icon: MessageCircle, label: 'WhatsApp', text: 'Conversar com a organização' },
    { on: c.visitor, href: `mailto:${c.visitor}`, icon: Mail, label: 'Quero visitar', text: c.visitor },
    { on: c.exhibitor, href: `mailto:${c.exhibitor}`, icon: Mail, label: 'Quero expor', text: c.exhibitor },
    { on: safeHref(c.instagram), href: c.instagram, icon: AtSign, label: 'Instagram', text: c.instagram.replace(/^https:\/\/(www\.)?instagram\.com\//i, '@').replace(/\/$/, '') },
  ].filter((x) => x.on);
  if (!list.length) return null;
  return (
    <section>
      <SectionTitle title="Fale com a organização" />
      {list.map(({ href, icon: Icon, label, text }) => (
        <a key={label} href={href} {...(href.startsWith('http') && { target: '_blank', rel: 'noreferrer' })} className="row">
          <Icon size={21} className="shrink-0 text-muted" />
          <span className="min-w-0 flex-1 text-sm">
            <strong className="block text-ink-strong">{label}</strong>
            <span className="[overflow-wrap:anywhere]">{text}</span>
          </span>
        </a>
      ))}
    </section>
  );
}
function Headlines() {
  const { data } = usePosts();
  if (!data?.length) return null;
  return (
    <section>
      <SectionTitle title="Notícias" to="/noticias" label="Ver todas" />
      <div className="flex flex-col gap-4">
        {data.slice(0, 3).map((n) => (
          <Link key={n.id} to={`/noticias/${n.id}`} className="tap flex items-center gap-3">
            <span className="size-24 shrink-0 overflow-hidden rounded-xl"><Photo src={mediaUrl(n.image?.src)} alt="" /></span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-3 font-bold leading-snug text-ink-strong">{n.title}</span>
              <span className="mt-1 block text-[13px] text-muted">{fmtDate(n.date)}</span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-muted" />
          </Link>
        ))}
      </div>
    </section>
  );
}
