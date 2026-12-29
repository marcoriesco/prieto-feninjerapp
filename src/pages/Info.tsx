import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import { BedDouble, Bell, Bookmark, BusFront, Hammer, MapPin } from 'lucide-react';
import { Photo } from '../components/cards';
import { cx, Empty, PageHeader, Pending, Sample, SectionTitle, useTitle } from '../components/ui';
import { DAYS, FAIR, SOON, Soon } from '../data/fair';
import { mapPlace, placeName, useFairServices, useProgramme } from '../lib/fair-content';
import { fmtDate, mediaUrl } from '../lib/format';
import { markSeen, SAMPLE_NOTICES, safeHref, useHome } from '../lib/home';
import { useHotels, usePost, usePosts } from '../lib/queries';

/* ------------------------------------------------------------ programação */
const KEY = 'feninjer-programacao';
export function useSaved() {
  const [ids, set] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? '[]');
    } catch {
      return [];
    }
  });
  const toggle = (id: string) => {
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    set(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* segue em memória */
    }
  };
  return { ids, toggle };
}
const DAY = 'tap flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border border-line bg-white text-ink data-[state=on]:border-brand-ink data-[state=on]:bg-brand-50 data-[state=on]:text-brand-ink';
export function Programme() {
  useTitle('Programação');
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const [day, setDay] = useState(DAYS.find((d) => d.date === today)?.date ?? DAYS[0].date);
  const saved = useSaved();
  const q = useProgramme();
  const list = (q.data?.events ?? []).filter((e) => (day === 'salvos' ? saved.ids.includes(e.id) : e.date === day));
  return (
    <div className="page">
      <h1 className="h1 mb-3">Programação</h1>
      {q.data?.sample && <Sample>A programação oficial da {FAIR.edition} edição ainda será enviada pela organização.</Sample>}
      <ToggleGroup.Root type="single" value={day} onValueChange={(v) => v && setDay(v)} aria-label="Dia" className="grid grid-cols-5 gap-2 lg:max-w-2xl">
        {DAYS.map((d) => (
          <ToggleGroup.Item key={d.date} value={d.date} aria-label={d.label} className={DAY}>
            <span className="text-[13px]">{d.label.slice(0, 3)}</span>
            <strong className="text-2xl font-medium leading-none tabular-nums">{d.date.slice(8)}</strong>
          </ToggleGroup.Item>
        ))}
        <ToggleGroup.Item value="salvos" className={DAY}>
          <span className="text-[13px]">Salvos</span>
          <Bookmark size={22} strokeWidth={1.7} />
        </ToggleGroup.Item>
      </ToggleGroup.Root>
      <Pending q={q} />
      <ol className="mt-4 grid gap-3 lg:grid-cols-2 lg:items-start">
        {list.map((e) => {
          const on = saved.ids.includes(e.id);
          return (
            <li key={e.id} className="card flex gap-4 py-4 pl-4 pr-2">
              <p className="w-12 shrink-0 text-sm tabular-nums">
                <strong className="block text-base font-semibold text-brand-ink">{e.start}</strong>
                <span className="text-muted">{e.end}</span>
              </p>
              <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                {day === 'salvos' && <p className="text-[13px] font-semibold text-muted">{DAYS.find((d) => d.date === e.date)?.label}</p>}
                <h2 className="font-semibold leading-snug text-ink-strong">{e.title}</h2>
                {e.text && <p className="whitespace-pre-line text-sm">{e.text}</p>}
                {e.speaker && (
                  <div className="mt-2 flex items-center gap-3">
                    {e.photo && <img src={mediaUrl(e.photo.src)} alt="" loading="lazy" className="size-12 shrink-0 rounded-full object-cover" />}
                    <p className="min-w-0 text-sm font-semibold text-ink-strong">{e.speaker}</p>
                  </div>
                )}
                {e.bio && (
                  <details className="text-sm">
                    <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-brand-ink">Sobre o palestrante</summary>
                    <p className="whitespace-pre-line pb-2">{e.bio}</p>
                  </details>
                )}
                {e.sponsor && <p className="mt-1 text-[13px] text-muted">Patrocínio: {e.sponsor}</p>}
                {mapPlace(e) ? <Link to={`/mapa?local=${e.place}`} className="link gap-1 text-[13px]"><MapPin size={15} /> {placeName(e)}</Link> : <p className="mt-1 flex items-center gap-1 text-[13px] text-muted"><MapPin size={15} /> {placeName(e)}</p>}
              </div>
              <button className="icon-btn tap" aria-pressed={on} aria-label={`Salvar ${e.title}`} onClick={() => saved.toggle(e.id)}>
                <Bookmark size={21} className={on ? 'fill-brand text-brand' : ''} />
              </button>
            </li>
          );
        })}
      </ol>
      {q.data && !list.length &&
        (day === 'salvos' ? <Empty title="Nenhuma atividade salva" text="Toque no marcador de uma atividade para guardar aqui." /> : <Empty title="Nada publicado neste dia" text="A programação pode mudar. Volte a consultar mais perto da feira." />)}
    </div>
  );
}

/* ------------------------------------------------------------ hospedagem */
const VISIT = [['/hospedagem', 'Hospedagem', BedDouble], ['/servicos', 'Traslado e serviços', BusFront]] as const;
const VisitTabs = () => (
  <nav aria-label="Planeje sua visita" className="mb-5 flex flex-wrap gap-2">
    {VISIT.map(([to, label, Icon]) => (
      <NavLink key={to} to={to} replace className={({ isActive }) => cx('chip tap min-h-11', isActive && 'border-brand-ink bg-brand-50 text-brand-ink')}>
        <Icon size={18} /> {label}
      </NavLink>
    ))}
  </nav>
);
export function Hotels() {
  useTitle('Hospedagem');
  const q = useHotels();
  const h = q.data;
  return (
    <>
      <PageHeader title="Planeje sua visita" />
      <div className="page">
        <VisitTabs />
        <Pending q={q} />
        {h === null && <Empty title="Hotéis em atualização" text="A lista de hotéis conveniados será publicada em breve." />}
        {h && (
          <>
            <p className="mb-5">{h.intro}</p>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {h.hotels.map((x, i) => {
                const agency = h.agencies.find((a) => a.name === x.agency);
                return (
                  <article key={i} className="card overflow-hidden">
                    {x.image && <div className="aspect-[16/9]"><Photo src={mediaUrl(x.image.src)} alt="" /></div>}
                    <div className="p-4">
                      <h2 className="h2 whitespace-pre-line">{x.name}</h2>
                      <p className="mt-1 text-sm">{x.address}</p>
                      <p className="text-[13px] text-muted">{x.distance}</p>
                      <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                        {([['Individual', x.single], ['Duplo', x.double], ['Triplo', x.triple]] as const).map(([k, v]) => v && (
                          <div key={k}>
                            <dt className="text-[13px] text-muted">{k}</dt>
                            <dd className="font-semibold text-ink-strong">{v}</dd>
                          </div>
                        ))}
                      </dl>
                      <p className="mt-3 text-[13px] text-muted">{[x.checkin && `Entrada ${x.checkin}`, x.checkout && `Saída ${x.checkout}`, x.agency].filter(Boolean).join(', ')}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {x.href && <a className="btn btn-dark btn-sm" href={x.href} target="_blank" rel="noreferrer">Site do hotel</a>}
                        {agency?.phone && <a className="btn btn-outline btn-sm" href={`tel:${agency.phone.replace(/[^\d+]/g, '')}`}>Ligar para a agência</a>}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            {!!h.notes.length && (
              <>
                <SectionTitle title="Condições" />
                <ul className="list-disc pl-5 text-sm">{h.notes.map((n) => <li key={n}>{n}</li>)}</ul>
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------ traslado e serviços */
export function Services() {
  useTitle('Traslado e serviços');
  const q = useFairServices();
  const d = q.data;
  return (
    <>
      <PageHeader title="Planeje sua visita" />
      <div className="page">
        <VisitTabs />
        {d?.sample && <Sample>Rotas e horários oficiais ainda serão enviados pela organização.</Sample>}
        <h2 className="h2 mb-3">Traslado</h2>
        <Pending q={q} />
        {d && !d.shuttles.length && <p className="text-sm">Rotas e horários serão publicados em breve.</p>}
        <div className="grid gap-3 lg:grid-cols-2">
          {d?.shuttles.map((s, i) => (
            <div key={i} className="card flex gap-3 p-4">
              <BusFront size={22} className="mt-0.5 shrink-0 text-brand-ink" />
              <div className="min-w-0 text-sm [overflow-wrap:anywhere]">
                <p className="font-semibold text-ink-strong">{s.from}</p>
                <p>Até {s.to}</p>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
                  {([['Dias', s.days], ['Ida', s.out], ['Volta', s.back]] as const).map(([k, v]) => v && (
                    <Fragment key={k}>
                      <dt className="text-muted">{k}</dt>
                      <dd>{v}</dd>
                    </Fragment>
                  ))}
                </dl>
                {s.info && <p className="mt-2 whitespace-pre-line">{s.info}</p>}
              </div>
            </div>
          ))}
        </div>
        {!!d?.services.length && <SectionTitle title="Serviços na feira" />}
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{d?.services.map((s, i) => (
          <div key={i} className="card p-4 [overflow-wrap:anywhere]">
            <h3 className="font-semibold text-ink-strong">{s.name}</h3>
            <p className="whitespace-pre-line text-sm">{s.text}</p>
          </div>
        ))}</div>
        <SectionTitle title="Local e horário" />
        <p className="text-sm">{FAIR.venue}, {FAIR.halls}<br />{FAIR.address}<br />{FAIR.hours}</p>
        <a href={FAIR.maps} target="_blank" rel="noreferrer" className="btn btn-outline mt-4">Como chegar</a>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ notícias */
export function News() {
  useTitle('Notícias');
  const q = usePosts();
  return (
    <>
      <PageHeader title="Notícias" />
      <div className="page grid gap-7 md:grid-cols-2 lg:grid-cols-3">
        <Pending q={q} />
        {q.data?.map((n) => (
          <Link key={n.id} to={`/noticias/${n.id}`} className="tap block">
            {n.image && <span className="mb-3 block aspect-[16/10] overflow-hidden rounded-xl"><Photo src={mediaUrl(n.image.src)} alt="" /></span>}
            <span className="text-[13px] text-muted">{fmtDate(n.date)}</span>
            <h2 className="h2">{n.title}</h2>
          </Link>
        ))}
      </div>
    </>
  );
}
export function NewsPage() {
  const q = usePost(Number(useParams().id));
  const n = q.data;
  useTitle(n?.title ?? 'Notícia');
  const html = useMemo(() => {
    if (!n?.content) return '';
    const clean = DOMPurify.sanitize(n.content, { ADD_TAGS: ['iframe'], ADD_ATTR: ['allowfullscreen'], FORBID_ATTR: ['style', 'class', 'width', 'height'], FORBID_TAGS: ['style', 'form', 'input'] });
    const doc = new DOMParser().parseFromString(clean, 'text/html');
    // só vídeos do YouTube/Vimeo podem ser incorporados
    doc.querySelectorAll('iframe').forEach((f) => /^https:\/\/(www\.)?(youtube(-nocookie)?\.com|player\.vimeo\.com)\//.test(f.src) || f.remove());
    doc.querySelectorAll('img').forEach((i) => {
      i.src = mediaUrl(i.getAttribute('src'));
      i.removeAttribute('srcset');
      i.loading = 'lazy';
    });
    doc.querySelectorAll('a').forEach((a) => {
      const h = a.getAttribute('href') ?? '';
      if (h.startsWith('/')) a.href = `https://feninjer.com.br${h}`;
      a.target = '_blank';
      a.rel = 'noreferrer';
    });
    return doc.body.innerHTML;
  }, [n?.content]);
  return (
    <>
      <PageHeader title="Notícia" back="/noticias" />
      <Pending q={q} />
      {n === null && <div className="page"><Empty title="Notícia não encontrada" /></div>}
      {n && (
        <article>
          <div className="page page-narrow">
            {n.image && <img src={mediaUrl(n.image.src)} alt={n.image.alt} className="mb-5 aspect-[16/10] w-full rounded-xl object-cover" />}
            <p className="text-[13px] text-muted">{fmtDate(n.date)}</p>
            <h1 className="mb-5 font-display text-[28px] leading-tight text-ink-strong">{n.title}</h1>
            <div className="rich" dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        </article>
      )}
    </>
  );
}

/* ------------------------------------------------------------ notificações e em construção */
export function Notices() {
  useTitle('Notificações');
  const { home, ready } = useHome();
  const real = home.notices.length > 0;
  const last = home.notices[0]?.at;
  useEffect(() => {
    if (last) markSeen(last);
  }, [last]);
  return (
    <>
      <PageHeader title="Notificações" />
      <div className="page page-narrow">
        {ready && !real && <Sample>Os comunicados da organização vão aparecer aqui. Os avisos no celular entram na versão final para Android e iOS.</Sample>}
        {ready && (real ? home.notices : SAMPLE_NOTICES).map((n) => {
          const href = safeHref(n.href);
          return (
            <div key={n.id} className="row items-start">
              <Bell size={20} className="mt-0.5 shrink-0 text-muted" />
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <h2 className="font-semibold text-ink-strong">{n.title}</h2>
                <p className="whitespace-pre-line text-sm">{n.text}</p>
                {n.at && <p className="text-[13px] text-muted">{fmtDate(n.at)}</p>}
                {href && (href.startsWith('/') ? <Link to={href} className="link">Abrir</Link> : <a href={href} target="_blank" rel="noreferrer" className="link">Abrir</a>)}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
export function SoonPage() {
  const s = SOON[useParams().key as Soon];
  useTitle(s?.title ?? 'Em construção');
  return (
    <>
      <PageHeader title={s?.title ?? 'Em construção'} />
      <div className={cx('page flex min-h-[60dvh] flex-col justify-center')}>
        <Hammer size={34} strokeWidth={1.7} className="text-brand-ink" />
        <h1 className="h1 mt-4">Em construção</h1>
        <p className="mt-1 max-w-[34ch]">{s?.text ?? 'Este recurso ainda está sendo preparado.'}</p>
        <Link to="/" className="btn btn-outline mt-5 self-start">Voltar ao início</Link>
      </div>
    </>
  );
}
