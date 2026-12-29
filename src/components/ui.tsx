import { ReactNode, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import * as ToastPrimitive from '@radix-ui/react-toast';
import { BedDouble, Bell, BusFront, CalendarDays, ChevronLeft, ClipboardList, Gem, Heart, Home, IdCard, Info, Loader2, Map, Minus, Plus, Search, Sparkles, Store, User, X } from 'lucide-react';
import { useApp } from '../lib/app';
import { useAuth } from '../lib/auth';
import { seenAt, useHome } from '../lib/home';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const Logo = ({ light, className = 'text-[22px]' }: { light?: boolean; className?: string }) => (
  <span className={cx('font-semibold leading-none tracking-tight', className, light ? 'text-white' : 'text-ink-strong')} aria-label="FENINJER+">
    FENINJER<span className="text-brand">+</span>
  </span>
);

function CartButton() {
  const { cart } = useApp();
  return (
    <Link to="/orcamento" className="icon-btn tap" aria-label={`Orçamento: ${cart.length} ${cart.length === 1 ? 'produto' : 'produtos'}`}>
      <ClipboardList size={22} />
      {!!cart.length && <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-ink px-1 text-xs font-semibold text-white">{cart.length}</span>}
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
const bar = 'sticky top-0 z-30 border-b border-line bg-white pt-safe';
export const TopBar = () => (
  <header className={cx(bar, 'lg:hidden')}>
    <div className="mx-auto flex h-14 max-w-3xl items-center justify-between pl-4 pr-1.5">
      <Link to="/" aria-label="Início" className="tap flex min-h-11 items-center">
        <Logo />
      </Link>
      <div className="flex">
        <Link to="/expositores" className="icon-btn tap" aria-label="Buscar expositor">
          <Search size={22} />
        </Link>
        <BellButton />
        <CartButton />
      </div>
    </div>
  </header>
);

const SIDE = [
  ['Explore a feira', [
    { to: '/', label: 'Início', icon: Home },
    { to: '/expositores', label: 'Expositores', icon: Store },
    { to: '/mapa', label: 'Mapa da feira', icon: Map },
    { to: '/programacao', label: 'Programação', icon: CalendarDays },
    { to: '/produtos', label: 'Produtos', icon: Gem },
    { to: '/produtos?lancamentos=1', label: 'Lançamentos', icon: Sparkles },
  ]],
  ['Planeje sua visita', [
    { to: '/servicos', label: 'Traslado e serviços', icon: BusFront },
    { to: '/hospedagem', label: 'Hospedagem', icon: BedDouble },
    { to: '/em-construcao/cracha', label: 'Credencial', icon: IdCard },
  ]],
] as const;
/** Computador: menu lateral no lugar da barra de baixo. */
export function SideNav() {
  const { pathname, search } = useLocation();
  const here = pathname + (search.includes('lancamentos=1') ? '?lancamentos=1' : '');
  const active = (to: string) => here === to || (to !== '/' && !here.includes('?') && pathname.startsWith(`${to}/`));
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto border-r border-line bg-white px-4 py-6 lg:flex">
      <Link to="/" aria-label="Início" className="mb-6 px-3"><Logo className="text-[26px]" /></Link>
      {SIDE.map(([title, items]) => (
        <nav key={title} aria-label={title} className="mb-5">
          <p className="mb-1 px-3 text-[13px] text-muted">{title}</p>
          {items.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} aria-current={active(to) ? 'page' : undefined} className={cx('flex min-h-11 items-center gap-3 rounded-lg px-3 text-[15px]', active(to) ? 'bg-brand-50 font-semibold text-brand-ink' : 'text-ink hover:bg-page')}>
              <Icon size={20} strokeWidth={1.7} /> {label}
            </Link>
          ))}
        </nav>
      ))}
    </aside>
  );
}
/** Computador: busca, avisos, orçamento e conta sempre no topo. */
export function DeskBar() {
  const nav = useNavigate();
  const { user, member, ready } = useAuth();
  return (
    <header className="sticky top-0 z-30 hidden h-[72px] items-center gap-2 border-b border-line bg-white px-10 lg:flex">
      <form
        role="search"
        className="relative mr-auto w-full max-w-sm"
        onSubmit={(e) => {
          e.preventDefault();
          const q = String(new FormData(e.currentTarget).get('q') ?? '').trim();
          nav(q ? `/expositores?q=${encodeURIComponent(q)}` : '/expositores');
        }}
      >
        <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input name="q" type="search" aria-label="Buscar expositor ou produto" placeholder="Buscar expositor ou produto" className="input min-h-11 bg-page pl-10" />
      </form>
      <BellButton />
      <CartButton />
      {ready && (
        <Link to={!user ? '/entrar' : member ? '/painel' : '/minha-area'} className="btn btn-outline btn-sm ml-2 whitespace-nowrap">
          <User size={18} /> {!user ? 'Entrar' : member ? 'Painel da empresa' : 'Minha área'}
        </Link>
      )}
    </header>
  );
}
export function PageHeader({ title, back = '/', right }: { title: string; back?: string; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className={cx(bar, 'lg:static lg:border-0 lg:bg-transparent')}>
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-1 px-1.5 lg:mt-4 lg:max-w-6xl lg:px-8">
        {/* idx > 0: há tela anterior dentro do app; senão, vai para a tela-mãe */}
        <button className="icon-btn tap" aria-label="Voltar" onClick={() => (window.history.state?.idx > 0 ? nav(-1) : nav(back, { replace: true }))}>
          <ChevronLeft size={24} />
        </button>
        <p className="min-w-0 flex-1 truncate text-base font-semibold text-ink-strong lg:text-xl">{title}</p>
        {right ?? <span className="lg:hidden"><CartButton /></span>}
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
  <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-safe lg:hidden">
    <div className="mx-auto grid h-16 max-w-3xl grid-cols-5">
      {TABS.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('tap flex flex-col items-center justify-center gap-1 text-xs font-medium', isActive ? 'text-brand-ink' : 'text-muted')}>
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
        <Dialog.Content aria-describedby={undefined} className="fixed bottom-0 left-1/2 z-50 max-h-[90dvh] w-full max-w-[480px] -translate-x-1/2 overflow-y-auto overscroll-contain rounded-t-2xl bg-white px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-4 outline-none data-[state=open]:animate-sheet-up">
          <div className="mb-3 flex items-center justify-between gap-2">
            <Dialog.Title className="min-w-0 text-lg font-semibold text-ink-strong [overflow-wrap:anywhere]">{title}</Dialog.Title>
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
              <Link to={toast.to} className="flex min-h-11 shrink-0 items-center font-semibold text-[#ff8a50]">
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
  <div className="flex flex-col items-start gap-1 rounded-xl bg-surface p-5">
    <h2 className="h2">{title}</h2>
    {text && <p className="text-sm">{text}</p>}
    {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
  </div>
);
/** Aviso para tudo que ainda usa conteúdo de exemplo no piloto. */
export const Sample = ({ children }: { children: ReactNode }) => (
  <p className="note mb-5 flex gap-3 p-4 text-sm">
    <Info size={20} className="mt-0.5 shrink-0 text-gold-ink" />
    <span><strong className="text-ink-strong">Exemplo.</strong> {children}</span>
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
      <input aria-label="Quantidade" inputMode="numeric" value={value} onChange={(e) => set(Number(e.target.value.replace(/\D/g, '')))} className="w-12 bg-transparent text-center font-semibold tabular-nums outline-none" />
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
export const Status = ({ s }: { s: string }) => <span className={cx('inline-flex shrink-0 rounded-md px-2 py-1 text-xs font-semibold', TONE[STATUS[s]?.[1] ?? 'off'])}>{STATUS[s]?.[0] ?? s}</span>;

export function useTitle(t: string) {
  useEffect(() => {
    document.title = `${t} | FENINJER+`;
  }, [t]);
}
