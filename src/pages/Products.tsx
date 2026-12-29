import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ClipboardList, ListPlus, Play } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Photo, ProductGrid } from '../components/cards';
import { Gate } from '../components/Gate';
import { Chips, cx, Empty, FavButton, PageHeader, Pending, Sheet, Stepper, useTitle } from '../components/ui';
import { useApp } from '../lib/app';
import { norm } from '../lib/format';
import { useExhibitors, useFavorites, useLists, useProductCategories, useProducts } from '../lib/queries';
import { db, errorText } from '../lib/supabase';
import { SearchBox } from './Exhibitors';

export function Products() {
  useTitle('Produtos');
  return (
    <>
      <PageHeader title="Produtos" />
      <div className="page">
        <Gate>
          <Catalog />
        </Gate>
      </div>
    </>
  );
}

function Catalog() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const cat = params.get('categoria') ?? 'todas';
  const launch = params.get('lancamentos') === '1';
  const query = useProducts();
  const cats = useProductCategories();
  const set = (k: string, v: string) =>
    setParams((p) => {
      if (v) p.set(k, v);
      else p.delete(k);
      return p;
    }, { replace: true });
  const term = norm(q.trim());
  const used = new Set(query.data?.map((p) => p.category_id));
  const list = (query.data ?? []).filter(
    (p) => (!launch || p.is_launch) && (cat === 'todas' || String(p.category_id) === cat) && (!term || norm(`${p.name} ${p.ref} ${p.exhibitor} ${p.category} ${p.subcategory} ${p.collection} ${p.specs}`).includes(term)),
  );
  return (
    <>
      <SearchBox value={q} onChange={(v) => set('q', v)} placeholder="Buscar produto, coleção ou empresa" />
      <div className="mt-3 flex flex-col gap-1">
        <Chips label="Tipo" value={launch ? 'l' : 't'} onChange={(v) => set('lancamentos', v === 'l' ? '1' : '')} options={[{ id: 't', label: 'Todos' }, { id: 'l', label: 'Lançamentos' }]} />
        <Chips label="Categoria" value={cat} onChange={(v) => set('categoria', v === 'todas' ? '' : v)} options={[{ id: 'todas', label: 'Todas as categorias' }, ...(cats.data ?? []).filter((c) => used.has(c.id)).map((c) => ({ id: String(c.id), label: c.name }))]} />
      </div>
      <Pending q={query} />
      {query.data && (
        <>
          <p className="my-3 text-[13px] text-muted" aria-live="polite">{list.length} {list.length === 1 ? 'produto' : 'produtos'}</p>
          {list.length ? <ProductGrid list={list} /> : <Empty title="Nenhum produto encontrado" text="Mude a busca ou os filtros."><button className="btn btn-outline btn-sm" onClick={() => setParams({}, { replace: true })}>Limpar filtros</button></Empty>}
        </>
      )}
    </>
  );
}

export function ProductPage() {
  return (
    <>
      <PageHeader title="Produto" back="/produtos" />
      <Gate>
        <Detail />
      </Gate>
    </>
  );
}

function Detail() {
  const id = Number(useParams().id);
  const query = useProducts();
  const p = query.data?.find((x) => x.id === id);
  const plan = useExhibitors().data?.find((e) => e.id === p?.exhibitor_id)?.plan;
  useTitle(p?.name ?? 'Produto');
  const { cart, addToCart, notify } = useApp();
  const fav = useFavorites('product');
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [lists, setLists] = useState(false);
  if (!p) return <div className="page">{query.data ? <Empty title="Produto indisponível" text="Ele pode ter sido retirado do catálogo."><Link className="btn btn-dark btn-sm" to="/produtos">Ver produtos</Link></Empty> : <Pending q={query} />}</div>;
  const inCart = cart.find((c) => c.product_id === p.id);
  const facts = [['Referência', p.ref], ['Categoria', [p.category, p.subcategory].filter(Boolean).join(', ')], ['Coleção', p.collection], ['Características', p.specs]].filter(([, v]) => v);

  return (
    <div className="mx-auto max-w-3xl lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-start lg:px-10 lg:pt-4">
      <div>
      <div className="relative aspect-square overflow-hidden bg-surface lg:rounded-xl">
        <Photo src={p.urls[img] ?? p.urls[0]} alt={p.name} />
        <FavButton on={fav.has(p.id)} onClick={() => fav.toggle(p.id)} name={p.name} className="absolute right-3 top-3 bg-white" />
      </div>
      {p.urls.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pt-3">
          {p.urls.map((u, i) => (
            <button key={u} onClick={() => setImg(i)} aria-label={`Foto ${i + 1}`} aria-pressed={i === img} className={cx('size-16 shrink-0 overflow-hidden rounded-xl border-2', i === img ? 'border-brand' : 'border-transparent')}>
              <Photo src={u} alt="" />
            </button>
          ))}
        </div>
      )}
      </div>
      <div className="page lg:py-0 lg:pr-0">
        <div className="mb-2 flex gap-1.5">
          {p.is_launch && <span className="tag bg-ink-strong text-white">Lançamento</span>}
          {p.is_demo && <span className="tag">Exemplo</span>}
        </div>
        <h1 className="h1 [overflow-wrap:anywhere]">{p.name}</h1>
        <Link to={`/expositores/${p.exhibitor_id}`} className="link">{p.exhibitor}</Link>
        {p.description && <p className="mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{p.description}</p>}
        <dl className="mt-4">
          {facts.map(([k, v]) => (
            <div key={k} className="flex gap-4 border-b border-line py-2.5 text-sm">
              <dt className="w-32 shrink-0 text-muted">{k}</dt>
              <dd className="min-w-0 whitespace-pre-line font-semibold text-ink-strong [overflow-wrap:anywhere]">{v}</dd>
            </div>
          ))}
        </dl>
        {plan?.quotes && (
          <div className="mt-6 flex gap-3">
            <Stepper value={qty} onChange={setQty} label={p.name} />
            <button className="btn btn-primary min-w-0 flex-1 px-3" onClick={() => (addToCart(p, qty), setQty(1), notify('Adicionado ao orçamento', '/orcamento', 'Ver orçamento'))}>
              <ClipboardList size={18} className="shrink-0" /> {inCart ? 'Adicionar mais' : 'Pedir orçamento'}
            </button>
          </div>
        )}
        {inCart && <p className="mt-2 text-[13px]">Você já separou {inCart.qty} {inCart.qty === 1 ? 'unidade' : 'unidades'} para o orçamento.</p>}
        <button className="btn btn-outline mt-3 w-full" onClick={() => setLists(true)}><ListPlus size={18} /> Salvar em uma lista</button>
        {p.video_url && <a className="btn btn-outline mt-3 w-full" href={p.video_url} target="_blank" rel="noreferrer"><Play size={18} /> Ver vídeo</a>}
      </div>
      {lists && <ListsSheet productId={p.id} onClose={() => setLists(false)} />}
    </div>
  );
}

function ListsSheet({ productId, onClose }: { productId: number; onClose: () => void }) {
  const query = useLists();
  const qc = useQueryClient();
  const { notify } = useApp();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => PromiseLike<{ error: unknown }>) => {
    setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) notify(errorText(error));
    await qc.invalidateQueries({ queryKey: ['lists'] });
    return !error;
  };
  return (
    <Sheet open onClose={onClose} title="Salvar em uma lista">
      <Pending q={query} />
      {query.data?.map((l) => {
        const on = l.items.some((i) => i.product_id === productId);
        return (
          <label key={l.id} className="row">
            <input type="checkbox" className="size-5 accent-brand-ink" checked={on} disabled={busy} onChange={() => run(() => (on ? db.from('buyer_list_products').delete().eq('list_id', l.id).eq('product_id', productId) : db.from('buyer_list_products').insert({ list_id: l.id, product_id: productId })))} />
            <span className="min-w-0 flex-1 font-semibold [overflow-wrap:anywhere]">{l.name}</span>
            <span className="text-[13px] text-muted">{l.items.length}</span>
          </label>
        );
      })}
      <form
        className="mt-4 flex items-end gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return;
          const ok = await run(async () => {
            const r = await db.from('buyer_lists').insert({ name: name.trim() }).select('id').single();
            return r.error ? r : db.from('buyer_list_products').insert({ list_id: r.data.id, product_id: productId });
          });
          if (ok) setName('');
        }}
      >
        <label className="field flex-1">
          <span>Nova lista</span>
          <input className="input" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Dia das Mães" />
        </label>
        <button className="btn btn-dark" disabled={busy || !name.trim()}>Criar</button>
      </form>
    </Sheet>
  );
}
