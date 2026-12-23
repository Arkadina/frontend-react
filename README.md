# Highus: app

Área logada e autenticação do Highus: painel, questões, listas, simulados, redações, desempenho, perfil, planos e admin.
O site público (landing, banco de questões aberto) fica em outro projeto, o `frontend-next`, e usa o mesmo design system.

Vite, React 19, TypeScript, React Router, Tailwind 4, shadcn/ui (Base UI), Supabase, TanStack Query e Zustand.

## Rodar

```bash
cp .env.example .env   # preencha as chaves
npm install
npm run dev
```

| Comando           | O que faz                      |
| ----------------- | ------------------------------ |
| `npm run dev`     | Servidor local                 |
| `npm run build`   | Checa os tipos e gera o `dist` |
| `npm run lint`    | ESLint                         |
| `npm run preview` | Serve o `dist`                 |

## Pastas

- `src/routes`: rotas e proteção de acesso.
- `src/layouts`: estrutura do app (menu lateral, topo) e das telas de autenticação.
- `src/pages/<área>`: cada página com seus componentes.
- `src/components/ui`: componentes do shadcn. `src/components/shared`: peças usadas por mais de uma página.
- `src/providers`, `src/stores`, `src/hooks`: sessão, estado e dados.
- `api`: funções do servidor (só a que gera o PDF das listas).

## PDF das listas

`POST /api/pdf` abre um Chrome sem janela e imprime a lista. Em desenvolvimento ele usa o Chrome instalado na máquina;
se ele estiver em outro lugar, defina `CHROME_PATH`. Na Vercel, a função baixa o próprio Chromium.

## Publicar

- Defina na Vercel as mesmas variáveis do `.env.example`.
- No Supabase, em Authentication > URL Configuration, inclua `https://<domínio do app>/auth/callback` e
  `http://localhost:5173/auth/callback` nas Redirect URLs. Sem isso, o login com Google e a troca de senha não voltam para o app.
- Tudo que começa com `VITE_` vai para o navegador. Não coloque segredos nessas variáveis.
