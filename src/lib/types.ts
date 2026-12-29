export type PlanKey = 'basico' | 'pro' | 'avancado';
export type Plan = { key: PlanKey; name: string; product_limit: number; catalog: boolean; quotes: boolean; meetings: boolean; video: boolean; highlight: boolean };
export type Category = { id: number; slug: string; name: string; color: string };
export type Profile = {
  exhibitor_id: number; description: string; city: string; logo_url: string | null; cover_url: string | null; website: string | null;
  instagram: string | null; video_url: string | null; phone: string | null; whatsapp: string | null; email: string | null;
};
export type Exhibitor = { id: number; name: string; plan: Plan; stand: string | null; categories: Category[]; profile: Profile | null };
export type Product = {
  id: number; exhibitor_id: number; category_id: number | null; name: string; ref: string; subcategory: string; collection: string; description: string;
  specs: string; images: string[]; video_url: string | null; is_launch: boolean; active: boolean; is_demo: boolean;
  exhibitor: string; category: string; urls: string[];
};
export type BuyerStatus = 'pendente' | 'aprovado' | 'reprovado' | 'bloqueado';
export type Buyer = { user_id: string; name: string; company: string; cnpj: string; email: string; phone: string; city: string; status: BuyerStatus };
export type QuoteStatus = 'enviada' | 'em_analise' | 'respondida' | 'encerrada';
export type Quote = {
  id: number; exhibitor_id: number; buyer_name: string; buyer_company: string; buyer_cnpj: string; buyer_email: string; buyer_phone: string;
  notes: string; status: QuoteStatus; reply: string; replied_at: string | null; created_at: string; exhibitors: { name: string } | null;
  quote_items: { id: number; product_name: string; product_ref: string; qty: number; note: string }[];
};
export type MeetingStatus = 'solicitada' | 'reagendada' | 'aceita' | 'recusada' | 'cancelada' | 'realizada';
export type Meeting = {
  id: number; exhibitor_id: number; buyer_name: string; buyer_company: string; buyer_email: string; buyer_phone: string; starts_at: string;
  duration_min: number; message: string; response: string; status: MeetingStatus; exhibitors: { name: string; stand: string | null } | null;
};
export type Post = { id: number; title: string; excerpt: string; date: string; image: { src: string; alt: string } | null; content?: string };
export type Hotel = { name: string; address: string; distance: string; checkin: string; checkout: string; room: string; single: string; double: string; triple: string; agency: string; href: string; image: { src: string } | null };
export type HotelsContent = { intro: string; hotels: Hotel[]; notes: string[]; agencies: { name: string; phone: string; email: string }[] };
