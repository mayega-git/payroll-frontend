# Payroll Frontend

Application Next.js 16 autonome pour la gestion de la paie (**Payroll**).

## Prérequis

- Node.js 22+
- Redis (sessions serveur `iron-session` + `ioredis`)
- Accès au noyau KSM (`KSM_BASE_URL`, `KSM_CLIENT_ID`, `KSM_API_KEY`)

## Commandes

Depuis ce dossier (`payroll-frontend/`) :
- `npm install` : installer les dépendances
- `npm run dev` : démarrer en développement sur le port **3001** (`http://localhost:3001`)
- `npm run build` : build de production (sortie `standalone`)
- `npm run start` : démarrer le build de production
- `npm run typecheck` : vérification TypeScript (`tsc --noEmit`)
- `npm run lint` : vérification ESLint
- `npm run format` : formatage Prettier
