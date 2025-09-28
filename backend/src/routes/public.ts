import { Router, Request, Response, NextFunction } from 'express';
import { pool } from '../config/db';
import { createError } from '../middleware/errorHandler';

const router = Router();

// GET /api/public/players - Obtener lista básica de jugadores para páginas públicas
router.get('/players', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      page = 1,
      limit = 50,
      search
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT
        p.id, p.first_name, p.last_name, p.country_id, p.birth_date,
        p.height, p.weight, p.playing_hand, p.current_ranking, p.ranking_points, p.profile_image, p.bio,
        c.name as country_name, c.code as country_code
      FROM players p
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE 1=1
    `;

    const queryParams: any[] = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      query += ` AND (p.first_name ILIKE $${paramCount} OR p.last_name ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    query += ` ORDER BY p.current_ranking ASC NULLS LAST, p.last_name ASC`;
    query += ` LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(Number(limit), offset);

    const result = await pool.query(query, queryParams);

    // Contar total de registros
    let countQuery = `
      SELECT COUNT(*) as total
      FROM players p
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE 1=1
    `;

    const countParams: any[] = [];
    let countParamCount = 0;

    if (search) {
      countParamCount++;
      countQuery += ` AND (p.first_name ILIKE $${countParamCount} OR p.last_name ILIKE $${countParamCount})`;
      countParams.push(`%${search}%`);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);
    const pages = Math.ceil(total / Number(limit));

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages
      }
    });
  } catch (error) {
    console.error('Error fetching public players:', error);
    next(createError('Error al obtener jugadores', 500));
  }
});

// GET /api/public/players/:id - Obtener un jugador específico para páginas públicas
router.get('/players/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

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
    next(createError('Error al obtener jugador', 500));
  }
});

// GET /api/public/matches/:id - Obtener un partido específico para páginas públicas
router.get('/matches/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT
        m.id, m.tournament_id, m.round, m.court, m.scheduled_date, m.status,
        m.is_doubles, m.winner_id, m.score, m.duration_minutes,
        m.actual_start_date, m.actual_end_date,
        t.name as tournament_name, t.location as tournament_city, t.category as tournament_surface,
        w.first_name as winner_first_name, w.last_name as winner_last_name,
        w.profile_image as winner_image,
        c1.name as winner_country_name, c1.code as winner_country_code, c1.flag_url as winner_country_flag,
        array_agg(
          json_build_object(
            'id', p.id,
            'first_name', p.first_name,
            'last_name', p.last_name,
            'profile_image', p.profile_image,
            'country_name', c2.name,
            'country_code', c2.code,
            'country_flag', c2.flag_url,
            'is_winner', mp.is_winner,
            'seed', mp.seed
          )
        ) as participants
      FROM matches m
      LEFT JOIN tournaments t ON m.tournament_id = t.id
      LEFT JOIN players w ON m.winner_id = w.id
      LEFT JOIN countries c1 ON w.country_id = c1.id
      LEFT JOIN match_participants mp ON m.id = mp.match_id
      LEFT JOIN players p ON mp.player_id = p.id
      LEFT JOIN countries c2 ON p.country_id = c2.id
      WHERE m.id = $1
      GROUP BY m.id, t.name, t.location, t.category, w.first_name, w.last_name,
               w.profile_image, c1.name, c1.code, c1.flag_url
    `, [id]);

    if (result.rows.length === 0) {
      res.status(404).json({
        success: false,
        error: { message: 'Partido no encontrado' }
      });
      return;
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching public match:', error);
    next(createError('Error al obtener partido', 500));
  }
});

// GET /api/public/matches - Obtener lista básica de partidos para páginas públicas
router.get('/matches', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      page = 1,
      limit = 20,
      status = 'all'
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT
        m.id, m.tournament_id, m.round, m.court, m.scheduled_date, m.status,
        m.is_doubles, m.winner_id, m.score, m.duration_minutes,
        t.name as tournament_name, t.location as tournament_city, t.category as tournament_surface,
        array_agg(
          json_build_object(
            'id', p.id,
            'first_name', p.first_name,
            'last_name', p.last_name,
            'country_name', c.name,
            'seed', mp.seed,
            'is_winner', mp.is_winner
          )
        ) as participants
      FROM matches m
      LEFT JOIN tournaments t ON m.tournament_id = t.id
      LEFT JOIN match_participants mp ON m.id = mp.match_id
      LEFT JOIN players p ON mp.player_id = p.id
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE 1=1
    `;

    const queryParams: any[] = [];
    let paramCount = 0;

    if (status !== 'all') {
      paramCount++;
      query += ` AND m.status = $${paramCount}`;
      queryParams.push(status);
    }

    query += ` GROUP BY m.id, t.name, t.location, t.category`;
    query += ` ORDER BY m.scheduled_date DESC`;
    query += ` LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(Number(limit), offset);

    const result = await pool.query(query, queryParams);

    // Contar total de registros
    let countQuery = `
      SELECT COUNT(*) as total
      FROM matches m
      WHERE 1=1
    `;

    const countParams: any[] = [];
    let countParamCount = 0;

    if (status !== 'all') {
      countParamCount++;
      countQuery += ` AND m.status = $${countParamCount}`;
      countParams.push(status);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);
    const pages = Math.ceil(total / Number(limit));

    res.json({
      success: true,
      data: {
        matches: result.rows,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages
        }
      }
    });
  } catch (error) {
    console.error('Error fetching public matches:', error);
    next(createError('Error al obtener partidos', 500));
  }
});

// GET /api/public/rankings - Obtener rankings para páginas públicas
router.get('/rankings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query(`
      SELECT
        p.id, p.first_name, p.last_name, p.country_id,
        p.current_ranking, p.ranking_points, p.profile_image, p.bio,
        c.name as country_name, c.code as country_code
      FROM players p
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE p.current_ranking IS NOT NULL AND p.ranking_points > 0
      ORDER BY p.current_ranking ASC, p.ranking_points DESC
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching rankings:', error);
    next(createError('Error al obtener rankings', 500));
  }
});

// Endpoint adicional para compatibilidad con el frontend
// GET /api/public/player/:id - Alias para /api/public/players/:id
router.get('/player/:id', async (req: Request, res: Response, next: NextFunction) => {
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
    next(createError('Error al obtener jugador', 500));
  }
});

export default router;