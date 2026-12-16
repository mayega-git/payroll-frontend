# Payroll Frontend

Application Next.js 16 autonome pour la gestion de la paie (**Payroll**).

## Prérequis

- Node.js 22+
- Redis (sessions serveur `iron-session` + `ioredis`)
- Accès au noyau KSM (`KSM_BASE_URL`, `KSM_CLIENT_ID`, `KSM_API_KEY`)

## Commandes

Depuis la racine du dépôt :
- `npm run dev:payroll` : démarrer en développement (port 3001)
- `npm run build:payroll` : build de production

Ou directement dans `apps/payroll/` :
- `npm run dev` / `npm run build` / `npm run typecheck` / `npm run lint`
