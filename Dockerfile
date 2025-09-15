# Usa imagem oficial Node 22 slim para reduzir tamanho
FROM node:22-slim

# Cria e define diretório da aplicação
WORKDIR /app

# Copia arquivos de dependências para instalar mais rápido
COPY package*.json ./

# Instala dependências
RUN npm install --production

# Copia o restante do código
COPY . .

# Expor porta que a API usa (exemplo: 3000)
EXPOSE 3000

# Comando para rodar a aplicação
CMD ["node", "src/server.js"]
