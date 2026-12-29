import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { Empty, Loading } from './ui';

/** Área do comprador aprovado. A regra de verdade está no banco (RLS); aqui só explicamos o motivo. */
export function Gate({ children, what = 'Produtos, orçamentos e reuniões' }: { children: ReactNode; what?: string }) {
  const { ready, user, buyer, member, approved } = useAuth();
  const { pathname } = useLocation();
  if (!ready) return <Loading />;
  if (approved) return <>{children}</>;
  if (!user)
    return (
      <Empty title="Exclusivo para compradores" text={`${what} ficam disponíveis para lojistas e compradores aprovados pela organização.`}>
        <Link to="/entrar" state={{ from: pathname }} className="btn btn-primary btn-sm">Entrar</Link>
        <Link to="/cadastro" className="btn btn-outline btn-sm">Fazer cadastro</Link>
      </Empty>
    );
  if (member)
    return (
      <Empty title="Sua conta é de expositor" text="Esta área é dos compradores. Seus produtos, orçamentos e reuniões estão no painel da empresa.">
        <Link to="/painel" className="btn btn-primary btn-sm">Abrir painel</Link>
      </Empty>
    );
  if (!buyer)
    return (
      <Empty title="Complete seu cadastro" text="Precisamos dos dados da sua empresa para liberar o acesso.">
        <Link to="/minha-area/dados" className="btn btn-primary btn-sm">Completar cadastro</Link>
      </Empty>
    );
  if (buyer.status === 'pendente') return <Empty title="Cadastro em análise" text={`A organização está conferindo os dados de ${buyer.company}. ${what} serão liberados após a aprovação.`} />;
  return <Empty title="Acesso não liberado" text="Seu cadastro não está habilitado para a área comercial. Fale com a organização da feira." />;
}
