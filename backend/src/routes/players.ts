import { Router, Request, Response, NextFunction } from 'express';
import { pool } from '../config/db';
import { authenticate, authorize } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';

const router = Router();

// GET /api/players - Obtener lista de jugadores con filtros y paginación
router.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search, 
      country, 
      minRanking, 
      maxRanking 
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

    if (country) {
      paramCount++;
      query += ` AND c.code = $${paramCount}`;
      queryParams.push(country);
    }

    if (minRanking) {
      paramCount++;
      query += ` AND p.current_ranking >= $${paramCount}`;
      queryParams.push(Number(minRanking));
    }

    if (maxRanking) {
      paramCount++;
      query += ` AND p.current_ranking <= $${paramCount}`;
      queryParams.push(Number(maxRanking));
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

    if (country) {
      countParamCount++;
      countQuery += ` AND c.code = $${countParamCount}`;
      countParams.push(country);
    }

    if (minRanking) {
      countParamCount++;
      countQuery += ` AND p.ranking_position >= $${countParamCount}`;
      countParams.push(Number(minRanking));
    }

    if (maxRanking) {
      countParamCount++;
      countQuery += ` AND p.ranking_position <= $${countParamCount}`;
      countParams.push(Number(maxRanking));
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
    console.error('Error fetching players:', error);
    next(createError('Error al obtener jugadores', 500));
  }
});

// GET /api/players/:id - Obtener un jugador específico
router.get('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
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
        p.id, p.first_name, p.last_name, p.country, p.country_id, p.birth_date, 
        p.height, p.weight, p.playing_hand, p.current_ranking, p.ranking_points, p.profile_image, p.bio,
        c.name as country_name, c.code as country_code
      FROM players p
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      throw createError('Jugador no encontrado', 404);
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching player:', error);
    next(createError('Error al obtener jugador', 500));
  }
});

// POST /api/players - Crear nuevo jugador
router.post('/', authenticate, authorize(['admin', 'editor']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      firstName,
      lastName,
      countryId,
      birthDate,
      height,
      weight,
      rankingPosition,
      rankingPoints,
      profileImageUrl,
      playingHand,
      bio
    } = req.body;

    if (!firstName || !lastName || !countryId) {
      throw createError('Nombre, apellido y país son requeridos', 400);
    }

    // Obtener el código del país
    const countryResult = await pool.query('SELECT code FROM countries WHERE id = $1', [countryId]);
    if (countryResult.rows.length === 0) {
      throw createError('País no encontrado', 400);
    }
    const countryCode = countryResult.rows[0].code;

    const result = await pool.query(`
      INSERT INTO players (first_name, last_name, country_id, birth_date, height, weight, playing_hand, current_ranking, ranking_points, profile_image, bio)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id, first_name, last_name, country_id, birth_date, height, weight, playing_hand, current_ranking, ranking_points, profile_image, bio, created_at
    `, [firstName, lastName, countryId, birthDate, height, weight, playingHand || 'right', rankingPosition || 0, rankingPoints || 0, profileImageUrl || 'https://via.placeholder.com/150', bio || '']);

    res.status(201).json({
      success: true,
      message: 'Jugador creado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating player:', error);
    next(createError('Error al crear jugador', 500));
  }
});

// PUT /api/players/:id - Actualizar jugador
router.put('/:id', authenticate, authorize(['admin', 'editor']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const {
      firstName,
      lastName,
      countryId,
      birthDate,
      height,
      weight,
      rankingPosition,
      rankingPoints,
      profileImageUrl
    } = req.body;

    if (!firstName || !lastName) {
      throw createError('Nombre y apellido son requeridos', 400);
    }

    let countryCode = null;
    if (countryId) {
      const countryResult = await pool.query('SELECT code FROM countries WHERE id = $1', [countryId]);
      if (countryResult.rows.length === 0) {
        throw createError('País no encontrado', 400);
      }
      countryCode = countryResult.rows[0].code;
    }

    const result = await pool.query(`
      UPDATE players 
      SET first_name = $1, last_name = $2, 
          ${countryCode ? 'country = $3, country_id = $4, ' : ''}
          birth_date = $${countryCode ? '5' : '3'}, 
          height = $${countryCode ? '6' : '4'}, 
          weight = $${countryCode ? '7' : '5'}, 
          ranking_position = $${countryCode ? '8' : '6'}, 
          points = $${countryCode ? '9' : '7'}, 
          ${profileImageUrl ? 'profile_image = $' + (countryCode ? '10' : '8') + ', ' : ''}
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $${countryCode ? (profileImageUrl ? '11' : '10') : (profileImageUrl ? '9' : '8')}
      RETURNING id, first_name, last_name, country_id, birth_date, height, weight, playing_hand, current_ranking, ranking_points, profile_image, bio, updated_at
    `, countryCode ? 
      [firstName, lastName, countryCode, countryId, birthDate, height, weight, rankingPosition, rankingPoints, profileImageUrl, id] :
      [firstName, lastName, birthDate, height, weight, rankingPosition, rankingPoints, profileImageUrl, id].filter(p => p !== undefined)
    );

    if (result.rows.length === 0) {
      throw createError('Jugador no encontrado', 404);
    }

    res.json({
      success: true,
      message: 'Jugador actualizado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating player:', error);
    next(createError('Error al actualizar jugador', 500));
  }
});

// DELETE /api/players/:id - Eliminar jugador
router.delete('/:id', authenticate, authorize(['admin']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const result = await pool.query('DELETE FROM players WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      throw createError('Jugador no encontrado', 404);
    }

    res.json({
      success: true,
      message: 'Jugador eliminado exitosamente'
    });
  } catch (error) {
    console.error('Error deleting player:', error);
    next(createError('Error al eliminar jugador', 500));
  }
});

// PUT /api/players/:id/ranking - Actualizar ranking de jugador
router.put('/:id/ranking', authenticate, authorize(['admin', 'editor']), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { rankingPosition, rankingPoints } = req.body;

    const result = await pool.query(`
      UPDATE players 
      SET ranking_position = $1, points = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING id, first_name, last_name, ranking_position, points
    `, [rankingPosition, rankingPoints, id]);

    if (result.rows.length === 0) {
      throw createError('Jugador no encontrado', 404);
    }

    res.json({
      success: true,
      message: 'Ranking actualizado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating ranking:', error);
    next(createError('Error al actualizar ranking', 500));
  }
});

export default router;
