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

// Interfaces
interface Team {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
  players: Array<{
    id: number;
    first_name: string;
    last_name: string;
    position: number;
    country_name: string;
  }>;
}

interface CreateTeamData {
  name: string;
  player_ids: number[];
}

interface UpdateTeamData {
  name?: string;
  player_ids?: number[];
}

// Obtener todos los equipos
router.get('/', async (req: Request, res: Response, next) => {
  try {
    const { page = 1, limit = 50, search = '' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT 
        t.id, t.name, t.created_at, t.updated_at,
        array_agg(
          json_build_object(
            'id', p.id,
            'first_name', p.first_name,
            'last_name', p.last_name,
            'position', tp.position,
            'country_name', c.name
          ) ORDER BY tp.position
        ) as players
      FROM teams t
      LEFT JOIN team_players tp ON t.id = tp.team_id
      LEFT JOIN players p ON tp.player_id = p.id
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE 1=1
    `;
    const queryParams: any[] = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      query += ` AND t.name ILIKE $${paramCount}`;
      queryParams.push(`%${search}%`);
    }

    query += ` GROUP BY t.id, t.name, t.created_at, t.updated_at`;
    query += ` ORDER BY t.name ASC`;
    query += ` LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    queryParams.push(Number(limit), offset);

    const result = await pool.query(query, queryParams);

    // Contar total de registros
    let countQuery = `
      SELECT COUNT(DISTINCT t.id) as total
      FROM teams t
      WHERE 1=1
    `;
    const countParams: any[] = [];
    let countParamCount = 0;

    if (search) {
      countParamCount++;
      countQuery += ` AND t.name ILIKE $${countParamCount}`;
      countParams.push(`%${search}%`);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);

    // Procesar resultados para manejar equipos sin jugadores
    const teams = result.rows.map(row => ({
      ...row,
      players: row.players.filter((player: any) => player.id !== null)
    }));

    res.json({
      success: true,
      data: teams,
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

/**
 * Ruta prioritaria: jugadores disponibles debe declararse antes de "/:id"
 * para evitar que "available-players" sea capturado como parámetro id.
 */
router.get('/available-players', async (req: Request, res: Response, next) => {
  try {
    const result = await pool.query(`
      SELECT 
        p.id, p.first_name, p.last_name, c.name as country_name
      FROM players p
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE p.id NOT IN (
        SELECT DISTINCT tp.player_id 
        FROM team_players tp
      )
      ORDER BY p.first_name, p.last_name
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
});
// Obtener equipo por ID
router.get('/:id', async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT 
        t.id, t.name, t.created_at, t.updated_at,
        array_agg(
          json_build_object(
            'id', p.id,
            'first_name', p.first_name,
            'last_name', p.last_name,
            'position', tp.position,
            'country_name', c.name
          ) ORDER BY tp.position
        ) as players
      FROM teams t
      LEFT JOIN team_players tp ON t.id = tp.team_id
      LEFT JOIN players p ON tp.player_id = p.id
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE t.id = $1
      GROUP BY t.id, t.name, t.created_at, t.updated_at
    `, [id]);

    if (result.rows.length === 0) {
      throw createError('Equipo no encontrado', 404);
    }

    const team = result.rows[0];
    team.players = team.players.filter((player: any) => player.id !== null);

    res.json({
      success: true,
      data: team
    });
  } catch (error) {
    next(error);
  }
});

// Crear nuevo equipo
router.post('/', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { name, player_ids }: CreateTeamData = req.body;

    if (!name || !player_ids || player_ids.length !== 2) {
      throw createError('Nombre y exactamente 2 jugadores son requeridos', 400);
    }

    // Verificar que los jugadores existen
    const playersResult = await pool.query(`
      SELECT id FROM players WHERE id = ANY($1)
    `, [player_ids]);

    if (playersResult.rows.length !== 2) {
      throw createError('Uno o más jugadores no existen', 400);
    }

    // Verificar que los jugadores no están ya en otro equipo
    const existingTeamsResult = await pool.query(`
      SELECT DISTINCT t.name 
      FROM teams t
      JOIN team_players tp ON t.id = tp.team_id
      WHERE tp.player_id = ANY($1)
    `, [player_ids]);

    if (existingTeamsResult.rows.length > 0) {
      throw createError('Uno o más jugadores ya están asignados a otros equipos', 400);
    }

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Crear el equipo
      const teamResult = await client.query(`
        INSERT INTO teams (name) 
        VALUES ($1) 
        RETURNING *
      `, [name]);

      const team = teamResult.rows[0];

      // Asignar jugadores al equipo
      for (let i = 0; i < player_ids.length; i++) {
        await client.query(`
          INSERT INTO team_players (team_id, player_id, position) 
          VALUES ($1, $2, $3)
        `, [team.id, player_ids[i], i + 1]);
      }

      await client.query('COMMIT');

      // Obtener el equipo completo con jugadores
      const fullTeamResult = await pool.query(`
        SELECT 
          t.id, t.name, t.created_at, t.updated_at,
          array_agg(
            json_build_object(
              'id', p.id,
              'first_name', p.first_name,
              'last_name', p.last_name,
              'position', tp.position,
              'country_name', c.name
            ) ORDER BY tp.position
          ) as players
        FROM teams t
        LEFT JOIN team_players tp ON t.id = tp.team_id
        LEFT JOIN players p ON tp.player_id = p.id
        LEFT JOIN countries c ON p.country_id = c.id
        WHERE t.id = $1
        GROUP BY t.id, t.name, t.created_at, t.updated_at
      `, [team.id]);

      const fullTeam = fullTeamResult.rows[0];
      fullTeam.players = fullTeam.players.filter((player: any) => player.id !== null);

      res.status(201).json({
        success: true,
        data: fullTeam
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    next(error);
  }
});

// Actualizar equipo
router.put('/:id', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;
    const { name, player_ids }: UpdateTeamData = req.body;

    // Verificar que el equipo existe
    const existingTeam = await pool.query('SELECT id FROM teams WHERE id = $1', [id]);
    if (existingTeam.rows.length === 0) {
      throw createError('Equipo no encontrado', 404);
    }

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Actualizar nombre si se proporciona
      if (name) {
        await client.query(`
          UPDATE teams 
          SET name = $1, updated_at = CURRENT_TIMESTAMP 
          WHERE id = $2
        `, [name, id]);
      }

      // Actualizar jugadores si se proporcionan
      if (player_ids) {
        if (player_ids.length !== 2) {
          throw createError('Debe proporcionar exactamente 2 jugadores', 400);
        }

        // Verificar que los jugadores existen
        const playersResult = await client.query(`
          SELECT id FROM players WHERE id = ANY($1)
        `, [player_ids]);

        if (playersResult.rows.length !== 2) {
          throw createError('Uno o más jugadores no existen', 400);
        }

        // Verificar que los jugadores no están en otros equipos
        const existingTeamsResult = await client.query(`
          SELECT DISTINCT t.name 
          FROM teams t
          JOIN team_players tp ON t.id = tp.team_id
          WHERE tp.player_id = ANY($1) AND t.id != $2
        `, [player_ids, id]);

        if (existingTeamsResult.rows.length > 0) {
          throw createError('Uno o más jugadores ya están asignados a otros equipos', 400);
        }

        // Eliminar asignaciones existentes
        await client.query('DELETE FROM team_players WHERE team_id = $1', [id]);

        // Asignar nuevos jugadores
        for (let i = 0; i < player_ids.length; i++) {
          await client.query(`
            INSERT INTO team_players (team_id, player_id, position) 
            VALUES ($1, $2, $3)
          `, [id, player_ids[i], i + 1]);
        }
      }

      await client.query('COMMIT');

      // Obtener el equipo actualizado
      const updatedTeamResult = await pool.query(`
        SELECT 
          t.id, t.name, t.created_at, t.updated_at,
          array_agg(
            json_build_object(
              'id', p.id,
              'first_name', p.first_name,
              'last_name', p.last_name,
              'position', tp.position,
              'country_name', c.name
            ) ORDER BY tp.position
          ) as players
        FROM teams t
        LEFT JOIN team_players tp ON t.id = tp.team_id
        LEFT JOIN players p ON tp.player_id = p.id
        LEFT JOIN countries c ON p.country_id = c.id
        WHERE t.id = $1
        GROUP BY t.id, t.name, t.created_at, t.updated_at
      `, [id]);

      const updatedTeam = updatedTeamResult.rows[0];
      updatedTeam.players = updatedTeam.players.filter((player: any) => player.id !== null);

      res.json({
        success: true,
        data: updatedTeam
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    next(error);
  }
});

// Eliminar equipo
router.delete('/:id', authenticate, authorize(['admin']), async (req: Request, res: Response, next) => {
  try {
    const { id } = req.params;

    // Verificar que el equipo existe
    const existingTeam = await pool.query('SELECT id, name FROM teams WHERE id = $1', [id]);
    if (existingTeam.rows.length === 0) {
      throw createError('Equipo no encontrado', 404);
    }

    // Verificar que no hay partidos asociados
    const matchesResult = await pool.query(`
      SELECT COUNT(*) as count 
      FROM matches 
      WHERE team1_id = $1 OR team2_id = $1
    `, [id]);

    if (parseInt(matchesResult.rows[0].count) > 0) {
      throw createError('No se puede eliminar el equipo porque tiene partidos asociados', 400);
    }

    // Eliminar el equipo (las relaciones en team_players se eliminan automáticamente por CASCADE)
    await pool.query('DELETE FROM teams WHERE id = $1', [id]);

    res.json({
      success: true,
      message: `Equipo "${existingTeam.rows[0].name}" eliminado exitosamente`
    });
  } catch (error) {
    next(error);
  }
});

// Obtener jugadores disponibles para equipos
router.get('/available-players', async (req: Request, res: Response, next) => {
  try {
    const result = await pool.query(`
      SELECT 
        p.id, p.first_name, p.last_name, c.name as country_name
      FROM players p
      LEFT JOIN countries c ON p.country_id = c.id
      WHERE p.id NOT IN (
        SELECT DISTINCT tp.player_id 
        FROM team_players tp
      )
      ORDER BY p.first_name, p.last_name
    `);

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    next(error);
  }
});

export default router;
