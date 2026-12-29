import { ReactNode, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import * as ToastPrimitive from '@radix-ui/react-toast';
import { Bell, CalendarDays, ChevronLeft, ClipboardList, Heart, Home, Loader2, Map, Minus, Plus, Store, User, X } from 'lucide-react';
import { useApp } from '../lib/app';
import { seenAt, useHome } from '../lib/home';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const Logo = ({ light, className = 'text-[22px]' }: { light?: boolean; className?: string }) => (
  <span className={cx('font-extrabold leading-none tracking-tight', className, light ? 'text-white' : 'text-ink-strong')} aria-label="FENINJER+">
    FENINJER<span className="text-brand">+</span>
  </span>
);

function CartButton() {
  const { cart } = useApp();
  return (
    <Link to="/orcamento" className="icon-btn tap" aria-label={`Orçamento: ${cart.length} ${cart.length === 1 ? 'produto' : 'produtos'}`}>
      <ClipboardList size={22} />
      {!!cart.length && <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-ink px-1 text-[11px] font-bold text-white">{cart.length}</span>}
    </Link>
  );
}
function BellButton() {
  const { home } = useHome();
  const seen = seenAt();
  const fresh = home.notices.filter((n) => n.at > seen).length;
  return (
    <Link to="/notificacoes" className="icon-btn tap" aria-label={fresh ? `Notificações: ${fresh} ${fresh === 1 ? 'nova' : 'novas'}` : 'Notificações'}>
      <Bell size={22} />
      {!!fresh && <span className="absolute right-2 top-2 size-2.5 rounded-full bg-brand-ink ring-2 ring-white" />}
    </Link>
  );
}
const bar = 'sticky top-0 z-30 border-b border-line bg-white/95 pt-safe backdrop-blur-md';
export const TopBar = () => (
  <header className={bar}>
    <div className="flex h-14 items-center justify-between pl-4 pr-1.5">
      <Link to="/" aria-label="Início" className="tap flex min-h-11 items-center">
        <Logo />
      </Link>
      <div className="flex">
        <BellButton />
        <CartButton />
      </div>
    </div>
  </header>
);
export function PageHeader({ title, back = '/', right }: { title: string; back?: string; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className={bar}>
      <div className="flex h-14 items-center gap-1 px-1.5">
        {/* idx > 0: há tela anterior dentro do app; senão, vai para a tela-mãe */}
        <button className="icon-btn tap" aria-label="Voltar" onClick={() => (window.history.state?.idx > 0 ? nav(-1) : nav(back, { replace: true }))}>
          <ChevronLeft size={24} />
        </button>
        <p className="min-w-0 flex-1 truncate text-base font-bold text-ink-strong">{title}</p>
        {right ?? <CartButton />}
      </div>
    </header>
  );
}

const TABS = [
  { to: '/', label: 'Início', icon: Home, end: true },
  { to: '/expositores', label: 'Expositores', icon: Store },
  { to: '/mapa', label: 'Mapa', icon: Map },
  { to: '/programacao', label: 'Programação', icon: CalendarDays },
  { to: '/minha-area', label: 'Minha área', icon: User },
];
export const BottomNav = () => (
  <nav aria-label="Principal" className="fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 border-t border-line bg-white pb-safe">
    <div className="grid h-16 grid-cols-5">
      {TABS.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('tap flex flex-col items-center justify-center gap-1 text-[11px] font-semibold', isActive ? 'text-brand-ink' : 'text-muted')}>
          <Icon size={22} />
          {label}
        </NavLink>
      ))}
    </div>
  </nav>
);

export function Chips<T extends string>({ options, value, onChange, label, wrap }: { options: { id: T; label: string; color?: string }[]; value: T; onChange: (v: T) => void; label: string; wrap?: boolean }) {
  return (
    <ToggleGroup.Root type="single" value={value} onValueChange={(v) => v && onChange(v as T)} aria-label={label} className={cx('flex gap-2', wrap ? 'flex-wrap' : 'no-scrollbar -mx-4 overflow-x-auto px-4 py-1')}>
      {options.map((o) => (
        <ToggleGroup.Item key={o.id} value={o.id} className="chip tap">
          {o.color && <span className="size-2.5 rounded-full" style={{ background: o.color }} aria-hidden="true" />}
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 data-[state=open]:animate-fade-in" />
        <Dialog.Content aria-describedby={undefined} className="fixed bottom-0 left-1/2 z-50 max-h-[90dvh] w-full max-w-[480px] -translate-x-1/2 overflow-y-auto overscroll-contain rounded-t-3xl bg-white px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-4 outline-none data-[state=open]:animate-sheet-up">
          <div className="mb-3 flex items-center justify-between gap-2">
            <Dialog.Title className="min-w-0 text-lg font-bold text-ink-strong [overflow-wrap:anywhere]">{title}</Dialog.Title>
            <Dialog.Close className="icon-btn -mr-2" aria-label="Fechar">
              <X size={22} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Toaster() {
  const { toast } = useApp();
  return (
    <ToastPrimitive.Provider duration={3500} swipeDirection="up">
      {toast && (
        <ToastPrimitive.Root key={toast.id} className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-ink-strong px-4 py-2 text-sm font-semibold text-white data-[state=open]:animate-toast-in">
          <ToastPrimitive.Title>{toast.text}</ToastPrimitive.Title>
          {toast.to && (
            <ToastPrimitive.Action altText={toast.toLabel ?? 'Abrir'} asChild>
              <Link to={toast.to} className="flex min-h-11 shrink-0 items-center font-bold text-[#ff8a50]">
                {toast.toLabel}
              </Link>
            </ToastPrimitive.Action>
          )}
        </ToastPrimitive.Root>
      )}
      <ToastPrimitive.Viewport className="fixed top-[calc(64px+env(safe-area-inset-top))] left-1/2 z-[60] w-full max-w-[480px] -translate-x-1/2 px-4 outline-none" />
    </ToastPrimitive.Provider>
  );
}

export const SectionTitle = ({ title, to, label = 'Ver todos' }: { title: string; to?: string; label?: string }) => (
  <div className="mb-2 mt-8 flex min-h-11 items-center justify-between gap-3">
    <h2 className="h2">{title}</h2>
    {to && (
      <Link to={to} className="link shrink-0">
        {label}
      </Link>
    )}
  </div>
);
export const Empty = ({ title, text, children }: { title: string; text?: string; children?: ReactNode }) => (
  <div className="flex flex-col items-start gap-1 rounded-2xl bg-surface p-5">
    <h2 className="h2">{title}</h2>
    {text && <p className="text-sm">{text}</p>}
    {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
  </div>
);
/** Aviso para tudo que ainda usa conteúdo de exemplo no piloto. */
export const Sample = ({ children }: { children: ReactNode }) => (
  <p className="mb-4 rounded-xl bg-brand-50 px-3.5 py-2.5 text-[13px] text-ink">
    <strong className="text-brand-ink">Exemplo.</strong> {children}
  </p>
);
export const Loading = () => (
  <div className="grid place-items-center py-16 text-muted" role="status" aria-label="Carregando">
    <Loader2 className="animate-spin" size={26} />
  </div>
);
type Q = { isPending: boolean; isError: boolean; refetch: () => unknown };
/** Carregando / erro com nova tentativa; devolve null quando os dados estão prontos. */
export function Pending({ q }: { q: Q }) {
  if (q.isError)
    return (
      <Empty title="Não foi possível carregar" text="Verifique sua conexão e tente de novo.">
        <button className="btn btn-dark btn-sm" onClick={() => q.refetch()}>
          Tentar de novo
        </button>
      </Empty>
    );
  return q.isPending ? <Loading /> : null;
}

export function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const set = (n: number) => onChange(Math.min(99999, Math.max(1, n || 1)));
  return (
    <div className="inline-flex h-11 items-center rounded-xl border border-line bg-white" role="group" aria-label={`Quantidade de ${label}`}>
      <button type="button" aria-label="Diminuir" disabled={value <= 1} onClick={() => set(value - 1)} className="tap grid size-11 place-items-center disabled:opacity-30">
        <Minus size={18} />
      </button>
      <input aria-label="Quantidade" inputMode="numeric" value={value} onChange={(e) => set(Number(e.target.value.replace(/\D/g, '')))} className="w-12 bg-transparent text-center font-bold tabular-nums outline-none" />
      <button type="button" aria-label="Aumentar" onClick={() => set(value + 1)} className="tap grid size-11 place-items-center">
        <Plus size={18} />
      </button>
    </div>
  );
}
export const FavButton = ({ on, onClick, name, className }: { on: boolean; onClick: () => void; name: string; className?: string }) => (
  <button type="button" className={cx('icon-btn tap', className)} aria-pressed={on} aria-label={`Favoritar ${name}`} onClick={onClick}>
    <Heart size={21} className={on ? 'fill-brand text-brand' : ''} />
  </button>
);

const TONE = { ok: 'bg-[#e3f4ec] text-[#14593f]', wait: 'bg-[#fff3d6] text-[#6b4700]', info: 'bg-[#e4eef7] text-[#1f4568]', off: 'bg-surface text-ink' };
const STATUS: Record<string, [string, keyof typeof TONE]> = {
  enviada: ['Enviado', 'info'], em_analise: ['Em análise', 'wait'], respondida: ['Respondido', 'ok'], encerrada: ['Encerrado', 'off'],
  solicitada: ['Aguardando resposta', 'wait'], reagendada: ['Novo horário proposto', 'wait'], aceita: ['Confirmada', 'ok'], recusada: ['Recusada', 'off'], cancelada: ['Cancelada', 'off'], realizada: ['Realizada', 'ok'],
  pendente: ['Em análise', 'wait'], aprovado: ['Aprovado', 'ok'], reprovado: ['Não aprovado', 'off'], bloqueado: ['Bloqueado', 'off'],
};
export const Status = ({ s }: { s: string }) => <span className={cx('inline-flex shrink-0 rounded-md px-2 py-1 text-xs font-bold', TONE[STATUS[s]?.[1] ?? 'off'])}>{STATUS[s]?.[0] ?? s}</span>;

export function useTitle(t: string) {
  useEffect(() => {
    document.title = `${t} | FENINJER+`;
  }, [t]);
}
