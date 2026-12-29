/**
 * Dados de exemplo do piloto. Rodar da raiz do feninjerapp:
 *   node --env-file=<arquivo com NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY> scripts/seed-demo.mjs
 *   ... scripts/seed-demo.mjs --remover     apaga produtos de exemplo, contas demo e volta os expositores ao Básico
 *
 * Não cria expositores: usa empresas que já existem, e todo produto leva o selo "Exemplo".
 */
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Faltam NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const must = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const DEMO = [
  { name: 'ALLUMA JOALHERIA', plan: 'avancado', stand: 'D-14', art: [['au-1', 'Anel solitário', 'Anéis', 'Ouro 18k', 1], ['au-2', 'Corrente cartier', 'Colares e correntes', 'Ouro 18k'], ['au-3', 'Brinco argola', 'Brincos', 'Ouro 18k'], ['au-4', 'Pingente coração', 'Pingentes', 'Ouro 18k', 1], ['au-5', 'Pulseira de elos', 'Pulseiras', 'Ouro 18k'], ['al-1', 'Anel martelado', 'Anéis', 'Ouro 18k fosco', 1]] },
  { name: 'PRIMUS GEMSTONES', plan: 'avancado', stand: 'E-16', art: [['gb-2', 'Esmeralda retangular', 'Gemas', 'Lapidação esmeralda', 1], ['gb-3', 'Ametista coração', 'Gemas', 'Lapidação coração'], ['gb-4', 'Topázio gota', 'Gemas', 'Lapidação gota'], ['gb-5', 'Quartzo rosa cabochão', 'Gemas', 'Cabochão']] },
  { name: 'PIUBELA', plan: 'pro', stand: 'E-07', art: [['pv-1', 'Anel trançado', 'Anéis', 'Prata 925'], ['pv-2', 'Colar gota', 'Colares e correntes', 'Prata 925', 1], ['pv-4', 'Pulseira de bolinhas', 'Pulseiras', 'Prata 925'], ['pv-5', 'Choker riviera', 'Colares e correntes', 'Prata 925']] },
  { name: 'SAINT GERMAIN', plan: 'pro', stand: 'D-18', art: [['tc-1', 'Relógio clássico', 'Relógios', 'Aço e couro'], ['tc-2', 'Cronógrafo', 'Relógios', 'Aço', 1], ['tc-4', 'Relógio rosé', 'Relógios', 'Aço com banho rosé']] },
];
const USERS = { buyer: 'comprador.demo@feninjer.com.br', pending: 'pendente.demo@feninjer.com.br', member: 'expositor.demo@feninjer.com.br' };

const companies = must(await db.from('exhibitors').select('id,name').in('name', DEMO.map((d) => d.name)));
const idOf = (n) => companies.find((c) => c.name === n)?.id;

async function findUser(email) {
  for (let page = 1; ; page++) {
    const { users } = must(await db.auth.admin.listUsers({ page, perPage: 200 }));
    const u = users.find((x) => x.email === email);
    if (u || users.length < 200) return u;
  }
}

async function remove() {
  const old = must(await db.from('products').delete().eq('is_demo', true).select('images'));
  const files = old.flatMap((p) => p.images);
  if (files.length) must(await db.storage.from('product-images').remove(files));
  for (const email of Object.values(USERS)) {
    const u = await findUser(email);
    if (!u) continue;
    // pedidos da conta demo saem junto (ao excluir a conta eles ficariam sem dono)
    must(await db.from('quote_requests').delete().eq('buyer_id', u.id));
    must(await db.from('meetings').delete().eq('buyer_id', u.id));
    must(await db.auth.admin.deleteUser(u.id));
  }
  for (const d of DEMO) if (idOf(d.name)) must(await db.from('exhibitors').update({ plan: 'basico', stand: null }).eq('id', idOf(d.name)).eq('plan', d.plan).eq('stand', d.stand));
}

await remove();
if (process.argv.includes('--remover')) {
  console.log('Dados de exemplo removidos.');
} else {
  const cats = new Map(must(await db.from('product_categories').select('id,name')).map((c) => [c.name, c.id]));
  for (const d of DEMO) {
    const id = idOf(d.name);
    if (!id) throw new Error(`Expositor não encontrado: ${d.name}`);
    must(await db.from('exhibitors').update({ plan: d.plan, stand: d.stand }).eq('id', id));
    const rows = await Promise.all(
      d.art.map(async ([file, name, cat, specs, launch], i) => {
        const path = `${id}/exemplo-${file}.webp`;
        must(await db.storage.from('product-images').upload(path, await readFile(new URL(`./demo-images/${file}.webp`, import.meta.url)), { contentType: 'image/webp', upsert: true }));
        return { exhibitor_id: id, name, ref: `EX-${String(i + 1).padStart(3, '0')}`, category_id: cats.get(cat), specs, description: 'Produto fictício, usado apenas na apresentação do piloto.', images: [path], is_launch: !!launch, is_demo: true };
      }),
    );
    must(await db.from('products').insert(rows));
    console.log(`✓ ${d.name}: ${d.plan}, ${rows.length} produtos`);
  }
  const password = process.env.DEMO_PASSWORD || randomBytes(9).toString('base64url');
  const ids = {};
  for (const [k, email] of Object.entries(USERS)) ids[k] = must(await db.auth.admin.createUser({ email, password, email_confirm: true })).user.id;
  const buyer = { name: 'Comprador Demonstração', company: 'Joalheria Demonstração', cnpj: '11222333000181', phone: '(11) 90000-0000', city: 'São Paulo, SP' };
  must(await db.from('buyers').insert([
    { ...buyer, user_id: ids.buyer, email: USERS.buyer, status: 'aprovado', reviewed_at: new Date().toISOString() },
    { ...buyer, user_id: ids.pending, email: USERS.pending, name: 'Pendente Demonstração', status: 'pendente', reviewed_at: null },
  ]));
  must(await db.from('exhibitor_members').insert({ user_id: ids.member, exhibitor_id: idOf('ALLUMA JOALHERIA'), email: USERS.member }));
  console.log(`\nContas demo (senha: ${password})\n  comprador aprovado: ${USERS.buyer}\n  comprador pendente: ${USERS.pending}\n  expositor (Alluma): ${USERS.member}`);
}
