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

// Obtener todas las noticias
router.get('/', async (req: Request, res: Response, next) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT 
        n.id, n.title, n.content, n.excerpt, n.status, n.published_at, n.created_at, n.updated_at,
        u.first_name as author_first_name, u.last_name as author_last_name
      FROM news n
      LEFT JOIN users u ON n.author_id = u.id
      WHERE 1=1
    `;
    const queryParams: any[] = [];
    let paramCount = 0;

    if (status && status !== 'all') {
      paramCount++;
      query += ` AND n.status = $${paramCount}`;
      queryParams.push(status);
    }

    if (search) {
      paramCount++;
      query += ` AND (n.title ILIKE $${paramCount} OR n.content ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    query += ` ORDER BY n.created_at DESC`;
    query += ` LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(Number(limit), offset);

    const result = await pool.query(query, queryParams);

    // Contar total de registros
    let countQuery = `
      SELECT COUNT(*) as total
      FROM news n
      LEFT JOIN users u ON n.author_id = u.id
      WHERE 1=1
    `;
    const countParams: any[] = [];
    let countParamCount = 0;

    if (status && status !== 'all') {
      countParamCount++;
      countQuery += ` AND n.status = $${countParamCount}`;
      countParams.push(status);
    }

    if (search) {
      countParamCount++;
      countQuery += ` AND (n.title ILIKE $${countParamCount} OR n.content ILIKE $${countParamCount})`;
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

// Obtener noticia por ID
router.get('/:id', async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT 
        n.id, n.title, n.content, n.excerpt, n.status, n.published_at, n.created_at, n.updated_at,
        u.first_name as author_first_name, u.last_name as author_last_name
      FROM news n
      LEFT JOIN users u ON n.author_id = u.id
      WHERE n.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      throw createError('Noticia no encontrada', 404);
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Crear nueva noticia (solo admin/editor)
router.post('/', authenticate, authorize(['admin', 'editor']), async (req: Request, res: Response, next) => {
  try {
    const {
      title,
      content,
      excerpt,
      status = 'draft'
    } = req.body;

    // Validación específica de campos
    if (!title || title.trim() === '') {
      throw createError('El título es requerido', 400);
    }
    if (!content || content.trim() === '') {
      throw createError('El contenido es requerido', 400);
    }

    const authorId = (req as any).user.userId;

    const result = await pool.query(`
      INSERT INTO news (title, content, author_id, excerpt, status, published_at)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, title, content, author_id, excerpt, status, published_at, created_at
    `, [title, content, authorId, excerpt, status, status === 'published' ? new Date() : null]);

    res.status(201).json({
      success: true,
      message: 'Noticia creada exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Actualizar noticia (solo admin/editor)
router.put('/:id', authenticate, authorize(['admin', 'editor']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;
    const {
      title,
      content,
      excerpt,
      status
    } = req.body;

    // Validación específica de campos
    if (!title || title.trim() === '') {
      throw createError('El título es requerido', 400);
    }
    if (!content || content.trim() === '') {
      throw createError('El contenido es requerido', 400);
    }

    const result = await pool.query(`
      UPDATE news 
      SET title = $1, content = $2, excerpt = $3, status = $4, 
          published_at = $5, updated_at = CURRENT_TIMESTAMP
      WHERE id = $6
      RETURNING id, title, content, author_id, excerpt, status, published_at, updated_at
    `, [title, content, excerpt, status, status === 'published' ? new Date() : null, id]);

    if (result.rows.length === 0) {
      throw createError('Noticia no encontrada', 404);
    }

    res.json({
      success: true,
      message: 'Noticia actualizada exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Eliminar noticia (solo admin)
router.delete('/:id', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM news WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      throw createError('Noticia no encontrada', 404);
    }
    res.json({ success: true, message: 'Noticia eliminada exitosamente' });
  } catch (error) {
    next(error);
  }
});

// Publicar/despublicar noticia (solo admin/editor)
router.put('/:id/publish', authenticate, authorize(['admin', 'editor']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const result = await pool.query(`
      UPDATE news 
      SET status = $1, published_at = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING id, title, status, published_at
    `, [status, status === 'published' ? new Date() : null, id]);

    if (result.rows.length === 0) {
      throw createError('Noticia no encontrada', 404);
    }

    res.json({
      success: true,
      message: `Noticia ${status === 'published' ? 'publicada' : 'despublicada'} exitosamente`,
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

export default router;
