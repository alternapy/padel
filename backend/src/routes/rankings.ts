import { Router } from 'express';
import { query } from '../config/database';
import { createError } from '../middleware/errorHandler';

const router = Router();

// Obtener rankings
router.get('/', async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      category = 'singles',
      date,
      country
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);
    
    let whereClause = 'WHERE r.category = $1';
    const params: any[] = [category];
    let paramCount = 1;

    if (date) {
      paramCount++;
      whereClause += ` AND r.ranking_date = $${paramCount}`;
      params.push(date);
    } else {
      // Si no se especifica fecha, usar la más reciente
      whereClause += ` AND r.ranking_date = (
        SELECT MAX(ranking_date) FROM rankings WHERE category = $1
      )`;
    }

    if (country) {
      paramCount++;
      whereClause += ` AND c.code = $${paramCount}`;
      params.push(country);
    }

    const rankingsQuery = `
      SELECT 
        r.position,
        r.points,
        r.previous_position,
        r.previous_points,
        r.ranking_date,
        p.id as player_id,
        p.first_name,
        p.last_name,
        p.profile_image_url,
        c.name as country_name,
        c.code as country_code,
        c.flag_url,
        CASE 
          WHEN r.previous_position IS NULL THEN 0
          WHEN r.previous_position > r.position THEN r.previous_position - r.position
          WHEN r.previous_position < r.position THEN r.previous_position - r.position
          ELSE 0
        END as position_change,
        CASE 
          WHEN r.previous_points IS NULL THEN 0
          ELSE r.points - r.previous_points
        END as points_change
      FROM rankings r
      JOIN players p ON r.player_id = p.id
      LEFT JOIN countries c ON p.country_id = c.id
      ${whereClause}
      ORDER BY r.position ASC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;

    params.push(Number(limit), offset);

    const rankings = await query(rankingsQuery, params);

    // Query para contar total
    const countQuery = `
      SELECT COUNT(*) as total
      FROM rankings r
      JOIN players p ON r.player_id = p.id
      LEFT JOIN countries c ON p.country_id = c.id
      ${whereClause}
    `;

    const countResult = await query(countQuery, params.slice(0, -2));
    const total = parseInt(countResult.rows[0].total);

    res.json({
      success: true,
      data: {
        rankings: rankings.rows,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// Obtener ranking de un jugador específico
router.get('/player/:playerId', async (req, res, next) => {
  try {
    const { playerId } = req.params;
    const { category = 'singles', limit = 52 } = req.query; // 52 semanas = 1 año

    const rankingQuery = `
      SELECT 
        r.position,
        r.points,
        r.previous_position,
        r.previous_points,
        r.ranking_date,
        p.first_name,
        p.last_name,
        p.profile_image_url,
        c.name as country_name,
        c.code as country_code,
        c.flag_url,
        CASE 
          WHEN r.previous_position IS NULL THEN 0
          WHEN r.previous_position > r.position THEN r.previous_position - r.position
          WHEN r.previous_position < r.position THEN r.previous_position - r.position
          ELSE 0
        END as position_change,
        CASE 
          WHEN r.previous_points IS NULL THEN 0
          ELSE r.points - r.previous_points
        END as points_change
      FROM rankings r
      JOIN players p ON r.player_id = p.id
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE r.player_id = $1 AND r.category = $2
      ORDER BY r.ranking_date DESC
      LIMIT $3
    `;

    const result = await query(rankingQuery, [playerId, category, Number(limit)]);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
});

// Obtener fechas de rankings disponibles
router.get('/dates', async (req, res, next) => {
  try {
    const { category = 'singles' } = req.query;

    const datesQuery = `
      SELECT DISTINCT ranking_date
      FROM rankings
      WHERE category = $1
      ORDER BY ranking_date DESC
    `;

    const result = await query(datesQuery, [category]);

    res.json({
      success: true,
      data: result.rows.map((row: any) => row.ranking_date)
    });
  } catch (error) {
    next(error);
  }
});

// Obtener top 10
router.get('/top-10', async (req, res, next) => {
  try {
    const { category = 'singles' } = req.query;

    const top10Query = `
      SELECT 
        r.position,
        r.points,
        r.previous_position,
        r.previous_points,
        p.id as player_id,
        p.first_name,
        p.last_name,
        p.profile_image_url,
        c.name as country_name,
        c.code as country_code,
        c.flag_url,
        CASE 
          WHEN r.previous_position IS NULL THEN 0
          WHEN r.previous_position > r.position THEN r.previous_position - r.position
          WHEN r.previous_position < r.position THEN r.previous_position - r.position
          ELSE 0
        END as position_change
      FROM rankings r
      JOIN players p ON r.player_id = p.id
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE r.category = $1 
        AND r.ranking_date = (
          SELECT MAX(ranking_date) FROM rankings WHERE category = $1
        )
        AND r.position <= 10
      ORDER BY r.position ASC
    `;

    const result = await query(top10Query, [category]);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
});

export default router;

