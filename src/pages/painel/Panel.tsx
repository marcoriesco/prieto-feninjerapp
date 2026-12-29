import { FormEvent, ReactNode, useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Photo } from '../../components/cards';
import { toIso, WhenFields } from '../../components/MeetingSheet';
import { cx, Empty, Loading, Logo, Pending, Sheet, Status, useTitle } from '../../components/ui';
import { DAYS } from '../../data/fair';
import { useApp } from '../../lib/app';
import { useAuth } from '../../lib/auth';
import { fmtDateTime, maskCnpj, maskPhone, waLink } from '../../lib/format';
import { shrink } from '../../lib/image';
import { updateRow, useExhibitors, useMeetings, useMyProducts, useProductCategories, useQuotes } from '../../lib/queries';
import { db, errorText } from '../../lib/supabase';
import type { Exhibitor, Meeting, MeetingStatus, Product, Quote } from '../../lib/types';
import { Field } from '../Auth';

const TABS = [['', 'Resumo'], ['perfil', 'Perfil'], ['produtos', 'Produtos'], ['orcamentos', 'Orçamentos'], ['reunioes', 'Reuniões']] as const;

export default function Panel() {
  const { member, ready } = useAuth();
  const q = useExhibitors();
  useTitle('Painel da empresa');
  if (!ready) return <Loading />;
  if (!member) return <Navigate to="/minha-area" replace />;
  const e = q.data?.find((x) => x.id === member.exhibitor_id);
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-line bg-white pt-safe">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex h-14 items-center justify-between gap-3">
            <Logo />
            <Link to="/" className="link">Ver aplicativo</Link>
          </div>
          <nav aria-label="Painel" className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4">
            {TABS.map(([to, label]) => (
              <NavLink key={to} to={`/painel${to ? `/${to}` : ''}`} end={!to} className={({ isActive }) => cx('flex min-h-11 shrink-0 items-center border-b-2 text-sm font-semibold', isActive ? 'border-brand text-ink-strong' : 'border-transparent text-muted')}>{label}</NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">
        {!q.data ? <Pending q={q} /> : !e ? <Empty title="Empresa inativa" text="Fale com a organização da feira." /> : (
          <Routes>
            <Route index element={<Summary e={e} />} />
            <Route path="perfil" element={<ProfileForm e={e} />} />
            <Route path="produtos" element={e.plan.catalog ? <ProductsAdmin e={e} /> : <Upgrade what="O catálogo de produtos" />} />
            <Route path="orcamentos" element={e.plan.quotes ? <Quotes e={e} /> : <Upgrade what="O recebimento de orçamentos" />} />
            <Route path="reunioes" element={e.plan.meetings ? <Meetings e={e} /> : <Upgrade what="O agendamento de reuniões" />} />
          </Routes>
        )}
      </main>
    </div>
  );
}
const Upgrade = ({ what }: { what: string }) => <Empty title="Não incluído no plano Básico" text={`${what} faz parte dos planos Pro e Avançado. Fale com a organização da feira para mudar de plano.`} />;

function Summary({ e }: { e: Exhibitor }) {
  const products = useMyProducts(e.id);
  const quotes = useQuotes({ exhibitor: e.id });
  const meetings = useMeetings({ exhibitor: e.id });
  const n = (v?: number) => v ?? '…';
  const stats: [string, ReactNode, string][] = [
    ['Produtos ativos', <>{n(products.data?.filter((p) => p.active).length)}<span className="text-base text-muted"> de {e.plan.product_limit}</span></>, 'produtos'],
    ['Orçamentos recebidos', n(quotes.data?.length), 'orcamentos'],
    ['Aguardando sua resposta', n(quotes.data?.filter((q) => q.status === 'enviada' || q.status === 'em_analise').length), 'orcamentos'],
    ['Reuniões confirmadas', n(meetings.data?.filter((m) => m.status === 'aceita').length), 'reunioes'],
  ];
  return (
    <>
      <h1 className="h1 [overflow-wrap:anywhere]">{e.name}</h1>
      <p className="mt-1">Plano {e.plan.name}{e.stand ? `, estande ${e.stand}` : ', estande a definir'}</p>
      {!e.profile?.description && (
        <div className="mt-5"><Empty title="Complete o perfil da empresa" text="Compradores veem sua apresentação, logo e contatos."><Link to="perfil" className="btn btn-primary btn-sm">Editar perfil</Link></Empty></div>
      )}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([label, value, to]) => (
          <Link key={label} to={to} className="card tap p-4">
            <strong className="block text-2xl tabular-nums text-ink-strong">{value}</strong>
            <span className="text-sm">{label}</span>
          </Link>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted">Visualizações, cliques e contatos lidos por QR Code estão em construção.</p>
    </>
  );
}

async function upload(bucket: string, exhibitorId: number, file: File, max?: number) {
  const { blob, ext } = await shrink(file, max);
  const path = `${exhibitorId}/${crypto.randomUUID()}.${ext}`;
  const r = await db.storage.from(bucket).upload(path, blob, { contentType: blob.type });
  if (r.error) throw r.error;
  return path;
}

const PROFILE = ['city', 'website', 'instagram', 'video_url', 'phone', 'whatsapp', 'email'] as const;
function ProfileForm({ e }: { e: Exhibitor }) {
  const p = e.profile;
  const [f, setF] = useState(() => ({ description: p?.description ?? '', ...(Object.fromEntries(PROFILE.map((k) => [k, p?.[k] ?? ''])) as Record<(typeof PROFILE)[number], string>) }));
  const [media, setMedia] = useState({ logo_url: p?.logo_url ?? null, cover_url: p?.cover_url ?? null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { notify } = useApp();
  const qc = useQueryClient();
  const inp = (k: (typeof PROFILE)[number], label: string, extra: object = {}) => <Field label={label} value={f[k]} onChange={(ev) => setF({ ...f, [k]: ev.target.value })} {...extra} />;

  const pick = async (k: 'logo_url' | 'cover_url', file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const path = await upload('exhibitor-media', e.id, file, k === 'logo_url' ? 500 : 1600);
      setMedia((m) => ({ ...m, [k]: db.storage.from('exhibitor-media').getPublicUrl(path).data.publicUrl }));
    } catch {
      setError('Não foi possível enviar a imagem. Use JPG, PNG ou WebP.');
    }
    setBusy(false);
  };
  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setError('');
    const url = (v: string) => (v.trim() ? (/^https?:\/\//i.test(v.trim()) ? v.trim() : `https://${v.trim()}`) : null);
    const insta = f.instagram.trim().replace(/^@/, '');
    setBusy(true);
    const r = await db.from('exhibitor_profiles').upsert({
      exhibitor_id: e.id, description: f.description.trim(), city: f.city.trim(), ...media, website: url(f.website), video_url: url(f.video_url),
      instagram: insta && !/[./]/.test(insta) ? `https://instagram.com/${insta}` : url(insta), phone: f.phone || null, whatsapp: f.whatsapp || null, email: f.email.trim() || null, updated_at: new Date().toISOString(),
    });
    setBusy(false);
    if (r.error) return setError(errorText(r.error));
    qc.invalidateQueries({ queryKey: ['exhibitors'] });
    notify('Perfil salvo');
  };
  const file = (k: 'logo_url' | 'cover_url', label: string, box: string) => (
    <div>
      <p className="mb-1.5 text-[13px] font-semibold">{label}</p>
      <label className={cx('relative grid cursor-pointer place-items-center overflow-hidden rounded-xl border border-dashed border-[#d3ccc0] bg-surface text-sm focus-within:ring-2 focus-within:ring-brand', box)}>
        {media[k] ? <img src={media[k]!} alt="" className="size-full object-contain" /> : <ImagePlus size={24} className="text-muted" />}
        <input type="file" accept="image/*" className="sr-only" aria-label={`Escolher ${label.toLowerCase()}`} onChange={(ev) => pick(k, ev.target.files?.[0])} />
      </label>
    </div>
  );
  return (
    <form onSubmit={submit} className="flex max-w-2xl flex-col gap-4">
      <h1 className="h1">Perfil da empresa</h1>
      <p className="text-sm text-muted">Nome, segmentos, plano e estande são alterados pela organização.</p>
      <div className="flex flex-wrap gap-4">{file('logo_url', 'Logo', 'size-28')}{file('cover_url', 'Imagem de capa', 'h-28 w-56')}</div>
      <label className="field"><span>Apresentação</span><textarea className="input min-h-36" maxLength={3000} value={f.description} onChange={(ev) => setF({ ...f, description: ev.target.value })} /></label>
      <div className="grid gap-4 md:grid-cols-2">
        {inp('city', 'Cidade e estado', { maxLength: 120 })}
        {inp('email', 'E-mail comercial', { type: 'email' })}
        <Field label="Telefone" type="tel" value={f.phone} onChange={(ev) => setF({ ...f, phone: maskPhone(ev.target.value) })} />
        <Field label="WhatsApp" type="tel" value={f.whatsapp} onChange={(ev) => setF({ ...f, whatsapp: maskPhone(ev.target.value) })} />
        {inp('website', 'Site', { inputMode: 'url' })}
        {inp('instagram', 'Instagram', { placeholder: '@empresa' })}
        {e.plan.video && inp('video_url', 'Vídeo da empresa (link)', { inputMode: 'url' })}
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button className="btn btn-primary self-start" disabled={busy}>{busy ? 'Aguarde…' : 'Salvar perfil'}</button>
    </form>
  );
}

function ProductsAdmin({ e }: { e: Exhibitor }) {
  const q = useMyProducts(e.id);
  const [edit, setEdit] = useState<Product | 'novo' | null>(null);
  const active = q.data?.filter((p) => p.active).length ?? 0;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="h1">Produtos</h1><p className="text-sm">{active} de {e.plan.product_limit} ativos</p></div>
        <button className="btn btn-primary" onClick={() => setEdit('novo')}><Plus size={18} /> Novo produto</button>
      </div>
      <Pending q={q} />
      {q.data?.map((p) => (
        <div key={p.id} className="row">
          <span className="size-14 shrink-0 overflow-hidden rounded-xl"><Photo src={p.urls[0]} alt="" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink-strong [overflow-wrap:anywhere]">{p.name}</p>
            <p className="text-[13px] text-muted">{[p.ref, p.category, p.is_launch && 'Lançamento', p.is_demo && 'Exemplo'].filter(Boolean).join(', ')}</p>
          </div>
          {!p.active && <span className="tag">Inativo</span>}
          <button className="icon-btn" aria-label={`Editar ${p.name}`} onClick={() => setEdit(p)}><Pencil size={19} /></button>
        </div>
      ))}
      {q.data && !q.data.length && <Empty title="Nenhum produto cadastrado" text="Cadastre fotos, referência e características. Os produtos não têm preço: o comprador pede orçamento." />}
      {edit && <ProductSheet e={e} p={edit === 'novo' ? null : edit} onClose={() => setEdit(null)} />}
    </>
  );
}
function ProductSheet({ e, p, onClose }: { e: Exhibitor; p: Product | null; onClose: () => void }) {
  const cats = useProductCategories();
  const [f, setF] = useState({ name: p?.name ?? '', ref: p?.ref ?? '', category_id: String(p?.category_id ?? ''), subcategory: p?.subcategory ?? '', collection: p?.collection ?? '', description: p?.description ?? '', specs: p?.specs ?? '', video_url: p?.video_url ?? '', is_launch: p?.is_launch ?? false, active: p?.active ?? true });
  const [imgs, setImgs] = useState<{ path: string; url: string }[]>(() => p?.images.map((path, i) => ({ path, url: p.urls[i] ?? '' })) ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sure, setSure] = useState(false);
  const { notify } = useApp();
  const qc = useQueryClient();
  const done = (msg: string) => {
    qc.invalidateQueries({ queryKey: ['my-products'] });
    qc.invalidateQueries({ queryKey: ['products'] });
    notify(msg);
    onClose();
  };
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setError('');
    try {
      for (const file of [...files].slice(0, 8 - imgs.length)) {
        const path = await upload('product-images', e.id, file);
        setImgs((v) => [...v, { path, url: URL.createObjectURL(file) }]);
      }
    } catch {
      setError('Não foi possível enviar a foto. Use JPG, PNG ou WebP.');
    }
    setBusy(false);
  };
  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (f.video_url && !/^https?:\/\//i.test(f.video_url)) return setError('O link do vídeo precisa começar com https://');
    setBusy(true);
    setError('');
    const row = { ...f, name: f.name.trim(), category_id: Number(f.category_id) || null, video_url: f.video_url.trim() || null, images: imgs.map((i) => i.path) };
    const r = p ? await db.from('products').update(row).eq('id', p.id) : await db.from('products').insert({ ...row, exhibitor_id: e.id });
    setBusy(false);
    if (r.error) return setError(errorText(r.error));
    done('Produto salvo');
  };
  const remove = async () => {
    if (!sure) return setSure(true);
    const r = await db.from('products').delete().eq('id', p!.id);
    if (r.error) return setError(errorText(r.error));
    if (p!.images.length) await db.storage.from('product-images').remove(p!.images);
    done('Produto excluído');
  };
  const text = (k: 'name' | 'ref' | 'subcategory' | 'collection' | 'video_url', label: string, max: number, extra: object = {}) => <Field label={label} maxLength={max} value={f[k]} onChange={(ev) => setF({ ...f, [k]: ev.target.value })} {...extra} />;
  const check = (k: 'is_launch' | 'active', label: string) => (
    <label className="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" className="size-5 accent-brand-ink" checked={f[k]} onChange={(ev) => setF({ ...f, [k]: ev.target.checked })} />{label}</label>
  );
  return (
    <Sheet open onClose={onClose} title={p ? 'Editar produto' : 'Novo produto'}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <p className="mb-1.5 text-[13px] font-semibold">Fotos (até 8)</p>
          <div className="flex flex-wrap gap-2">
            {imgs.map((i, n) => (
              <div key={i.path} className="relative size-20 overflow-hidden rounded-xl">
                <Photo src={i.url} alt={`Foto ${n + 1}`} />
                <button type="button" aria-label={`Remover foto ${n + 1}`} className="absolute right-0 top-0 grid size-9 place-items-center rounded-bl-xl bg-white/90" onClick={() => setImgs(imgs.filter((x) => x !== i))}><X size={16} /></button>
              </div>
            ))}
            {imgs.length < 8 && (
              <label className="grid size-20 cursor-pointer place-items-center rounded-xl border border-dashed border-[#d3ccc0] bg-surface focus-within:ring-2 focus-within:ring-brand">
                <ImagePlus size={22} className="text-muted" />
                <input type="file" accept="image/*" multiple className="sr-only" aria-label="Adicionar fotos" onChange={(ev) => add(ev.target.files)} />
              </label>
            )}
          </div>
        </div>
        {text('name', 'Nome', 160, { required: true, minLength: 2 })}
        <div className="grid grid-cols-2 gap-3">
          {text('ref', 'Referência', 60)}
          <label className="field"><span>Categoria</span>
            <select className="input" required value={f.category_id} onChange={(ev) => setF({ ...f, category_id: ev.target.value })}><option value="">Escolha</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </label>
          {text('subcategory', 'Subcategoria', 80)}
          {text('collection', 'Coleção', 80)}
        </div>
        <label className="field"><span>Descrição</span><textarea className="input" maxLength={3000} value={f.description} onChange={(ev) => setF({ ...f, description: ev.target.value })} /></label>
        <label className="field"><span>Características técnicas</span><textarea className="input" maxLength={1000} value={f.specs} onChange={(ev) => setF({ ...f, specs: ev.target.value })} placeholder="Ex.: ouro 18k, 4,2 g, zircônia 5 mm" /></label>
        {text('video_url', 'Vídeo (link, opcional)', 500, { inputMode: 'url' })}
        <div>{check('is_launch', 'É lançamento')}{check('active', 'Ativo no catálogo')}</div>
        {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Aguarde…' : 'Salvar produto'}</button>
        {p && <button type="button" className="btn btn-danger" onClick={remove}><Trash2 size={18} /> {sure ? 'Toque de novo para excluir' : 'Excluir produto'}</button>}
      </form>
    </Sheet>
  );
}

const Contact = ({ x }: { x: { buyer_name: string; buyer_company: string; buyer_email: string; buyer_phone: string; buyer_cnpj?: string } }) => (
  <div className="text-sm">
    <p className="font-semibold text-ink-strong [overflow-wrap:anywhere]">{x.buyer_company}</p>
    <p>{x.buyer_name}{x.buyer_cnpj && `, CNPJ ${maskCnpj(x.buyer_cnpj)}`}</p>
    <p className="flex flex-wrap gap-x-4"><a className="link" href={`mailto:${x.buyer_email}`}>{x.buyer_email}</a>{x.buyer_phone && <a className="link" href={waLink(x.buyer_phone)} target="_blank" rel="noreferrer">{x.buyer_phone}</a>}</p>
  </div>
);
function Quotes({ e }: { e: Exhibitor }) {
  const q = useQuotes({ exhibitor: e.id });
  return (
    <>
      <h1 className="h1 mb-4">Orçamentos recebidos</h1>
      <Pending q={q} />
      <div className="grid items-start gap-4 md:grid-cols-2">{q.data?.map((o) => <QuoteCard key={o.id} o={o} />)}</div>
      {q.data && !q.data.length && <Empty title="Nenhum orçamento ainda" text="Os pedidos dos compradores aparecem aqui." />}
    </>
  );
}
function QuoteCard({ o }: { o: Quote }) {
  const [reply, setReply] = useState(o.reply);
  const [busy, setBusy] = useState(false);
  const { notify } = useApp();
  const qc = useQueryClient();
  const save = async (patch: Partial<Quote>, msg: string) => {
    setBusy(true);
    try {
      await updateRow('quote_requests', 'id', o.id, patch);
      notify(msg);
    } catch (err) {
      notify(errorText(err));
    }
    await qc.invalidateQueries({ queryKey: ['quotes'] });
    setBusy(false);
  };
  return (
    <article className="card p-4">
      <div className="mb-2 flex items-center justify-between gap-3"><p className="text-[13px] text-muted">Nº {o.id}, {fmtDateTime(o.created_at)}</p><Status s={o.status} /></div>
      <Contact x={o} />
      <ul className="my-3 border-y border-line py-2 text-sm">
        {o.quote_items.map((i) => <li key={i.id} className="flex justify-between gap-3 py-1"><span className="min-w-0 [overflow-wrap:anywhere]">{i.product_name}{i.product_ref && <span className="text-muted"> ({i.product_ref})</span>}</span><strong className="tabular-nums">{i.qty}</strong></li>)}
      </ul>
      {o.notes && <p className="mb-3 whitespace-pre-line text-sm [overflow-wrap:anywhere]">{o.notes}</p>}
      {o.status === 'encerrada' ? o.reply && <p className="whitespace-pre-line rounded-xl bg-surface p-3 text-sm">{o.reply}</p> : (
        <>
          <label className="field"><span>Resposta ao comprador</span><textarea className="input" maxLength={4000} value={reply} onChange={(ev) => setReply(ev.target.value)} /></label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-primary btn-sm" disabled={busy || !reply.trim() || reply.trim() === o.reply} onClick={() => save({ reply: reply.trim() }, 'Resposta enviada')}>{o.reply ? 'Atualizar resposta' : 'Responder'}</button>
            {o.status === 'enviada' && <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => save({ status: 'em_analise' }, 'Marcado como em análise')}>Em análise</button>}
            <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => save({ status: 'encerrada' }, 'Orçamento encerrado')}>Encerrar</button>
          </div>
        </>
      )}
    </article>
  );
}

function Meetings({ e }: { e: Exhibitor }) {
  const q = useMeetings({ exhibitor: e.id });
  const [move, setMove] = useState<Meeting | null>(null);
  const { notify } = useApp();
  const qc = useQueryClient();
  const save = async (id: number, patch: Partial<Meeting>, msg: string) => {
    try {
      await updateRow('meetings', 'id', id, patch);
      notify(msg);
    } catch (err) {
      notify(errorText(err));
    }
    qc.invalidateQueries({ queryKey: ['meetings'] });
  };
  const act = (m: Meeting, status: MeetingStatus, label: string, msg: string, cls: string) => <button className={cx('btn btn-sm', cls)} onClick={() => save(m.id, { status }, msg)}>{label}</button>;
  return (
    <>
      <h1 className="h1 mb-4">Reuniões</h1>
      <Pending q={q} />
      <div className="grid items-start gap-4 md:grid-cols-2">
        {q.data?.map((m) => (
          <article key={m.id} className="card p-4">
            <div className="mb-2 flex items-start justify-between gap-3"><h2 className="h2 first-letter:uppercase">{fmtDateTime(m.starts_at)}</h2><Status s={m.status} /></div>
            <Contact x={m} />
            <p className="text-sm text-muted">{m.duration_min} minutos</p>
            {m.message && <p className="mt-2 text-sm [overflow-wrap:anywhere]">{m.message}</p>}
            {['solicitada', 'reagendada', 'aceita'].includes(m.status) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {m.status === 'solicitada' && act(m, 'aceita', 'Aceitar', 'Reunião confirmada', 'btn-primary')}
                {m.status === 'aceita' && act(m, 'realizada', 'Marcar como realizada', 'Reunião concluída', 'btn-dark')}
                <button className="btn btn-outline btn-sm" onClick={() => setMove(m)}>Propor outro horário</button>
                {m.status === 'solicitada' ? act(m, 'recusada', 'Recusar', 'Reunião recusada', 'btn-danger') : act(m, 'cancelada', 'Cancelar', 'Reunião cancelada', 'btn-danger')}
              </div>
            )}
          </article>
        ))}
      </div>
      {q.data && !q.data.length && <Empty title="Nenhuma reunião ainda" text="Os pedidos dos compradores aparecem aqui." />}
      {move && <MoveSheet m={move} onClose={() => setMove(null)} onSave={(patch) => (save(move.id, patch, 'Novo horário enviado ao comprador'), setMove(null))} />}
    </>
  );
}
function MoveSheet({ m, onClose, onSave }: { m: Meeting; onClose: () => void; onSave: (p: Partial<Meeting>) => void }) {
  const [when, setWhen] = useState({ date: DAYS[0].date, time: '10:00', min: String(m.duration_min) });
  const [response, setResponse] = useState('');
  return (
    <Sheet open onClose={onClose} title="Propor outro horário">
      <form className="flex flex-col gap-4" onSubmit={(ev) => (ev.preventDefault(), onSave({ starts_at: toIso(when), duration_min: Number(when.min), response: response.trim() }))}>
        <WhenFields value={when} onChange={setWhen} />
        <label className="field"><span>Mensagem (opcional)</span><textarea className="input" maxLength={1000} value={response} onChange={(ev) => setResponse(ev.target.value)} /></label>
        <button className="btn btn-primary">Enviar proposta</button>
      </form>
    </Sheet>
  );
}
