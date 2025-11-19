# -------------------------------
# 1) STAGE DE BUILD
# -------------------------------
FROM node:24-alpine AS builder

# Cria diretório da aplicação
WORKDIR /usr/src/app

# Copia apenas arquivos de dependências para melhor cache
COPY package*.json ./

# Instala somente dependências necessárias pro build
RUN npm install

# Copia o resto da aplicação
COPY . .

# Compila o projeto NestJS
RUN npm run build


# -------------------------------
# 2) STAGE DE PRODUÇÃO
# -------------------------------
FROM node:24-alpine AS production

# Define NODE_ENV
ENV NODE_ENV=production

WORKDIR /usr/src/app

# Copia apenas os arquivos necessários para runtime
COPY package*.json ./

# Instala só dependências de produção
RUN npm install --omit=dev

# Copia o build gerado e arquivos necessários
COPY --from=builder /usr/src/app/dist ./dist

# Porta padrão do Nest
EXPOSE 3000

# Comando de inicialização
CMD ["node", "dist/main.js"]
