import { Router, Request, Response } from 'express';
import { config } from '../config';
import { Pool } from 'pg';
import { createError } from '../middleware/errorHandler';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
const pool = new Pool({
  host: config.database.host,
  port: config.database.port,
  database: config.database.name,
  user: config.database.user,
  password: config.database.password,
  ssl: config.database.ssl,
});

// Obtener todos los jugadores
router.get('/', async (req: Request, res: Response, next) => {
  try {
    const { search, country, page = 1, limit = 10 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT 
        p.id, p.first_name, p.last_name, p.birth_date, p.height, p.weight, 
        p.ranking_position, p.points, p.profile_image_url,
        p.country_id, c.name as country_name, c.code as country_code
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

    query += ` ORDER BY p.ranking_position ASC NULLS LAST, p.last_name ASC`;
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

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    next(error);
  }
});

// Obtener jugador por ID
router.get('/:id', async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT 
        p.id, p.first_name, p.last_name, p.birth_date, p.height, p.weight, 
        p.ranking_position, p.points, p.profile_image_url,
        p.country_id, c.name as country_name, c.code as country_code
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
    next(error);
  }
});

// Crear nuevo jugador (solo admin/editor)
router.post('/', authenticate, authorize(['admin', 'editor']), async (req: Request, res: Response, next) => {
  try {
    const { 
      firstName, 
      lastName, 
      countryId, 
      birthDate, 
      height, 
      weight, 
      playingHand, 
      bio, 
      rankingPoints, 
      currentRanking,
      // También aceptar snake_case del frontend
      first_name,
      last_name,
      country_id,
      birth_date,
      ranking_position,
      ranking_points
    } = req.body;

    // Usar snake_case si está disponible, sino camelCase
    const finalFirstName = first_name || firstName;
    const finalLastName = last_name || lastName;
    const finalCountryId = country_id || countryId;
    const finalBirthDate = birth_date || birthDate;
    const finalRankingPosition = ranking_position;
    const finalRankingPoints = ranking_points || rankingPoints;

    if (!finalFirstName || !finalLastName || !finalCountryId) {
      throw createError('Nombre, apellido y país son requeridos', 400);
    }

    const result = await pool.query(`
      INSERT INTO players (first_name, last_name, country, country_id, birth_date, height, weight, ranking_position, points, profile_image_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, first_name, last_name, country, country_id, birth_date, height, weight, ranking_position, points, profile_image_url, created_at
    `, [finalFirstName, finalLastName, 'ESP', finalCountryId, finalBirthDate, height, weight, finalRankingPosition || 0, finalRankingPoints || 0, 'https://via.placeholder.com/150']);

    res.status(201).json({
      success: true,
      message: 'Jugador creado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Actualizar jugador (solo admin/editor)
router.put('/:id', authenticate, authorize(['admin', 'editor']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;
    const { 
      firstName, 
      lastName, 
      countryId, 
      birthDate, 
      height, 
      weight, 
      playingHand, 
      bio, 
      rankingPoints, 
      currentRanking,
      // También aceptar snake_case del frontend
      first_name,
      last_name,
      country_id,
      birth_date,
      ranking_position,
      ranking_points
    } = req.body;

    // Usar snake_case si está disponible, sino camelCase
    const finalFirstName = first_name || firstName;
    const finalLastName = last_name || lastName;
    const finalCountryId = country_id || countryId;
    const finalBirthDate = birth_date || birthDate;
    const finalRankingPosition = ranking_position;
    const finalRankingPoints = ranking_points || rankingPoints;

    if (!finalFirstName || !finalLastName) {
      throw createError('Nombre y apellido son requeridos', 400);
    }

    const result = await pool.query(`
      UPDATE players 
      SET first_name = $1, last_name = $2, country_id = $3, birth_date = $4, 
          height = $5, weight = $6, ranking_position = $7, 
          points = $8, updated_at = CURRENT_TIMESTAMP
      WHERE id = $9
      RETURNING id, first_name, last_name, country, country_id, birth_date, height, weight, ranking_position, points, profile_image_url, updated_at
    `, [finalFirstName, finalLastName, finalCountryId, finalBirthDate, height, weight, finalRankingPoints, finalRankingPosition, id]);

    if (result.rows.length === 0) {
      throw createError('Jugador no encontrado', 404);
    }

    res.json({
      success: true,
      message: 'Jugador actualizado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Eliminar jugador (solo admin)
router.delete('/:id', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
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
    next(error);
  }
});

// Actualizar ranking de jugador (solo admin)
router.put('/:id/ranking', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;
    const { rankingPoints, currentRanking } = req.body;

    const result = await pool.query(`
      UPDATE players 
      SET ranking_position = $1, points = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING id, first_name, last_name, ranking_position, points
    `, [rankingPoints, rankingPoints, id]);

    if (result.rows.length === 0) {
      throw createError('Jugador no encontrado', 404);
    }

    res.json({
      success: true,
      message: 'Ranking actualizado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

export default router;