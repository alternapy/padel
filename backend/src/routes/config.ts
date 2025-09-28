import { Router, Request, Response } from 'express';
import { config } from '../config';
import { Pool } from 'pg';
import { createError } from '../middleware/errorHandler';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Obtener todas las configuraciones
router.get('/', async (req: Request, res: Response, next) => {
  try {
    const result = await pool.query(`
      SELECT id, key, value, description, created_at, updated_at
      FROM config
      ORDER BY key ASC
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
});

// Obtener configuración por key
router.get('/:key', async (req: Request, res: Response, next) => {
  try {
    const { key } = req.params;

    const result = await pool.query(`
      SELECT id, key, value, description, created_at, updated_at
      FROM config
      WHERE key = $1
    `, [key]);

    if (result.rows.length === 0) {
      throw createError('Configuración no encontrada', 404);
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Crear nueva configuración (solo admin)
router.post('/', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { key, value, description } = req.body;

    if (!key || !value) {
      throw createError('Key y value son requeridos', 400);
    }

    const result = await pool.query(`
      INSERT INTO config (key, value, description)
      VALUES ($1, $2, $3)
      RETURNING id, key, value, description, created_at, updated_at
    `, [key, value, description]);

    res.status(201).json({
      success: true,
      message: 'Configuración creada exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Actualizar configuración (solo admin)
router.put('/:key', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { key } = req.params;
    const { value, description } = req.body;

    if (!value) {
      throw createError('Value es requerido', 400);
    }

    const result = await pool.query(`
      UPDATE config
      SET value = $1, description = $2, updated_at = CURRENT_TIMESTAMP
      WHERE key = $3
      RETURNING id, key, value, description, created_at, updated_at
    `, [value, description, key]);

    if (result.rows.length === 0) {
      throw createError('Configuración no encontrada', 404);
    }

    res.json({
      success: true,
      message: 'Configuración actualizada exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Eliminar configuración (solo admin)
router.delete('/:key', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { key } = req.params;

    const result = await pool.query('DELETE FROM config WHERE key = $1 RETURNING key', [key]);

    if (result.rows.length === 0) {
      throw createError('Configuración no encontrada', 404);
    }

    res.json({
      success: true,
      message: 'Configuración eliminada exitosamente'
    });
  } catch (error) {
    next(error);
  }
});

// Obtener valores de configuración como array (para dropdowns)
router.get('/:key/values', async (req: Request, res: Response, next) => {
  try {
    const { key } = req.params;

    const result = await pool.query(`
      SELECT value
      FROM config
      WHERE key = $1
    `, [key]);

    if (result.rows.length === 0) {
      throw createError('Configuración no encontrada', 404);
    }

    const values = result.rows[0].value.split(',').map((v: string) => v.trim()).filter((v: string) => v.length > 0);

    res.json({
      success: true,
      data: values
    });
  } catch (error) {
    next(error);
  }
});

export default router;
