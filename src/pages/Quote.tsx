import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Gate } from '../components/Gate';
import { Empty, PageHeader, Stepper, useTitle } from '../components/ui';
import { CartItem, useApp } from '../lib/app';
import { db, errorText } from '../lib/supabase';

export function QuotePage() {
  useTitle('Orçamento');
  return (
    <>
      <PageHeader title="Orçamento" right={<Link to="/minha-area/orcamentos" className="link px-3">Enviados</Link>} />
      <div className="page page-narrow">
        <Gate>
          <Groups />
        </Gate>
      </div>
    </>
  );
}

function Groups() {
  const { cart } = useApp();
  const ids = [...new Set(cart.map((c) => c.exhibitor_id))];
  if (!ids.length)
    return (
      <Empty title="Nenhum produto separado" text="Escolha produtos no catálogo e envie um pedido de orçamento para cada empresa. Nenhum pagamento é feito no aplicativo.">
        <Link to="/produtos" className="btn btn-primary btn-sm">Ver produtos</Link>
        <Link to="/minha-area/orcamentos" className="btn btn-outline btn-sm">Orçamentos enviados</Link>
      </Empty>
    );
  return (
    <>
      <p className="mb-5 text-sm">Cada empresa recebe um pedido separado, com seus dados de contato.</p>
      <div className="flex flex-col gap-10">
        {ids.map((id) => (
          <Group key={id} items={cart.filter((c) => c.exhibitor_id === id)} />
        ))}
      </div>
    </>
  );
}

function Group({ items }: { items: CartItem[] }) {
  const { setItem, removeItem, clearExhibitor, notify } = useApp();
  const qc = useQueryClient();
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { exhibitor, exhibitor_id } = items[0];

  const send = async () => {
    setBusy(true);
    setError('');
    const r = await db.rpc('send_quote', { p_exhibitor_id: exhibitor_id, p_notes: notes.trim(), p_items: items.map(({ product_id, qty, note }) => ({ product_id, qty, note })) });
    setBusy(false);
    if (r.error) return setError(r.error.code === '42501' ? 'Esta empresa ou um dos produtos não está mais disponível. Remova o item e tente de novo.' : errorText(r.error));
    qc.invalidateQueries({ queryKey: ['quotes'] });
    notify(`Orçamento nº ${r.data} enviado`, '/minha-area/orcamentos', 'Acompanhar');
    clearExhibitor(exhibitor_id);
  };
  return (
    <section aria-label={`Orçamento para ${exhibitor}`}>
      <h2 className="h2">{exhibitor}</h2>
      <ul>
        {items.map((i) => (
          <li key={i.product_id} className="border-b border-line py-3">
            <Link to={`/produtos/${i.product_id}`} className="font-semibold text-ink-strong [overflow-wrap:anywhere]">{i.name}</Link>
            {i.ref && <p className="text-[13px] text-muted">Ref. {i.ref}</p>}
            <div className="mt-2 flex items-center justify-between">
              <Stepper value={i.qty} label={i.name} onChange={(qty) => setItem(i.product_id, { qty })} />
              <button className="icon-btn text-red-700" aria-label={`Remover ${i.name}`} onClick={() => removeItem(i.product_id)}><Trash2 size={19} /></button>
            </div>
          </li>
        ))}
      </ul>
      <label className="field mt-4">
        <span>Observação (opcional)</span>
        <textarea className="input" maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex.: condições comerciais e prazo de entrega" />
      </label>
      {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{error}</p>}
      <button className="btn btn-primary mt-3 w-full" disabled={busy} onClick={send}>{busy ? 'Enviando…' : 'Enviar pedido de orçamento'}</button>
    </section>
  );
}
