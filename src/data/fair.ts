/** Dados da 84ª edição. Datas e local: iguais aos do site. Programação, traslado e serviços: EXEMPLOS até o IBGM enviar os oficiais. */
export const FAIR = {
  edition: '84ª',
  start: new Date('2027-02-15T10:00:00-03:00'),
  end: new Date('2027-02-18T18:00:00-03:00'),
  dates: '15 a 18 de fevereiro de 2027',
  venue: 'Transamérica Expo Center',
  halls: 'Halls D e E',
  address: 'Av. Dr. Mário Villas Boas Rodrigues, 387, São Paulo, SP',
  maps: 'https://www.google.com/maps/search/?api=1&query=Transamerica+Expo+Center',
  hours: 'Segunda a quarta, das 10h às 20h. Quinta, das 10h às 18h.',
};

export const DAYS = [
  { date: '2027-02-15', label: 'Seg 15' },
  { date: '2027-02-16', label: 'Ter 16' },
  { date: '2027-02-17', label: 'Qua 17' },
  { date: '2027-02-18', label: 'Qui 18' },
];

export type PlaceId = 'auditorio' | 'espaco-design' | 'arena' | 'praca' | 'lounge' | 'entrada';
export const PLACES: Record<PlaceId, { name: string; text: string }> = {
  auditorio: { name: 'Auditório', text: 'Palestras e cerimônias.' },
  'espaco-design': { name: 'Espaço Design', text: 'Peças autorais e conversas com designers.' },
  arena: { name: 'Arena de Negócios', text: 'Encontros entre lojistas e fabricantes.' },
  praca: { name: 'Praça de alimentação', text: 'Restaurantes, cafés e sanitários.' },
  lounge: { name: 'Lounge', text: 'Lançamentos e convivência.' },
  entrada: { name: 'Entrada e credenciamento', text: 'Acesso, guarda-volumes e informações.' },
};

export type FairEvent = { id: string; date: string; start: string; end: string; title: string; place: PlaceId; text: string };
export const EVENTS: FairEvent[] = [
  { id: 'e1', date: '2027-02-15', start: '10:00', end: '11:00', title: 'Abertura da 84ª FENINJER+', place: 'auditorio', text: 'Cerimônia de abertura.' },
  { id: 'e2', date: '2027-02-15', start: '11:30', end: '12:30', title: 'Tendências de joalheria', place: 'auditorio', text: 'Palestrante a confirmar.' },
  { id: 'e3', date: '2027-02-15', start: '16:00', end: '18:00', title: 'Rodada de negócios', place: 'arena', text: 'Encontros entre lojistas e fabricantes.' },
  { id: 'e4', date: '2027-02-16', start: '10:30', end: '11:30', title: 'Gestão de estoque para joalherias', place: 'auditorio', text: 'Palestrante a confirmar.' },
  { id: 'e5', date: '2027-02-16', start: '14:00', end: '14:40', title: 'Conversa sobre design autoral', place: 'espaco-design', text: 'Participantes a confirmar.' },
  { id: 'e6', date: '2027-02-17', start: '10:30', end: '11:30', title: 'Certificação de gemas', place: 'auditorio', text: 'Palestrante a confirmar.' },
  { id: 'e7', date: '2027-02-17', start: '18:00', end: '19:00', title: 'Apresentação de coleções', place: 'lounge', text: 'Lançamentos dos expositores.' },
  { id: 'e8', date: '2027-02-18', start: '10:30', end: '11:30', title: 'Vendas no varejo de joias', place: 'auditorio', text: 'Palestrante a confirmar.' },
  { id: 'e9', date: '2027-02-18', start: '17:00', end: '18:00', title: 'Encerramento', place: 'auditorio', text: 'Balanço da edição.' },
];

export const SHUTTLES = [
  { from: 'Hotéis conveniados', to: 'Transamérica Expo Center', days: '15 a 18 de fevereiro', out: 'Ida: horário a confirmar', back: 'Volta: horário a confirmar' },
  { from: 'Estação de metrô a definir', to: 'Transamérica Expo Center', days: '15 a 18 de fevereiro', out: 'Ida: horário a confirmar', back: 'Volta: horário a confirmar' },
];
export const SERVICES = [
  { name: 'Guarda-volumes', text: 'Na entrada principal.' },
  { name: 'Alimentação', text: 'Praça de alimentação aberta durante toda a feira.' },
  { name: 'Estacionamento', text: 'No próprio Transamérica Expo Center.' },
  { name: 'Atendimento ao visitante', text: 'Balcão de informações na entrada.' },
  { name: 'CAEX', text: 'Central de atendimento ao expositor.' },
  { name: 'Segurança', text: 'Orientações e contatos a confirmar pela organização.' },
];

export const NOTICES = [
  { id: 'n1', title: 'Programação atualizada', text: 'Aqui aparecem mudanças de horário e de local.' },
  { id: 'n2', title: 'Traslado', text: 'Avisos sobre embarque e horários no dia da feira.' },
  { id: 'n3', title: 'Lançamentos', text: 'Novidades dos expositores que você favoritou.' },
];

export type Soon = 'credenciamento' | 'cracha' | 'qr' | 'pesquisas' | 'lives' | 'idiomas';
export const SOON: Record<Soon, { title: string; text: string }> = {
  credenciamento: { title: 'Credenciamento', text: 'Depende da integração com o sistema de credenciamento da feira.' },
  cracha: { title: 'Crachá digital', text: 'Seu crachá vai aparecer aqui quando o credenciamento estiver integrado.' },
  qr: { title: 'Leitura de QR Code', text: 'O expositor vai ler o crachá do visitante e guardar o contato.' },
  pesquisas: { title: 'Pesquisas', text: 'Avaliação da feira e enquetes da organização.' },
  lives: { title: 'Transmissões', text: 'Lançamentos, entrevistas e palestras ao vivo.' },
  idiomas: { title: 'Idiomas', text: 'Versões em inglês e espanhol.' },
};
