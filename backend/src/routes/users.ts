import { Router, Request, Response } from 'express';
import { Pool } from 'pg';
import { createError } from '../middleware/errorHandler';
import { authenticate, authorize } from '../middleware/auth';
import bcrypt from 'bcryptjs';
import { config } from '../config';

const router = Router();
const pool = new Pool({
  host: config.database.host,
  port: config.database.port,
  database: config.database.name,
  user: config.database.user,
  password: config.database.password,
  ssl: config.database.ssl,
});

// Obtener todos los usuarios
router.get('/', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { role, search, page = 1, limit = 10 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT 
        id, email, first_name, last_name, role, created_at, updated_at
      FROM users
      WHERE 1=1
    `;
    const queryParams: any[] = [];
    let paramCount = 0;

    if (role && role !== 'all') {
      paramCount++;
      query += ` AND role = $${paramCount}`;
      queryParams.push(role);
    }

    if (search) {
      paramCount++;
      query += ` AND (first_name ILIKE $${paramCount} OR last_name ILIKE $${paramCount} OR email ILIKE $${paramCount})`;
      queryParams.push(`%${search}%`);
    }

    query += ` ORDER BY created_at DESC`;
    query += ` LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(Number(limit), offset);

    const result = await pool.query(query, queryParams);

    // Contar total de registros
    let countQuery = `
      SELECT COUNT(*) as total
      FROM users
      WHERE 1=1
    `;
    const countParams: any[] = [];
    let countParamCount = 0;

    if (role && role !== 'all') {
      countParamCount++;
      countQuery += ` AND role = $${countParamCount}`;
      countParams.push(role);
    }

    if (search) {
      countParamCount++;
      countQuery += ` AND (first_name ILIKE $${countParamCount} OR last_name ILIKE $${countParamCount} OR email ILIKE $${countParamCount})`;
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

// Obtener usuario por ID
router.get('/:id', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT 
        id, email, first_name, last_name, role, created_at, updated_at
      FROM users
      WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      throw createError('Usuario no encontrado', 404);
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Crear nuevo usuario (solo admin)
router.post('/', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const {
      email,
      password,
      firstName,
      lastName,
      role = 'user'
    } = req.body;

    // Validación específica de campos
    if (!email || email.trim() === '') {
      throw createError('El email es requerido', 400);
    }
    if (!password || password.trim() === '') {
      throw createError('La contraseña es requerida', 400);
    }
    if (!firstName || firstName.trim() === '') {
      throw createError('El nombre es requerido', 400);
    }
    if (!lastName || lastName.trim() === '') {
      throw createError('El apellido es requerido', 400);
    }
    if (!['admin', 'editor', 'user'].includes(role)) {
      throw createError('El rol debe ser admin, editor o user', 400);
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw createError('El formato del email no es válido', 400);
    }

    // Validar longitud de contraseña
    if (password.length < 6) {
      throw createError('La contraseña debe tener al menos 6 caracteres', 400);
    }

    // Verificar si el email ya existe
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      throw createError('El email ya está registrado', 400);
    }

    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(`
      INSERT INTO users (email, password_hash, first_name, last_name, role)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, email, first_name, last_name, role, created_at
    `, [email, hashedPassword, firstName, lastName, role]);

    res.status(201).json({
      success: true,
      message: 'Usuario creado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Actualizar usuario (solo admin)
router.put('/:id', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;
    const {
      email,
      firstName,
      lastName,
      role,
      password
    } = req.body;

    // Validación específica de campos
    if (!email || email.trim() === '') {
      throw createError('El email es requerido', 400);
    }
    if (!firstName || firstName.trim() === '') {
      throw createError('El nombre es requerido', 400);
    }
    if (!lastName || lastName.trim() === '') {
      throw createError('El apellido es requerido', 400);
    }
    if (!['admin', 'editor', 'user'].includes(role)) {
      throw createError('El rol debe ser admin, editor o user', 400);
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw createError('El formato del email no es válido', 400);
    }

    // Verificar si el email ya existe en otro usuario
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, id]);
    if (existingUser.rows.length > 0) {
      throw createError('El email ya está registrado por otro usuario', 400);
    }

    let query = `
      UPDATE users 
      SET email = $1, first_name = $2, last_name = $3, role = $4, updated_at = CURRENT_TIMESTAMP
    `;
    const queryParams = [email, firstName, lastName, role];

    // Si se proporciona una nueva contraseña
    if (password && password.trim() !== '') {
      if (password.length < 6) {
        throw createError('La contraseña debe tener al menos 6 caracteres', 400);
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      query += `, password_hash = $5`;
      queryParams.push(hashedPassword);
    }

    query += ` WHERE id = $${queryParams.length + 1} RETURNING id, email, first_name, last_name, role, updated_at`;
    queryParams.push(id);

    const result = await pool.query(query, queryParams);

    if (result.rows.length === 0) {
      throw createError('Usuario no encontrado', 404);
    }

    res.json({
      success: true,
      message: 'Usuario actualizado exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Eliminar usuario (solo admin)
router.delete('/:id', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;
    const currentUserId = (req as any).user.userId;

    // No permitir que un usuario se elimine a sí mismo
    if (parseInt(id) === currentUserId) {
      throw createError('No puedes eliminar tu propia cuenta', 400);
    }

    const result = await pool.query('DELETE FROM users WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      throw createError('Usuario no encontrado', 404);
    }
    res.json({ success: true, message: 'Usuario eliminado exitosamente' });
  } catch (error) {
    next(error);
  }
});

// Cambiar contraseña de usuario (solo admin)
router.put('/:id/password', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!password || password.trim() === '') {
      throw createError('La contraseña es requerida', 400);
    }

    if (password.length < 6) {
      throw createError('La contraseña debe tener al menos 6 caracteres', 400);
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(`
      UPDATE users 
      SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING id, email, first_name, last_name
    `, [hashedPassword, id]);

    if (result.rows.length === 0) {
      throw createError('Usuario no encontrado', 404);
    }

    res.json({
      success: true,
      message: 'Contraseña actualizada exitosamente',
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

export default router;
