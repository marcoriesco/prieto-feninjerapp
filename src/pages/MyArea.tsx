import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Bell, CalendarDays, ChevronRight, ClipboardList, Heart, IdCard, Languages, LogOut, MessageSquareText, Radio, Store, User } from 'lucide-react';
import { ExhibitorCard, ProductGrid } from '../components/cards';
import { Gate } from '../components/Gate';
import { Chips, Empty, Loading, PageHeader, Pending, SectionTitle, Status, useTitle } from '../components/ui';
import { useApp } from '../lib/app';
import { useAuth } from '../lib/auth';
import { fmtDate, fmtDateTime } from '../lib/format';
import { updateRow, useExhibitors, useFavorites, useLists, useMeetings, useProducts, useQuotes } from '../lib/queries';
import { db, errorText } from '../lib/supabase';
import type { MeetingStatus } from '../lib/types';
import { BuyerForm } from './Auth';

const ITEMS = [
  { to: '/minha-area/orcamentos', label: 'Orçamentos enviados', icon: ClipboardList },
  { to: '/minha-area/reunioes', label: 'Reuniões', icon: CalendarDays },
  { to: '/minha-area/favoritos', label: 'Favoritos e listas', icon: Heart },
  { to: '/minha-area/dados', label: 'Meus dados', icon: User },
];
const MORE = [
  { to: '/notificacoes', label: 'Notificações', icon: Bell },
  { to: '/em-construcao/cracha', label: 'Crachá digital', icon: IdCard },
  { to: '/em-construcao/pesquisas', label: 'Pesquisas', icon: MessageSquareText },
  { to: '/em-construcao/lives', label: 'Transmissões', icon: Radio },
  { to: '/em-construcao/idiomas', label: 'Idiomas', icon: Languages },
];
const Menu = ({ items }: { items: typeof ITEMS }) => (
  <>
    {items.map(({ to, label, icon: Icon }) => (
      <Link key={to} to={to} className="row tap font-semibold text-ink-strong">
        <Icon size={21} className="text-muted" />
        <span className="flex-1">{label}</span>
        {to.startsWith('/em-construcao') && <span className="tag">Em construção</span>}
        <ChevronRight size={18} className="text-muted" />
      </Link>
    ))}
  </>
);

export function MyArea() {
  useTitle('Minha área');
  const { ready, user, buyer, member, signOut } = useAuth();
  if (!ready) return <Loading />;
  return (
    <div className="page page-narrow">
      <h1 className="h1">{buyer ? buyer.name : 'Minha área'}</h1>
      {buyer && (
        <div className="mb-4 mt-1 flex flex-wrap items-center gap-2">
          <span className="[overflow-wrap:anywhere]">{buyer.company}</span>
          <Status s={buyer.status} />
        </div>
      )}
      {!user && (
        <div className="mt-2">
          <p className="mb-4">Entre para pedir orçamentos, agendar reuniões e guardar favoritos.</p>
          <div className="mb-6 flex gap-2">
            <Link to="/entrar" className="btn btn-primary">Entrar</Link>
            <Link to="/cadastro" className="btn btn-outline">Fazer cadastro</Link>
          </div>
        </div>
      )}
      {member && (
        <Link to="/painel" className="btn btn-primary my-4 w-full"><Store size={18} /> Painel da empresa</Link>
      )}
      {user && !buyer && !member && <div className="my-4"><Gate>{null}</Gate></div>}
      {buyer && <Menu items={ITEMS} />}
      <SectionTitle title="Mais" />
      <Menu items={MORE} />
      {user && (
        <button className="btn btn-ghost mt-4 -ml-3" onClick={signOut}><LogOut size={18} /> Sair</button>
      )}
    </div>
  );
}

export function MyData() {
  useTitle('Meus dados');
  const { ready, user } = useAuth();
  return (
    <>
      <PageHeader title="Meus dados" back="/minha-area" />
      <div className="page page-narrow">
        {ready ? <BuyerForm key={user?.id} /> : <Loading />}
        <Link to="/nova-senha" className="link mt-3">Mudar senha</Link>
      </div>
    </>
  );
}

export function Favorites() {
  useTitle('Favoritos');
  const [tab, setTab] = useState<'empresas' | 'produtos' | 'listas'>('empresas');
  const ex = useExhibitors();
  const favE = useFavorites('exhibitor');
  return (
    <>
      <PageHeader title="Favoritos e listas" back="/minha-area" />
      <div className="page">
        <Chips label="Tipo" value={tab} onChange={setTab} options={[{ id: 'empresas', label: 'Empresas' }, { id: 'produtos', label: 'Produtos' }, { id: 'listas', label: 'Listas' }]} />
        <div className="mt-4">
          {tab === 'empresas' && (
            <>
              <Pending q={ex} />
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{ex.data?.filter((e) => favE.has(e.id)).map((e) => <ExhibitorCard key={e.id} e={e} />)}</div>
              {ex.data && !favE.loading && !favE.ids.length && <Empty title="Nenhuma empresa favorita" text="Toque no coração no perfil de um expositor."><Link className="btn btn-dark btn-sm" to="/expositores">Ver expositores</Link></Empty>}
            </>
          )}
          {tab === 'produtos' && <Gate><FavProducts /></Gate>}
          {tab === 'listas' && <Gate><Lists /></Gate>}
        </div>
      </div>
    </>
  );
}
function FavProducts() {
  const q = useProducts();
  const fav = useFavorites('product');
  const list = q.data?.filter((p) => fav.has(p.id)) ?? [];
  if (!q.data) return <Pending q={q} />;
  return list.length ? <ProductGrid list={list} /> : <Empty title="Nenhum produto favorito" text="Toque no coração de um produto para guardar aqui."><Link className="btn btn-dark btn-sm" to="/produtos">Ver produtos</Link></Empty>;
}
function Lists() {
  const q = useLists();
  if (!q.data) return <Pending q={q} />;
  if (!q.data.length) return <Empty title="Nenhuma lista" text="Abra um produto e toque em “Salvar em uma lista” para criar a primeira." />;
  return (
    <>
      {q.data.map((l) => (
        <Link key={l.id} to={`/minha-area/listas/${l.id}`} className="row tap">
          <span className="min-w-0 flex-1 font-semibold text-ink-strong [overflow-wrap:anywhere]">{l.name}</span>
          <span className="text-sm text-muted">{l.items.length} {l.items.length === 1 ? 'produto' : 'produtos'}</span>
          <ChevronRight size={18} className="text-muted" />
        </Link>
      ))}
    </>
  );
}
export function ListPage() {
  const id = Number(useParams().id);
  const lists = useLists();
  const products = useProducts();
  const nav = useNavigate();
  const qc = useQueryClient();
  const { notify } = useApp();
  const [sure, setSure] = useState(false);
  const l = lists.data?.find((x) => x.id === id);
  useTitle(l?.name ?? 'Lista');
  const items = products.data?.filter((p) => l?.items.some((i) => i.product_id === p.id)) ?? [];
  return (
    <>
      <PageHeader title={l?.name ?? 'Lista'} back="/minha-area/favoritos" />
      <div className="page">
        <Gate>
          {!lists.data || !products.data ? <Pending q={lists.data ? products : lists} /> : !l ? <Empty title="Lista não encontrada" /> : (
            <>
              {items.length ? <ProductGrid list={items} /> : <Empty title="Lista vazia" text="Adicione produtos pela página de cada um." />}
              <button
                className="btn btn-danger mt-8 -ml-3"
                onClick={async () => {
                  if (!sure) return setSure(true);
                  const r = await db.from('buyer_lists').delete().eq('id', id);
                  if (r.error) return notify(errorText(r.error));
                  await qc.invalidateQueries({ queryKey: ['lists'] });
                  nav('/minha-area/favoritos', { replace: true });
                }}
              >
                {sure ? 'Toque de novo para excluir a lista' : 'Excluir lista'}
              </button>
            </>
          )}
        </Gate>
      </div>
    </>
  );
}

export function MyQuotes() {
  useTitle('Orçamentos enviados');
  const { user } = useAuth();
  const q = useQuotes(user ? { buyer: user.id } : null);
  return (
    <>
      <PageHeader title="Orçamentos enviados" back="/minha-area" />
      <div className="page page-narrow flex flex-col gap-4">
        <Pending q={q} />
        {q.data?.map((o) => (
          <article key={o.id} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="h2 [overflow-wrap:anywhere]">{o.exhibitors?.name}</h2>
                <p className="text-[13px] text-muted">Nº {o.id}, {fmtDate(o.created_at)}</p>
              </div>
              <Status s={o.status} />
            </div>
            <ul className="mt-3 text-sm">
              {o.quote_items.map((i) => <li key={i.id} className="flex justify-between gap-3 py-1"><span className="min-w-0 [overflow-wrap:anywhere]">{i.product_name}</span><strong className="tabular-nums">{i.qty}</strong></li>)}
            </ul>
            {o.notes && <p className="mt-2 whitespace-pre-line text-sm text-muted [overflow-wrap:anywhere]">{o.notes}</p>}
            {o.reply && <div className="mt-3 rounded-xl bg-surface p-3 text-sm"><strong className="text-ink-strong">Resposta da empresa</strong><p className="whitespace-pre-line [overflow-wrap:anywhere]">{o.reply}</p></div>}
          </article>
        ))}
        {q.data && !q.data.length && <Empty title="Nenhum orçamento enviado"><Link to="/produtos" className="btn btn-dark btn-sm">Ver produtos</Link></Empty>}
      </div>
    </>
  );
}

export function MyMeetings() {
  useTitle('Reuniões');
  const { user } = useAuth();
  const q = useMeetings(user ? { buyer: user.id } : null);
  const qc = useQueryClient();
  const { notify } = useApp();
  const set = async (id: number, status: MeetingStatus) => {
    try {
      await updateRow('meetings', 'id', id, { status });
      notify(status === 'aceita' ? 'Reunião confirmada' : 'Reunião cancelada');
    } catch (e) {
      notify(errorText(e));
    }
    qc.invalidateQueries({ queryKey: ['meetings'] });
  };
  return (
    <>
      <PageHeader title="Reuniões" back="/minha-area" />
      <div className="page page-narrow flex flex-col gap-4">
        <Pending q={q} />
        {q.data?.map((m) => (
          <article key={m.id} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="h2 first-letter:uppercase">{fmtDateTime(m.starts_at)}</h2>
              <Status s={m.status} />
            </div>
            <p className="mt-1 text-sm">{m.exhibitors?.name}, {m.duration_min} minutos{m.exhibitors?.stand ? `, estande ${m.exhibitors.stand}` : ''}</p>
            {m.message && <p className="mt-2 text-sm text-muted [overflow-wrap:anywhere]">{m.message}</p>}
            {m.response && <p className="mt-3 rounded-xl bg-surface p-3 text-sm [overflow-wrap:anywhere]">{m.response}</p>}
            {['solicitada', 'reagendada', 'aceita'].includes(m.status) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {m.status === 'reagendada' && <button className="btn btn-dark btn-sm" onClick={() => set(m.id, 'aceita')}>Aceitar novo horário</button>}
                <button className="btn btn-danger btn-sm" onClick={() => set(m.id, 'cancelada')}>Cancelar reunião</button>
              </div>
            )}
          </article>
        ))}
        {q.data && !q.data.length && <Empty title="Nenhuma reunião" text="Abra o perfil de um expositor e toque em “Agendar reunião”."><Link to="/expositores" className="btn btn-dark btn-sm">Ver expositores</Link></Empty>}
      </div>
    </>
  );
}
