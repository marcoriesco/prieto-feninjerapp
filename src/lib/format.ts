const TZ = 'America/Sao_Paulo';
export const fmtDate = (d: string) => new Date(d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });
export const fmtDateTime = (d: string) =>
  new Date(d).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: TZ });
export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const initials = (s: string) => s.split(/\s+/).filter((w) => /[A-Za-zÀ-ú0-9]/.test(w[0] ?? '')).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** Imagens antigas vêm como /wp-content/...; quem entrega é o próprio site. */
const MEDIA = 'https://feninjer.com.br';
export const mediaUrl = (src?: string | null) => (!src ? '' : src.startsWith('/') ? MEDIA + src : src);

const clean = (v: string) => v.toUpperCase().replace(/[^0-9A-Z]/g, '');
export const cnpjRaw = (v: string) => clean(v).slice(0, 14);
export function maskCnpj(v: string) {
  const d = cnpjRaw(v);
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 8)].filter(Boolean).join('.') + (d.length > 8 ? `/${d.slice(8, 12)}` : '') + (d.length > 12 ? `-${d.slice(12)}` : '');
}
/** Dígitos verificadores; vale também para o CNPJ alfanumérico (valor = código do caractere − 48). */
export function validCnpj(v: string) {
  const d = cnpjRaw(v);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(d) || /^(.)\1+$/.test(d)) return false;
  const dv = (n: number) => {
    let sum = 0;
    for (let i = n - 1, w = 2; i >= 0; i--, w = w === 9 ? 2 : w + 1) sum += (d.charCodeAt(i) - 48) * w;
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(12) === Number(d[12]) && dv(13) === Number(d[13]);
}
export function maskPhone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  const cut = d.length > 10 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, cut)}${d.length > cut ? `-${d.slice(cut)}` : ''}`;
}
export const waLink = (phone: string) => {
  const d = phone.replace(/\D/g, '');
  return `https://wa.me/${d.length <= 11 ? `55${d}` : d}`;
};
