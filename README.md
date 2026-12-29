# FENINJER+ | Aplicativo (piloto)

Piloto web do aplicativo da 84ª FENINJER, conforme `Projeto_Funcional_FENINJER.docx`.
React, Vite, TypeScript, Tailwind CSS v4 e Radix UI. Dados no Supabase do projeto **feninjer.com.br**.

## Rodar

```bash
npm install
npm run dev      # usa .env.development.local, se existir (modelo: .env.example)
npm run build    # usa .env.production
```

## Onde está cada coisa

| O quê | Onde |
|---|---|
| Tabelas, permissões e limites | `feninjer.com.br/supabase/migrations/0012_app.sql` |
| Plano, estande e acesso do expositor | `/admin/expositores` do site |
| Aprovação de compradores | `/admin/compradores` do site (só administradores) |
| Painel do expositor | `/painel` neste app |
| Consultas ao banco | `src/lib/queries.ts` |
| Programação, traslado, serviços e avisos (exemplos) | `src/data/fair.ts` |
| Planta de exemplo | `src/pages/MapPage.tsx` |

As migrations ficam só no repositório do site: os dois projetos usam o mesmo banco.

## Regras principais

- Visitante sem login vê expositores, mapa, programação, hotéis e notícias.
- Produtos, orçamentos e reuniões exigem comprador **aprovado**. A regra está no banco (RLS).
- Plano é marcado manualmente em `exhibitors.plan`. Benefícios e limites ficam em `exhibitor_plans`.
- Produtos não têm preço.

## Dados de exemplo

`scripts/seed-demo.mjs` marca 4 expositores existentes com planos Pro/Avançado, cadastra produtos com o selo
"Exemplo" e cria três contas demo. Com `--remover`, desfaz tudo.

## Publicação

1. Aplicar a migration (`node --env-file=.env.local scripts/db-migrate.mjs`, no projeto do site).
2. Publicar o site (o `/admin/expositores` novo depende da migration).
3. Publicar este app na Vercel.
4. Supabase, Authentication, URL Configuration: incluir o endereço do app em **Redirect URLs**.
