# Padel Manager

Una plataforma moderna para el seguimiento del pádel profesional, inspirada en la ATP Tour. Incluye rankings, torneos, partidos en vivo, estadísticas y noticias.

## 🚀 Características

- **Rankings Mundiales**: Clasificación oficial de jugadores individuales y dobles
- **Torneos**: Gestión completa de torneos con información detallada
- **Partidos en Vivo**: Seguimiento de partidos con actualizaciones en tiempo real
- **Estadísticas**: Análisis detallado de rendimiento de jugadores
- **Noticias**: Sección de noticias y actualizaciones del mundo del pádel
- **Interfaz Moderna**: Diseño responsive inspirado en ATP Tour
- **Autenticación**: Sistema de login y registro de usuarios
- **API RESTful**: Backend completo con documentación

## 🛠️ Tecnologías

### Backend
- **Node.js** con **Express** y **TypeScript**
- **PostgreSQL** como base de datos principal
- **Redis** para caché y sesiones
- **JWT** para autenticación
- **Socket.io** para actualizaciones en tiempo real
- **Prisma** como ORM (opcional)

### Frontend
- **React 18** con **TypeScript**
- **Tailwind CSS** para estilos
- **React Router** para navegación
- **React Query** para gestión de estado del servidor
- **React Hook Form** para formularios
- **Framer Motion** para animaciones
- **Lucide React** para iconos

### Infraestructura
- **Docker** y **Docker Compose**
- **Nginx** como proxy reverso
- **PostgreSQL** 15
- **Redis** 7

## 📋 Requisitos Previos

- Docker y Docker Compose
- Node.js 18+ (para desarrollo local)
- Git

## 🚀 Instalación y Configuración

### 1. Clonar el repositorio

```bash
git clone <repository-url>
cd padel
```

### 2. Configurar variables de entorno

```bash
# Backend
cp backend/env.example backend/.env

# Editar las variables según tu configuración
nano backend/.env
```

### 3. Iniciar con Docker Compose

```bash
# Construir e iniciar todos los servicios
docker-compose up --build

# O en modo detached
docker-compose up -d --build
```

### 4. Acceder a la aplicación

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Base de datos**: localhost:5432
- **Redis**: localhost:6379

## 🏗️ Estructura del Proyecto

```
padel/
├── backend/                 # Backend Node.js
│   ├── src/
│   │   ├── config/         # Configuración de DB y Redis
│   │   ├── middleware/      # Middleware personalizado
│   │   ├── routes/         # Rutas de la API
│   │   └── index.ts        # Punto de entrada
│   ├── database/
│   │   └── init.sql        # Script de inicialización de DB
│   ├── Dockerfile
│   └── package.json
├── frontend/               # Frontend React
│   ├── src/
│   │   ├── components/     # Componentes reutilizables
│   │   ├── pages/         # Páginas de la aplicación
│   │   ├── contexts/      # Contextos de React
│   │   ├── services/      # Servicios de API
│   │   └── App.tsx        # Componente principal
│   ├── Dockerfile
│   └── package.json
├── nginx/                  # Configuración de Nginx
│   └── nginx.conf
├── docker-compose.yml      # Configuración de Docker Compose
└── README.md
```

## 🗄️ Base de Datos

### Tablas Principales

- **players**: Información de jugadores
- **tournaments**: Torneos y competiciones
- **matches**: Partidos y resultados
- **rankings**: Clasificaciones mundiales
- **countries**: Países y banderas
- **users**: Usuarios del sistema
- **news**: Noticias y artículos

### Inicializar datos de prueba

```bash
# Conectar a la base de datos
docker-compose exec postgres psql -U padel_user -d padel_db

# Ejecutar scripts de datos de prueba (si existen)
\i /docker-entrypoint-initdb.d/seed_data.sql
```

## 🔧 Desarrollo

### Backend

```bash
cd backend

# Instalar dependencias
npm install

# Modo desarrollo con hot reload
npm run dev

# Construir para producción
npm run build

# Ejecutar tests
npm test
```

### Frontend

```bash
cd frontend

# Instalar dependencias
npm install

# Modo desarrollo
npm start

# Construir para producción
npm run build
```

## 📚 API Endpoints

### Autenticación
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/register` - Registrarse
- `GET /api/auth/profile` - Obtener perfil
- `PUT /api/auth/profile` - Actualizar perfil

### Jugadores
- `GET /api/players` - Listar jugadores
- `GET /api/players/:id` - Obtener jugador
- `POST /api/players` - Crear jugador (admin)
- `PUT /api/players/:id` - Actualizar jugador (admin)

### Torneos
- `GET /api/tournaments` - Listar torneos
- `GET /api/tournaments/:id` - Obtener torneo
- `POST /api/tournaments` - Crear torneo (admin)

### Partidos
- `GET /api/matches` - Listar partidos
- `GET /api/matches/:id` - Obtener partido
- `POST /api/matches` - Crear partido (admin)
- `PUT /api/matches/:id/result` - Actualizar resultado (admin)

### Rankings
- `GET /api/rankings` - Listar rankings
- `GET /api/rankings/top-10` - Top 10 jugadores
- `GET /api/rankings/player/:id` - Ranking de jugador

## 🎨 Personalización

### Colores y Tema

Los colores se pueden personalizar en `frontend/tailwind.config.js`:

```javascript
theme: {
  extend: {
    colors: {
      primary: {
        // Colores principales
      },
      secondary: {
        // Colores secundarios
      }
    }
  }
}
```

### Componentes

Los componentes están en `frontend/src/components/` y son completamente reutilizables.

## 🚀 Despliegue en Producción

### 1. Configurar variables de entorno

```bash
# Backend
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@host:port/db
REDIS_URL=redis://host:port
JWT_SECRET=your_production_secret

# Frontend
REACT_APP_API_URL=https://your-api-domain.com
```

### 2. Construir imágenes

```bash
docker-compose -f docker-compose.prod.yml build
```

### 3. Desplegar

```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 🔒 Seguridad

- Autenticación JWT con tokens seguros
- Rate limiting en endpoints críticos
- Validación de entrada en todos los endpoints
- Headers de seguridad configurados
- CORS configurado correctamente

## 📊 Monitoreo

- Logs centralizados con Docker
- Health checks en todos los servicios
- Métricas de rendimiento (opcional)

## 🤝 Contribución

1. Fork el proyecto
2. Crear una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir un Pull Request

## 📝 Licencia

Este proyecto está bajo la Licencia MIT. Ver `LICENSE` para más detalles.

## 📞 Soporte

Para soporte o preguntas, por favor abre un issue en el repositorio.

## 🙏 Agradecimientos

- Inspirado en la ATP Tour
- Iconos de Lucide React
- Diseño con Tailwind CSS
- Backend con Node.js y Express

