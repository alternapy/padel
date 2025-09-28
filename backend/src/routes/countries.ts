import { Router } from 'express';
import { pool } from '../config/db';
import { createError } from '../middleware/errorHandler';

const router = Router();

// Get all countries
router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM countries ORDER BY name ASC');
    res.json({ success: true, data: result.rows });
  } catch (error) {
    next(error);
  }
});

// Get country by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM countries WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      throw createError('País no encontrado', 404);
    }
    
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

export default router;
