import { FormEvent, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { DAYS } from '../data/fair';
import { useApp } from '../lib/app';
import { db, errorText } from '../lib/supabase';
import { Chips, Sheet } from './ui';

/** Dia, hora e duração dentro do horário da feira. */
export function WhenFields({ value, onChange }: { value: { date: string; time: string; min: string }; onChange: (v: { date: string; time: string; min: string }) => void }) {
  const last = value.date === '2027-02-18' ? 18 : 20;
  const times = Array.from({ length: (last - 10) * 2 }, (_, i) => `${10 + Math.floor(i / 2)}:${i % 2 ? '30' : '00'}`);
  return (
    <>
      <fieldset className="field">
        <span>Dia</span>
        <Chips wrap label="Dia" value={value.date} onChange={(date) => onChange({ ...value, date, time: date === '2027-02-18' && Number(value.time.slice(0, 2)) >= 18 ? '10:00' : value.time })} options={DAYS.map((d) => ({ id: d.date, label: d.label }))} />
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <label className="field">
          <span>Horário</span>
          <select className="input" value={value.time} onChange={(e) => onChange({ ...value, time: e.target.value })}>
            {times.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Duração</span>
          <select className="input" value={value.min} onChange={(e) => onChange({ ...value, min: e.target.value })}>
            {['15', '30', '45', '60'].map((t) => <option key={t} value={t}>{t} minutos</option>)}
          </select>
        </label>
      </div>
    </>
  );
}
export const toIso = (v: { date: string; time: string }) => new Date(`${v.date}T${v.time}:00-03:00`).toISOString();

export function MeetingSheet({ exhibitor, onClose }: { exhibitor: { id: number; name: string }; onClose: () => void }) {
  const [when, setWhen] = useState({ date: DAYS[0].date, time: '10:00', min: '30' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { notify } = useApp();
  const qc = useQueryClient();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await db.from('meetings').insert({ exhibitor_id: exhibitor.id, starts_at: toIso(when), duration_min: Number(when.min), message: message.trim() });
    setBusy(false);
    if (r.error) return setError(errorText(r.error, 'Não foi possível enviar o pedido. Confira a data e tente de novo.'));
    qc.invalidateQueries({ queryKey: ['meetings'] });
    notify('Pedido de reunião enviado', '/minha-area/reunioes', 'Ver agenda');
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={`Reunião com ${exhibitor.name}`}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <WhenFields value={when} onChange={setWhen} />
        <label className="field">
          <span>Assunto (opcional)</span>
          <textarea className="input" maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} />
        </label>
        <p className="text-[13px] text-muted">A reunião só fica confirmada depois que a empresa aceitar.</p>
        {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Enviando…' : 'Pedir reunião'}</button>
      </form>
    </Sheet>
  );
}
