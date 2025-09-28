#!/bin/bash

# Script para desplegar el proyecto Padel Manager en Docker

echo "🚀 Iniciando despliegue del proyecto Padel Manager..."

# Detener contenedores existentes si los hay
echo "🛑 Deteniendo contenedores existentes..."
docker-compose down

# Eliminar imágenes anteriores para forzar rebuild
echo "🗑️ Eliminando imágenes anteriores..."
docker-compose build --no-cache

# Construir y levantar los servicios
echo "🔨 Construyendo y levantando servicios..."
docker-compose up -d

# Esperar a que los servicios estén listos
echo "⏳ Esperando a que los servicios estén listos..."
sleep 10

# Verificar estado de los servicios
echo "📊 Estado de los servicios:"
docker-compose ps

# Mostrar logs del backend
echo "📝 Logs del backend:"
docker-compose logs backend

echo ""
echo "✅ Despliegue completado!"
echo ""
echo "🌐 Servicios disponibles:"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:3001"
echo "   Base de datos: localhost:5432"
echo "   Redis:    localhost:6379"
echo ""
echo "🔍 Para ver logs en tiempo real:"
echo "   docker-compose logs -f"
echo ""
echo "🛑 Para detener los servicios:"
echo "   docker-compose down"
