# Altamayyuz store with server-side Word -> PDF conversion.
# LibreOffice converts the single uploaded Word file to PDF automatically,
# preserving the document layout for the watermarked preview and delivery.
FROM node:22-trixie-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
       libreoffice-writer \
       fonts-noto-core \
       fonts-noto-ui-core \
       fonts-liberation \
       fonts-crosextra-carlito \
       fonts-crosextra-caladea \
       fonts-dejavu-core \
       fontconfig \
       ca-certificates \
  && fc-cache -f \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN corepack enable

COPY package.json pnpm-lock.yaml ./
COPY patches ./patches
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "dist/index.js"]
