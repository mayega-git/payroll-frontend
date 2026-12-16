# Front Payroll (Next.js 16) — image standalone autonome pour le serveur de prod.
# Build multi-étapes : deps -> builder -> runner minimal (node server.js).

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_APP_URL=https://payroll.yowyob.com
ARG NEXT_PUBLIC_APP_NAME="Payroll"
ARG NEXT_PUBLIC_DEFAULT_CURRENCY=XAF
ARG NEXT_PUBLIC_DEFAULT_LOCALE=fr
ARG NEXT_PUBLIC_SUPPORTED_LOCALES=fr,en
# Le tableau de bord de chaque front affiche un lien vers l'autre, lu dans
# cette variable. Next remplace la lecture par sa valeur pendant le build :
# sans ARG ni ENV ici, elle vaut undefined dans l'image et le lien disparaît
# sans erreur. La mettre dans le .env du serveur n'y change rien.
ARG NEXT_PUBLIC_HRM_APP_URL=https://hrm.yowyob.com
ENV NEXT_PUBLIC_APP_URL=$NEXT_PUBLIC_APP_URL \
    NEXT_PUBLIC_APP_NAME=$NEXT_PUBLIC_APP_NAME \
    NEXT_PUBLIC_DEFAULT_CURRENCY=$NEXT_PUBLIC_DEFAULT_CURRENCY \
    NEXT_PUBLIC_DEFAULT_LOCALE=$NEXT_PUBLIC_DEFAULT_LOCALE \
    NEXT_PUBLIC_SUPPORTED_LOCALES=$NEXT_PUBLIC_SUPPORTED_LOCALES \
    NEXT_PUBLIC_HRM_APP_URL=$NEXT_PUBLIC_HRM_APP_URL \
    KSM_BASE_URL=http://build.invalid \
    KSM_CLIENT_ID=build \
    KSM_API_KEY=build \
    SESSION_SECRET=build_build_build_build_build_build_32 \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
