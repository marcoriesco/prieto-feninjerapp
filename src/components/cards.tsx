import { Link } from 'react-router-dom';
import { ImageOff, MapPin } from 'lucide-react';
import { initials } from '../lib/format';
import { useFavorites } from '../lib/queries';
import type { Exhibitor, Product } from '../lib/types';
import { cx, FavButton } from './ui';

export function Mark({ e, size = 48 }: { e: Exhibitor; size?: number }) {
  const color = e.categories[0]?.color ?? '#45403a';
  if (e.profile?.logo_url) return <img src={e.profile.logo_url} alt="" width={size} height={size} className="shrink-0 rounded-lg border border-line bg-white object-contain" style={{ width: size, height: size }} />;
  return (
    <span aria-hidden="true" className="relative grid shrink-0 place-items-center overflow-hidden rounded-lg bg-surface font-semibold text-ink-strong" style={{ width: size, height: size, fontSize: size * 0.34 }}>
      {initials(e.name)}
      <span className="absolute inset-x-0 bottom-0 h-1" style={{ background: color }} />
    </span>
  );
}

/** Cartão do diretório: duas colunas no celular, até quatro no computador. */
export const ExhibitorCard = ({ e }: { e: Exhibitor }) => (
  <Link to={`/expositores/${e.id}`} className="card tap flex h-full min-w-0 flex-col p-4">
    <span className="flex items-start justify-between gap-2">
      <Mark e={e} />
      {e.plan.highlight && <span className="tag bg-gold text-gold-ink">Destaque</span>}
    </span>
    <span className="mt-3 text-[15px] font-semibold leading-snug text-ink-strong [overflow-wrap:anywhere]">{e.name}</span>
    <span className="mt-0.5 text-[13px] text-muted">{e.categories.map((c) => c.name).join(', ')}</span>
    {e.stand && (
      <span className="mt-auto flex items-center gap-1 pt-3 text-[13px]">
        <MapPin size={14} className="text-muted" /> Estande {e.stand}
      </span>
    )}
  </Link>
);

export function Photo({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  return src ? (
    <img src={src} alt={alt} loading="lazy" className={cx('size-full object-cover', className)} />
  ) : (
    <span className={cx('grid size-full place-items-center bg-surface text-muted', className)} role="img" aria-label="Sem foto">
      <ImageOff size={24} />
    </span>
  );
}

export function ProductCard({ p }: { p: Product }) {
  const fav = useFavorites('product');
  return (
    <article className="relative min-w-0">
      <Link to={`/produtos/${p.id}`} className="tap block">
        <span className="block aspect-square overflow-hidden rounded-xl bg-surface">
          <Photo src={p.urls[0]} alt="" />
        </span>
        <span className="mt-2 flex flex-wrap gap-1">
          {p.is_launch && <span className="tag bg-ink-strong text-white">Lançamento</span>}
          {p.is_demo && <span className="tag">Exemplo</span>}
        </span>
        <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug text-ink-strong">{p.name}</h3>
        <p className="truncate text-[13px] text-muted">{p.exhibitor}</p>
      </Link>
      <FavButton on={fav.has(p.id)} onClick={() => fav.toggle(p.id)} name={p.name} className="absolute right-1.5 top-1.5 bg-white" />
    </article>
  );
}
export const ProductGrid = ({ list }: { list: Product[] }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
    {list.map((p) => (
      <ProductCard key={p.id} p={p} />
    ))}
  </div>
);
