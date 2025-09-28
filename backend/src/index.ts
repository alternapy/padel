import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { errorHandler } from './middleware/errorHandler';
import { config } from './config';

// Importar rutas
import authRoutes from './routes/auth';
import playerRoutes from './routes/players';
import tournamentRoutes from './routes/tournaments';
import countryRoutes from './routes/countries';
import newsRoutes from './routes/news';
import userRoutes from './routes/users';
import matchRoutes from './routes/matches';
import teamRoutes from './routes/teams';
import configRoutes from './routes/config';
import publicRoutes from './routes/public';

// Cargar variables de entorno
dotenv.config();

// Importar configuración de base de datos
import setupDatabase from './scripts/setup-database';

const app = express();
const PORT = config.server.port;

// Middleware
app.use(helmet());
app.use(cors({
  origin: config.server.frontendUrl,
  credentials: true
}));
app.use(morgan('combined'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas básicas
app.get('/', (req, res) => {
  res.json({ 
    message: 'Padel Manager API', 
    version: '1.0.0',
    status: 'running'
  });
});

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

// Rutas públicas específicas (antes de las autenticadas)
app.get('/api/players/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id)) || id === 'NaN' || id === 'undefined') {
      res.status(400).json({
        success: false,
        error: { message: 'ID de jugador inválido' }
      });
      return;
    }

    // Importar pool dinámicamente para evitar problemas de dependencias circulares
    const { pool } = await import('./config/db');
    
    const result = await pool.query(`
      SELECT
        p.id, p.first_name, p.last_name, p.country_id, p.birth_date,
        p.height, p.weight, p.playing_hand, p.current_ranking, p.ranking_points, p.profile_image, p.bio,
        c.name as country_name, c.code as country_code
      FROM players p
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: { message: 'Jugador no encontrado' }
      });
      return;
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching public player:', error);
    const { createError } = await import('./middleware/errorHandler');
    next(createError('Error al obtener jugador', 500));
  }
});

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/players', playerRoutes);
app.use('/api/tournaments', tournamentRoutes);
app.use('/api/countries', countryRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/users', userRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/config', configRoutes);

// Rutas públicas (sin autenticación requerida)
app.use('/api/public', publicRoutes);

// Middleware de manejo de errores
app.use(errorHandler);

// Función para iniciar el servidor
const startServer = async () => {
  try {
    // Configurar base de datos
    await setupDatabase();
    
    // Iniciar servidor
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Servidor ejecutándose en puerto ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
      console.log(`🔐 Auth endpoints: http://localhost:${PORT}/api/auth`);
      console.log(`👥 Players endpoints: http://localhost:${PORT}/api/players`);
      console.log(`🏆 Tournaments endpoints: http://localhost:${PORT}/api/tournaments`);
      console.log(`🌍 Countries endpoints: http://localhost:${PORT}/api/countries`);
      console.log(`📰 News endpoints: http://localhost:${PORT}/api/news`);
      console.log(`👤 Users endpoints: http://localhost:${PORT}/api/users`);
      console.log(`🎾 Matches endpoints: http://localhost:${PORT}/api/matches`);
      console.log(`👥 Teams endpoints: http://localhost:${PORT}/api/teams`);
      console.log(`⚙️ Config endpoints: http://localhost:${PORT}/api/config`);
    });
  } catch (error) {
    console.error('❌ Error iniciando servidor:', error);
    process.exit(1);
  }
};

// Iniciar el servidor
startServer();