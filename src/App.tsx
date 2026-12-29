import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav, DeskBar, Loading, SideNav, Toaster, TopBar } from './components/ui';
import { useAuth } from './lib/auth';
import { ForgotPassword, Login, NewPassword, Register } from './pages/Auth';
import { Home } from './pages/Home';
import { ExhibitorPage, Exhibitors } from './pages/Exhibitors';
import { ProductPage, Products } from './pages/Products';
import { MapPage } from './pages/MapPage';
import { Hotels, NewsPage, News, Notices, Programme, Services, SoonPage } from './pages/Info';
import { QuotePage } from './pages/Quote';
import { Favorites, ListPage, MyArea, MyData, MyMeetings, MyQuotes } from './pages/MyArea';

const Panel = lazy(() => import('./pages/painel/Panel'));

function Main({ top }: { top?: boolean }) {
  return (
    <div className="flex min-h-dvh">
      <SideNav />
      <div className="min-w-0 flex-1">
        {top && <TopBar />}
        <DeskBar />
        <main className="pb-nav">
          <Outlet />
        </main>
        <BottomNav />
      </div>
    </div>
  );
}
function Private() {
  const { ready, user } = useAuth();
  const { pathname } = useLocation();
  if (!ready) return <Loading />;
  return user ? <Outlet /> : <Navigate to="/entrar" replace state={{ from: pathname }} />;
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <Routes>
        <Route element={<Main top />}>
          <Route index element={<Home />} />
          <Route path="expositores" element={<Exhibitors />} />
          <Route path="mapa" element={<MapPage />} />
          <Route path="programacao" element={<Programme />} />
          <Route path="minha-area" element={<MyArea />} />
        </Route>
        <Route element={<Main />}>
          <Route path="expositores/:id" element={<ExhibitorPage />} />
          <Route path="produtos" element={<Products />} />
          <Route path="produtos/:id" element={<ProductPage />} />
          <Route path="orcamento" element={<QuotePage />} />
          <Route path="hospedagem" element={<Hotels />} />
          <Route path="servicos" element={<Services />} />
          <Route path="noticias" element={<News />} />
          <Route path="noticias/:id" element={<NewsPage />} />
          <Route path="notificacoes" element={<Notices />} />
          <Route path="em-construcao/:key" element={<SoonPage />} />
          <Route path="entrar" element={<Login />} />
          <Route path="cadastro" element={<Register />} />
          <Route path="recuperar-senha" element={<ForgotPassword />} />
          <Route element={<Private />}>
            <Route path="nova-senha" element={<NewPassword />} />
            <Route path="minha-area/dados" element={<MyData />} />
            <Route path="minha-area/favoritos" element={<Favorites />} />
            <Route path="minha-area/listas/:id" element={<ListPage />} />
            <Route path="minha-area/orcamentos" element={<MyQuotes />} />
            <Route path="minha-area/reunioes" element={<MyMeetings />} />
          </Route>
        </Route>
        <Route element={<Private />}>
          <Route path="painel/*" element={<Suspense fallback={<Loading />}><Panel /></Suspense>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </>
  );
}
