import { FormEvent, InputHTMLAttributes, ReactNode, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { PageHeader, useTitle } from '../components/ui';
import { useApp } from '../lib/app';
import { useAuth } from '../lib/auth';
import { cnpjRaw, maskCnpj, maskPhone, validCnpj } from '../lib/format';
import { db, errorText } from '../lib/supabase';

export function Field({ label, error, hint, ...p }: { label: string; error?: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">
      <span>{label}</span>
      <input className="input" aria-invalid={!!error} {...p} />
      {error ? <small className="!text-red-700">{error}</small> : hint && <small>{hint}</small>}
    </label>
  );
}
const Err = ({ children }: { children: ReactNode }) => (children ? <p role="alert" className="text-sm font-semibold text-red-700">{children}</p> : null);

export function Login() {
  useTitle('Entrar');
  const { user, ready, member } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (user && ready) return <Navigate to={from ?? (member ? '/painel' : '/minha-area')} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await db.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (r.error) setError(r.error.code === 'email_not_confirmed' ? 'Confirme seu e-mail pelo link que enviamos e tente de novo.' : r.error.code === 'invalid_credentials' ? 'E-mail ou senha incorretos.' : errorText(r.error));
  };
  return (
    <>
      <PageHeader title="Entrar" right={<span />} />
      <form onSubmit={submit} className="page page-narrow flex flex-col gap-4">
        <h1 className="h1">Entre na sua conta</h1>
        <Field label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Senha" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <Err>{error}</Err>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        <Link to="/recuperar-senha" className="link self-start">Esqueci minha senha</Link>
        <p className="border-t border-line pt-4 text-sm">É lojista e ainda não tem conta?</p>
        <Link to="/cadastro" className="btn btn-outline">Fazer cadastro</Link>
        <p className="text-[13px] text-muted">Expositor: use o acesso criado pela organização da feira.</p>
      </form>
    </>
  );
}

const EMPTY = { name: '', company: '', cnpj: '', phone: '', city: '' };
type Form = typeof EMPTY;
function check(f: Form) {
  const e: Partial<Form> = {};
  if (f.name.trim().split(/\s+/).length < 2) e.name = 'Informe nome e sobrenome.';
  if (f.company.trim().length < 2) e.company = 'Informe o nome da empresa.';
  if (!validCnpj(f.cnpj)) e.cnpj = 'CNPJ inválido. Confira os números.';
  if (f.phone.replace(/\D/g, '').length < 10) e.phone = 'Informe o telefone com DDD.';
  return e;
}
const payload = (f: Form) => ({ name: f.name.trim(), company: f.company.trim(), cnpj: cnpjRaw(f.cnpj), phone: f.phone, city: f.city.trim() });
export function BuyerFields({ f, set, errors, lockCompany }: { f: Form; set: (f: Form) => void; errors: Partial<Form>; lockCompany?: boolean }) {
  return (
    <>
      <Field label="Nome completo" autoComplete="name" value={f.name} error={errors.name} onChange={(e) => set({ ...f, name: e.target.value })} />
      <Field label="Empresa" autoComplete="organization" disabled={lockCompany} value={f.company} error={errors.company} onChange={(e) => set({ ...f, company: e.target.value })} />
      <Field label="CNPJ" autoCapitalize="characters" placeholder="00.000.000/0000-00" disabled={lockCompany} value={maskCnpj(f.cnpj)} error={errors.cnpj} hint={lockCompany ? 'Para mudar empresa ou CNPJ, fale com a organização.' : undefined} onChange={(e) => set({ ...f, cnpj: maskCnpj(e.target.value) })} />
      <Field label="WhatsApp" type="tel" autoComplete="tel" placeholder="(00) 00000-0000" value={f.phone} error={errors.phone} onChange={(e) => set({ ...f, phone: maskPhone(e.target.value) })} />
      <Field label="Cidade e estado (opcional)" value={f.city} onChange={(e) => set({ ...f, city: e.target.value })} />
    </>
  );
}

export function Register() {
  useTitle('Cadastro');
  const { user, ready } = useAuth();
  const [f, setF] = useState(EMPTY);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Partial<Form> & { password?: string }>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  if (user && ready) return <Navigate to="/minha-area" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er = { ...check(f), ...(password.length < 8 ? { password: 'Use pelo menos 8 caracteres.' } : {}) };
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    setError('');
    const r = await db.auth.signUp({ email: email.trim(), password, options: { data: payload(f), emailRedirectTo: `${location.origin}/minha-area` } });
    setBusy(false);
    if (r.error) return setError(r.error.code === 'user_already_exists' ? 'Este e-mail já tem cadastro. Entre com sua senha.' : r.error.code === 'over_email_send_rate_limit' ? 'Muitos cadastros agora. Tente de novo em alguns minutos.' : errorText(r.error));
    if (!r.data.session) setSent(true);
  };
  if (sent)
    return (
      <>
        <PageHeader title="Cadastro" right={<span />} />
        <div className="page page-narrow">
          <h1 className="h1">Confirme seu e-mail</h1>
          <p className="mt-2">Se {email.trim()} ainda não tinha cadastro, enviamos um link para confirmar. Depois, entre com sua senha para a organização analisar sua empresa.</p>
          <Link to="/entrar" className="btn btn-primary mt-5">Entrar</Link>
        </div>
      </>
    );
  return (
    <>
      <PageHeader title="Cadastro" right={<span />} />
      <form onSubmit={submit} noValidate className="page page-narrow flex flex-col gap-4">
        <div>
          <h1 className="h1">Cadastro de comprador</h1>
          <p className="mt-1 text-sm">Para lojistas e compradores do setor. A organização analisa os dados antes de liberar produtos e orçamentos.</p>
        </div>
        <BuyerFields f={f} set={setF} errors={errors} />
        <Field label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Senha" type="password" autoComplete="new-password" hint="Pelo menos 8 caracteres" value={password} error={errors.password} onChange={(e) => setPassword(e.target.value)} />
        <Err>{error}</Err>
        <button className="btn btn-primary" disabled={busy || !email}>{busy ? 'Enviando…' : 'Enviar cadastro'}</button>
        <Link to="/entrar" className="link self-start">Já tenho conta</Link>
      </form>
    </>
  );
}

/** Dados do comprador já logado (ou primeiro preenchimento). */
export function BuyerForm() {
  const { user, buyer, refresh } = useAuth();
  const { notify } = useApp();
  const [f, setF] = useState<Form>(buyer ?? EMPTY);
  const [errors, setErrors] = useState<Partial<Form>>({});
  const [busy, setBusy] = useState(false);
  const locked = !!buyer && buyer.status !== 'pendente';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const er = check(f);
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const p = payload(f);
    const r = buyer ? await db.from('buyers').update(p).eq('user_id', user!.id) : await db.from('buyers').insert({ ...p, email: user!.email });
    if (!r.error) await refresh();
    setBusy(false);
    notify(r.error ? errorText(r.error) : 'Dados salvos');
  };
  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <BuyerFields f={f} set={setF} errors={errors} lockCompany={locked} />
      <Field label="E-mail" value={user?.email ?? ''} disabled readOnly />
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar dados'}</button>
    </form>
  );
}

export function ForgotPassword() {
  useTitle('Recuperar senha');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <>
      <PageHeader title="Recuperar senha" back="/entrar" right={<span />} />
      <form
        className="page page-narrow flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await db.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/nova-senha` });
          setMsg(r.error ? errorText(r.error) : 'Se o e-mail estiver cadastrado, você vai receber um link para criar outra senha. Abra o link neste mesmo aparelho.');
        }}
      >
        <h1 className="h1">Recuperar senha</h1>
        <Field label="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn btn-primary">Enviar link</button>
        {msg && <p role="status" className="text-sm">{msg}</p>}
      </form>
    </>
  );
}
export function NewPassword() {
  useTitle('Nova senha');
  const nav = useNavigate();
  const { notify } = useApp();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  return (
    <>
      <PageHeader title="Nova senha" back="/minha-area" right={<span />} />
      <form
        className="page page-narrow flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (password.length < 8) return setError('Use pelo menos 8 caracteres.');
          const r = await db.auth.updateUser({ password });
          if (r.error) return setError(r.error.code === 'same_password' ? 'Escolha uma senha diferente da atual.' : errorText(r.error));
          notify('Senha alterada');
          nav('/minha-area', { replace: true });
        }}
      >
        <h1 className="h1">Crie uma nova senha</h1>
        <Field label="Nova senha" type="password" autoComplete="new-password" value={password} error={error} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn btn-primary">Salvar senha</button>
      </form>
    </>
  );
}
