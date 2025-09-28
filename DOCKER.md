# 🐳 Despliegue con Docker

Este documento explica cómo desplegar el proyecto Padel Manager usando Docker.

## 📋 Requisitos Previos

- Docker
- Docker Compose

## 🚀 Despliegue Rápido

### Opción 1: Script Automático (Recomendado)

```bash
# Ejecutar el script de despliegue
./docker-deploy.sh
```

### Opción 2: Comandos Manuales

```bash
# 1. Detener contenedores existentes
docker-compose down

# 2. Construir y levantar servicios
docker-compose up -d --build

# 3. Ver logs
docker-compose logs -f
```

## 🌐 Servicios Disponibles

Una vez desplegado, los siguientes servicios estarán disponibles:

| Servicio | URL | Descripción |
|----------|-----|-------------|
| Frontend | http://localhost:3000 | Aplicación React |
| Backend | http://localhost:3001 | API REST |
| Base de Datos | localhost:5432 | PostgreSQL |
| Redis | localhost:6379 | Cache |

## 🔧 Configuración

### Variables de Entorno

Las variables de entorno se configuran en `docker-compose.yml`:

```yaml
environment:
  NODE_ENV: production
  DB_HOST: postgres
  DB_PORT: 5432
  DB_NAME: padel_db
  DB_USER: padel_user
  DB_PASSWORD: padel_password
  REDIS_URL: redis://redis:6379
  JWT_SECRET: tu_jwt_secret_super_secreto
```

### Puertos

- **3000**: Frontend React
- **3001**: Backend API
- **5432**: PostgreSQL
- **6379**: Redis

## 📊 Gestión de Servicios

### Ver Estado de Servicios

```bash
docker-compose ps
```

### Ver Logs

```bash
# Todos los servicios
docker-compose logs -f

# Servicio específico
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
```

### Reiniciar Servicios

```bash
# Reiniciar todos los servicios
docker-compose restart

# Reiniciar servicio específico
docker-compose restart backend
```

### Detener Servicios

```bash
# Detener sin eliminar volúmenes
docker-compose down

# Detener y eliminar volúmenes (CUIDADO: Elimina datos)
docker-compose down -v
```

## 🗄️ Base de Datos

### Inicialización Automática

La base de datos se inicializa automáticamente usando `backend/database/init.sql` que incluye:

- Creación de todas las tablas
- Datos de ejemplo (países, usuarios, jugadores, equipos, partidos)
- Configuraciones del sistema

### Acceso Directo a la Base de Datos

```bash
# Conectar a PostgreSQL
docker exec -it padel_postgres psql -U padel_user -d padel_db

# Ejecutar consultas
docker exec -i padel_postgres psql -U padel_user -d padel_db -c "SELECT * FROM players;"
```

## 🐛 Solución de Problemas

### Problemas Comunes

1. **Puerto en uso**:
   ```bash
   # Verificar qué está usando el puerto
   lsof -i :3000
   lsof -i :3001
   ```

2. **Error de permisos**:
   ```bash
   # Cambiar permisos del script
   chmod +x docker-deploy.sh
   ```

3. **Contenedores no inician**:
   ```bash
   # Ver logs detallados
   docker-compose logs
   
   # Reconstruir sin cache
   docker-compose build --no-cache
   ```

### Limpieza Completa

```bash
# Detener y eliminar todo
docker-compose down -v --rmi all

# Limpiar sistema Docker
docker system prune -a
```

## 📈 Monitoreo

### Ver Uso de Recursos

```bash
# Estadísticas de contenedores
docker stats

# Información detallada
docker-compose top
```

### Health Checks

Los servicios incluyen health checks automáticos:

- PostgreSQL: Verificación de conexión
- Backend: Endpoint `/api/health`
- Frontend: Verificación de puerto

## 🔒 Seguridad

### Cambiar JWT Secret

Editar `docker-compose.yml`:

```yaml
environment:
  JWT_SECRET: tu_nuevo_jwt_secret_muy_seguro
```

### Cambiar Credenciales de Base de Datos

```yaml
postgres:
  environment:
    POSTGRES_PASSWORD: nueva_password_segura
```

## 📝 Notas Importantes

- El frontend se conecta al backend usando `http://localhost:3001/api`
- Los datos persisten en volúmenes Docker
- El `init.sql` se ejecuta automáticamente en la primera inicialización
- Para desarrollo, usar `npm run dev` en lugar de Docker
