FROM node:18-alpine

WORKDIR /app

# Instalar dependencias del sistema
RUN apk add --no-cache python3 make g++

# Copiar código fuente
COPY . .

# Instalar dependencias
RUN npm install
RUN ls -la /app

# Para desarrollo, mantener root para evitar problemas de permisos con volumes

# Exponer puerto
EXPOSE 3000

# Comando por defecto
CMD ["npm", "start"]
