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

// Obtener todos los torneos
router.get('/', async (req: Request, res: Response, next) => {
  try {
    const { status, category, search, page = 1, limit = 10 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT 
        t.id, t.name, t.location, t.start_date, t.end_date, t.prize_money, 
        t.currency, t.category, t.status, t.description, t.country_id,
        c.name as country_name, c.code as country_code
      FROM tournaments t
      LEFT JOIN countries c ON t.country_id = c.id
      WHERE 1=1
    `;
    const queryParams: any[] = [];
    let paramCount = 0;

    if (status && status !== 'all') {
      paramCount++;
      query += ` AND t.status = $${paramCount}`;
      queryParams.push(status);
    }

    if (category) {
      paramCount++;
      query += ` AND t.category = $${paramCount}`;
      queryParams.push(category);
    }

    if (search) {
      paramCount++;
      query += ` AND (t.name ILIKE $${paramCount} OR t.location ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    query += ` ORDER BY t.start_date DESC`;
    query += ` LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(Number(limit), offset);

    const result = await pool.query(query, queryParams);

    // Contar total de registros
    let countQuery = `
      SELECT COUNT(*) as total
      FROM tournaments t
      LEFT JOIN countries c ON t.country_id = c.id
      WHERE 1=1
    `;
    const countParams: any[] = [];
    let countParamCount = 0;

    if (status && status !== 'all') {
      countParamCount++;
      countQuery += ` AND t.status = $${countParamCount}`;
      countParams.push(status);
    }

    if (category) {
      countParamCount++;
      countQuery += ` AND t.category = $${countParamCount}`;
      countParams.push(category);
    }

    if (search) {
      countParamCount++;
      countQuery += ` AND (t.name ILIKE $${countParamCount} OR t.location ILIKE $${countParamCount})`;
      countParams.push(`%${search}%`);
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

// Obtener torneo por ID
router.get('/:id', async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT 
        t.id, t.name, t.location, t.start_date, t.end_date, t.prize_money, 
        t.currency, t.category, t.status, t.description, t.country_id,
        c.name as country_name, c.code as country_code
      FROM tournaments t
      LEFT JOIN countries c ON t.country_id = c.id
      WHERE t.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      throw createError('Torneo no encontrado', 404);
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Crear nuevo torneo (solo admin/editor)
router.post('/', authenticate, authorize(['admin', 'editor']), async (req: Request, res: Response, next) => {
  try {
    const {
      name,
      location,
      countryId,
      startDate,
      endDate,
      prizeMoney,
      currency,
      category,
      description,
      // También aceptar snake_case del frontend
      country_id,
      start_date,
      end_date,
      prize_money
    } = req.body;

    // Usar snake_case si está disponible, sino camelCase
    const finalCountryId = country_id || countryId;
    const finalStartDate = start_date || startDate;
    const finalEndDate = end_date || endDate;
    const finalPrizeMoney = prize_money || prizeMoney;

    // Validación específica de campos
    if (!name || name.trim() === '') {
      throw createError('El nombre del torneo es requerido', 400);
    }
    if (!location || location.trim() === '') {
      throw createError('La ubicación es requerida', 400);
    }
    if (!finalCountryId || finalCountryId === 0) {
      throw createError('Debe seleccionar un país válido', 400);
    }
    if (!finalStartDate) {
      throw createError('La fecha de inicio es requerida', 400);
    }
    if (!finalEndDate) {
      throw createError('La fecha de fin es requerida', 400);
    }
    if (!finalPrizeMoney || finalPrizeMoney <= 0) {
      throw createError('El premio debe ser mayor a 0', 400);
    }
    if (!category || category.trim() === '') {
      throw createError('La categoría es requerida', 400);
    }

    const result = await pool.query(`
      INSERT INTO tournaments (name, location, country_id, start_date, end_date, prize_money, currency, category, description)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, name, location, country_id, start_date, end_date, prize_money, currency, category, description, created_at
    `, [name, location, finalCountryId, finalStartDate, finalEndDate, finalPrizeMoney, currency || 'PYG', category, description]);

    res.status(201).json({
      success: true,
      message: 'Torneo creado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Actualizar torneo (solo admin/editor)
router.put('/:id', authenticate, authorize(['admin', 'editor']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      location,
      countryId,
      startDate,
      endDate,
      prizeMoney,
      currency,
      category,
      status,
      description,
      // También aceptar snake_case del frontend
      country_id,
      start_date,
      end_date,
      prize_money
    } = req.body;

    // Usar snake_case si está disponible, sino camelCase
    const finalCountryId = country_id || countryId;
    const finalStartDate = start_date || startDate;
    const finalEndDate = end_date || endDate;
    const finalPrizeMoney = prize_money || prizeMoney;

    // Validación específica de campos
    if (!name || name.trim() === '') {
      throw createError('El nombre del torneo es requerido', 400);
    }
    if (!location || location.trim() === '') {
      throw createError('La ubicación es requerida', 400);
    }
    if (!finalCountryId || finalCountryId === 0) {
      throw createError('Debe seleccionar un país válido', 400);
    }
    if (!finalStartDate) {
      throw createError('La fecha de inicio es requerida', 400);
    }
    if (!finalEndDate) {
      throw createError('La fecha de fin es requerida', 400);
    }
    if (!finalPrizeMoney || finalPrizeMoney <= 0) {
      throw createError('El premio debe ser mayor a 0', 400);
    }
    if (!category || category.trim() === '') {
      throw createError('La categoría es requerida', 400);
    }

    const result = await pool.query(`
      UPDATE tournaments 
      SET name = $1, location = $2, country_id = $3, start_date = $4, end_date = $5, 
          prize_money = $6, currency = $7, category = $8, status = $9, description = $10, updated_at = CURRENT_TIMESTAMP
      WHERE id = $11
      RETURNING id, name, location, country_id, start_date, end_date, prize_money, currency, category, status, description, updated_at
    `, [name, location, finalCountryId, finalStartDate, finalEndDate, finalPrizeMoney, currency, category, status, description, id]);

    if (result.rows.length === 0) {
      throw createError('Torneo no encontrado', 404);
    }

    res.json({
      success: true,
      message: 'Torneo actualizado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Eliminar torneo (solo admin)
router.delete('/:id', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query('DELETE FROM tournaments WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      throw createError('Torneo no encontrado', 404);
    }

    res.json({
      success: true,
      message: 'Torneo eliminado exitosamente'
    });
  } catch (error) {
    next(error);
  }
});

// Obtener partidos de un torneo
router.get('/:id/matches', async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT 
        m.id, m.round, m.match_date, m.match_time, m.score, m.status,
        p1.first_name as player1_first_name, p1.last_name as player1_last_name,
        p2.first_name as player2_first_name, p2.last_name as player2_last_name,
        winner.first_name as winner_first_name, winner.last_name as winner_last_name
      FROM matches m
      LEFT JOIN players p1 ON m.player1_id = p1.id
      LEFT JOIN players p2 ON m.player2_id = p2.id
      LEFT JOIN players winner ON m.winner_id = winner.id
      WHERE m.tournament_id = $1
      ORDER BY m.match_date, m.match_time
    `, [id]);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
});

export default router;