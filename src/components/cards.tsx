import { Link } from 'react-router-dom';
import { ImageOff, MapPin } from 'lucide-react';
import { initials } from '../lib/format';
import { useFavorites } from '../lib/queries';
import type { Exhibitor, Product } from '../lib/types';
import { cx, FavButton } from './ui';

export function Mark({ e, size = 48 }: { e: Exhibitor; size?: number }) {
  const color = e.categories[0]?.color ?? '#3a3a3a';
  if (e.profile?.logo_url) return <img src={e.profile.logo_url} alt="" width={size} height={size} className="shrink-0 rounded-xl border border-line bg-white object-contain" style={{ width: size, height: size }} />;
  return (
    <span aria-hidden="true" className="relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-surface font-extrabold text-ink-strong" style={{ width: size, height: size, fontSize: size * 0.34 }}>
      {initials(e.name)}
      <span className="absolute inset-x-0 bottom-0 h-1" style={{ background: color }} />
    </span>
  );
}

export const ExhibitorRow = ({ e }: { e: Exhibitor }) => (
  <Link to={`/expositores/${e.id}`} className="row tap">
    <Mark e={e} />
    <span className="min-w-0 flex-1">
      <span className="block font-bold leading-snug text-ink-strong [overflow-wrap:anywhere]">{e.name}</span>
      <span className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
        {e.categories.map((c) => c.name).join(', ')}
        {e.stand && (
          <span className="inline-flex items-center gap-0.5">
            <MapPin size={13} /> {e.stand}
          </span>
        )}
      </span>
    </span>
    {e.plan.highlight && <span className="tag bg-brand-50 text-brand-ink">Destaque</span>}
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
        <span className="block aspect-square overflow-hidden rounded-2xl bg-surface">
          <Photo src={p.urls[0]} alt="" />
        </span>
        <span className="mt-2 flex flex-wrap gap-1">
          {p.is_launch && <span className="tag bg-ink-strong text-white">Lançamento</span>}
          {p.is_demo && <span className="tag">Exemplo</span>}
        </span>
        <h3 className="mt-1 line-clamp-2 text-[15px] font-bold leading-snug text-ink-strong">{p.name}</h3>
        <p className="truncate text-[13px] text-muted">{p.exhibitor}</p>
      </Link>
      <FavButton on={fav.has(p.id)} onClick={() => fav.toggle(p.id)} name={p.name} className="absolute right-1.5 top-1.5 bg-white" />
    </article>
  );
}
export const ProductGrid = ({ list }: { list: Product[] }) => (
  <div className="grid grid-cols-2 gap-x-3 gap-y-6">
    {list.map((p) => (
      <ProductCard key={p.id} p={p} />
    ))}
  </div>
);
