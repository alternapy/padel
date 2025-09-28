import { Router } from 'express';
import { query } from '../config/database';
import { authenticate, authorize } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';

const router = Router();

// Obtener partidos
router.get('/', async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      tournament_id,
      player_id,
      status,
      round,
      date_from,
      date_to,
      sort = 'scheduled_date',
      order = 'desc'
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);
    
    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramCount = 0;

    if (tournament_id) {
      paramCount++;
      whereClause += ` AND m.tournament_id = $${paramCount}`;
      params.push(tournament_id);
    }

    if (player_id) {
      paramCount++;
      whereClause += ` AND EXISTS (
        SELECT 1 FROM match_participants mp 
        WHERE mp.match_id = m.id AND mp.player_id = $${paramCount}
      )`;
      params.push(player_id);
    }

    if (status) {
      paramCount++;
      whereClause += ` AND m.status = $${paramCount}`;
      params.push(status);
    }

    if (round) {
      paramCount++;
      whereClause += ` AND m.round = $${paramCount}`;
      params.push(round);
    }

    if (date_from) {
      paramCount++;
      whereClause += ` AND m.scheduled_date >= $${paramCount}`;
      params.push(date_from);
    }

    if (date_to) {
      paramCount++;
      whereClause += ` AND m.scheduled_date <= $${paramCount}`;
      params.push(date_to);
    }

    const validSortFields = ['scheduled_date', 'actual_start_date', 'round'];
    const sortField = validSortFields.includes(sort as string) ? sort : 'scheduled_date';
    const sortOrder = order === 'asc' ? 'ASC' : 'DESC';

    const matchesQuery = `
      SELECT 
        m.*,
        t.name as tournament_name,
        t.location as tournament_city,
        t.category as tournament_surface,
        w.first_name as winner_first_name,
        w.last_name as winner_last_name,
        w.profile_image as winner_image,
        c1.name as winner_country_name,
        c1.code as winner_country_code,
        c1.flag_url as winner_country_flag,
        -- Información del equipo 1
        t1.id as team1_id,
        t1.name as team1_name,
        array_agg(
          json_build_object(
            'id', tp1.player_id,
            'first_name', p1.first_name,
            'last_name', p1.last_name,
            'position', tp1.position
          ) ORDER BY tp1.position
        ) FILTER (WHERE tp1.player_id IS NOT NULL) as team1_players,
        -- Información del equipo 2
        t2.id as team2_id,
        t2.name as team2_name,
        array_agg(
          json_build_object(
            'id', tp2.player_id,
            'first_name', p2.first_name,
            'last_name', p2.last_name,
            'position', tp2.position
          ) ORDER BY tp2.position
        ) FILTER (WHERE tp2.player_id IS NOT NULL) as team2_players,
        -- Participantes individuales (para partidos de singles)
        array_agg(
          json_build_object(
            'id', p.id,
            'first_name', p.first_name,
            'last_name', p.last_name,
            'profile_image_url', p.profile_image,
            'country_name', c2.name,
            'country_code', c2.code,
            'country_flag', c2.flag_url,
            'is_winner', mp.is_winner,
            'seed', mp.seed
          )
        ) FILTER (WHERE p.id IS NOT NULL AND m.is_doubles = false) as participants
      FROM matches m
      LEFT JOIN tournaments t ON m.tournament_id = t.id
      LEFT JOIN players w ON m.winner_id = w.id
      LEFT JOIN countries c1 ON w.country_id = c1.id
      -- Equipos
      LEFT JOIN teams t1 ON m.team1_id = t1.id
      LEFT JOIN teams t2 ON m.team2_id = t2.id
      LEFT JOIN team_players tp1 ON t1.id = tp1.team_id
      LEFT JOIN team_players tp2 ON t2.id = tp2.team_id
      LEFT JOIN players p1 ON tp1.player_id = p1.id
      LEFT JOIN players p2 ON tp2.player_id = p2.id
      -- Participantes individuales
      LEFT JOIN match_participants mp ON m.id = mp.match_id
      LEFT JOIN players p ON mp.player_id = p.id
      LEFT JOIN countries c2 ON p.country_id = c2.id
      ${whereClause}
      GROUP BY m.id, t.name, t.location, t.category, w.first_name, w.last_name, 
               w.profile_image, c1.name, c1.code, c1.flag_url,
               t1.id, t1.name, t2.id, t2.name
      ORDER BY m.${sortField} ${sortOrder}
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;

    params.push(Number(limit), offset);

    const matches = await query(matchesQuery, params);

    // Query para contar total
    const countQuery = `
      SELECT COUNT(DISTINCT m.id) as total
      FROM matches m
      LEFT JOIN tournaments t ON m.tournament_id = t.id
      LEFT JOIN match_participants mp ON m.id = mp.match_id
      ${whereClause}
    `;

    const countResult = await query(countQuery, params.slice(0, -2));
    const total = parseInt(countResult.rows[0].total);

    res.json({
      success: true,
      data: {
        matches: matches.rows,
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

// Obtener partido por ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    // Validar que el ID sea un número válido
    if (!id || isNaN(parseInt(id)) || id === 'NaN' || id === 'undefined') {
      res.status(400).json({
        success: false,
        error: { message: 'ID de partido inválido' }
      });
      return;
    }

    // Primero obtener la información básica del partido
    const basicMatchQuery = `
      SELECT 
        m.*,
        t.name as tournament_name,
        t.location as tournament_city,
        t.category as tournament_surface,
        w.first_name as winner_first_name,
        w.last_name as winner_last_name,
        w.profile_image as winner_image,
        c1.name as winner_country_name,
        c1.code as winner_country_code,
        c1.flag_url as winner_country_flag,
        -- Información básica de equipos
        t1.id as team1_id,
        t1.name as team1_name,
        t2.id as team2_id,
        t2.name as team2_name
      FROM matches m
      LEFT JOIN tournaments t ON m.tournament_id = t.id
      LEFT JOIN players w ON m.winner_id = w.id
      LEFT JOIN countries c1 ON w.country_id = c1.id
      LEFT JOIN teams t1 ON m.team1_id = t1.id
      LEFT JOIN teams t2 ON m.team2_id = t2.id
      WHERE m.id = $1
    `;

    const basicResult = await query(basicMatchQuery, [id]);

    if (basicResult.rows.length === 0) {
      throw createError('Partido no encontrado', 404);
    }

    const match = basicResult.rows[0];

    // Obtener participantes según el tipo de partido
    if (match.is_doubles) {
      // Para partidos de dobles, obtener jugadores de cada equipo por separado
      const team1PlayersQuery = `
        SELECT 
          tp.player_id as id,
          p.first_name,
          p.last_name,
          tp.position
        FROM team_players tp
        JOIN players p ON tp.player_id = p.id
        WHERE tp.team_id = $1
        ORDER BY tp.position
      `;

      const team2PlayersQuery = `
        SELECT 
          tp.player_id as id,
          p.first_name,
          p.last_name,
          tp.position
        FROM team_players tp
        JOIN players p ON tp.player_id = p.id
        WHERE tp.team_id = $1
        ORDER BY tp.position
      `;

      // Obtener jugadores del equipo 1
      if (match.team1_id) {
        const team1Result = await query(team1PlayersQuery, [match.team1_id]);
        match.team1_players = team1Result.rows;
      }

      // Obtener jugadores del equipo 2
      if (match.team2_id) {
        const team2Result = await query(team2PlayersQuery, [match.team2_id]);
        match.team2_players = team2Result.rows;
      }

    } else {
      // Para partidos de singles, obtener participantes individuales
      const participantsQuery = `
        SELECT 
          mp.player_id as id,
          p.first_name,
          p.last_name,
          p.profile_image as profile_image_url,
          c.name as country_name,
          c.code as country_code,
          c.flag_url as country_flag,
          mp.is_winner,
          mp.seed
        FROM match_participants mp
        JOIN players p ON mp.player_id = p.id
        LEFT JOIN countries c ON p.country_id = c.id
        WHERE mp.match_id = $1
        ORDER BY mp.seed
      `;

      const participantsResult = await query(participantsQuery, [id]);
      match.participants = participantsResult.rows;
    }

    res.json({
      success: true,
      data: match
    });
  } catch (error) {
    next(error);
  }
});

// Crear nuevo partido (solo admin)
router.post('/', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const {
      tournament_id,
      round,
      court,
      scheduled_date,
      is_doubles = false,
      participants, // Estructura antigua
      player1_id,   // Nueva estructura para singles
      player2_id,   // Nueva estructura para singles
      team1_id,
      team2_id
    } = req.body;

    // Validaciones según el tipo de partido
    if (is_doubles) {
      // Para partidos de dobles, se requieren equipos
      if (!team1_id || !team2_id) {
        throw createError('Los partidos de dobles requieren dos equipos', 400);
      }
      if (team1_id === team2_id) {
        throw createError('Los equipos deben ser diferentes', 400);
      }
    } else {
      // Para partidos de singles, verificar nueva o antigua estructura
      if (player1_id && player2_id) {
        // Nueva estructura: player1_id y player2_id
        if (player1_id === player2_id) {
          throw createError('Los jugadores deben ser diferentes', 400);
        }
      } else if (participants && participants.length >= 2) {
        // Estructura antigua: participants array
        // No hacer nada, se procesará más adelante
      } else {
        throw createError('Se requieren 2 jugadores para partidos de singles', 400);
      }
    }

    // Crear partido
    const matchDate = new Date(scheduled_date);
    const insertMatchQuery = `
      INSERT INTO matches (tournament_id, round, court, scheduled_date, match_date, match_time, is_doubles, team1_id, team2_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;

    const matchResult = await query(insertMatchQuery, [
      tournament_id, 
      round, 
      court, 
      scheduled_date, 
      matchDate.toISOString().split('T')[0], 
      matchDate.toTimeString().split(' ')[0], 
      is_doubles,
      team1_id || null,
      team2_id || null
    ]);

    const matchId = matchResult.rows[0].id;

    // Crear participantes según el tipo de partido
    if (!is_doubles) {
      // Partidos de singles: usar match_participants
      if (player1_id && player2_id) {
        // Nueva estructura: insertar player1_id y player2_id
        const insertParticipantQuery = `
          INSERT INTO match_participants (match_id, player_id)
          VALUES ($1, $2), ($1, $3)
        `;
        
        await query(insertParticipantQuery, [
          matchId, player1_id, player2_id
        ]);
      } else if (participants) {
        // Estructura antigua: participants array
        for (const participant of participants) {
          const insertParticipantQuery = `
            INSERT INTO match_participants (match_id, player_id, seed)
            VALUES ($1, $2, $3)
          `;
          
          await query(insertParticipantQuery, [
            matchId, participant.player_id, participant.seed
          ]);
        }
      }
    } else {
      // Partidos de dobles: usar match_team_participants
      if (team1_id && team2_id) {
        const insertTeamParticipantQuery = `
          INSERT INTO match_team_participants (match_id, team_id)
          VALUES ($1, $2), ($1, $3)
        `;
        
        await query(insertTeamParticipantQuery, [
          matchId, team1_id, team2_id
        ]);
      }
    }

    res.status(201).json({
      success: true,
      data: matchResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Actualizar partido completo (solo admin)
router.put('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      tournament_id,
      round,
      court,
      scheduled_date,
      is_doubles,
      participants, // Estructura antigua
      player1_id,   // Nueva estructura para singles
      player2_id,   // Nueva estructura para singles
      team1_id,
      team2_id
    } = req.body;

    // Validaciones según el tipo de partido
    if (is_doubles) {
      // Para partidos de dobles, se requieren equipos
      if (!team1_id || !team2_id) {
        throw createError('Los partidos de dobles requieren dos equipos', 400);
      }
      if (team1_id === team2_id) {
        throw createError('Los equipos deben ser diferentes', 400);
      }
    } else {
      // Para partidos de singles, verificar nueva o antigua estructura
      if (player1_id && player2_id) {
        // Nueva estructura: player1_id y player2_id
        if (player1_id === player2_id) {
          throw createError('Los jugadores deben ser diferentes', 400);
        }
      } else if (participants && participants.length >= 2) {
        // Estructura antigua: participants array
        // No hacer nada, se procesará más adelante
      } else {
        throw createError('Se requieren 2 jugadores para partidos de singles', 400);
      }
    }

    // Actualizar partido
    const matchDate = new Date(scheduled_date);
    const updateMatchQuery = `
      UPDATE matches 
      SET 
        tournament_id = $1,
        round = $2,
        court = $3,
        scheduled_date = $4,
        match_date = $5,
        match_time = $6,
        is_doubles = $7,
        team1_id = $8,
        team2_id = $9,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $10
      RETURNING *
    `;

    const matchResult = await query(updateMatchQuery, [
      tournament_id, 
      round, 
      court, 
      scheduled_date, 
      matchDate.toISOString().split('T')[0], 
      matchDate.toTimeString().split(' ')[0], 
      is_doubles,
      team1_id || null,
      team2_id || null,
      id
    ]);

    if (matchResult.rows.length === 0) {
      throw createError('Partido no encontrado', 404);
    }

    // Eliminar participantes existentes según el tipo de partido
    if (!is_doubles) {
      await query('DELETE FROM match_participants WHERE match_id = $1', [id]);
    } else {
      await query('DELETE FROM match_team_participants WHERE match_id = $1', [id]);
    }

    // Crear nuevos participantes según el tipo de partido
    if (!is_doubles) {
      // Partidos de singles: usar match_participants
      if (player1_id && player2_id) {
        // Nueva estructura: insertar player1_id y player2_id
        const insertParticipantQuery = `
          INSERT INTO match_participants (match_id, player_id)
          VALUES ($1, $2), ($1, $3)
        `;
        
        await query(insertParticipantQuery, [
          id, player1_id, player2_id
        ]);
      } else if (participants) {
        // Estructura antigua: participants array
        for (const participant of participants) {
          const insertParticipantQuery = `
            INSERT INTO match_participants (match_id, player_id, seed)
            VALUES ($1, $2, $3)
          `;
          
          await query(insertParticipantQuery, [
            id, participant.player_id, participant.seed
          ]);
        }
      }
    } else {
      // Partidos de dobles: usar match_team_participants
      if (team1_id && team2_id) {
        const insertTeamParticipantQuery = `
          INSERT INTO match_team_participants (match_id, team_id)
          VALUES ($1, $2), ($1, $3)
        `;
        
        await query(insertTeamParticipantQuery, [
          id, team1_id, team2_id
        ]);
      }
    }

    res.json({
      success: true,
      data: matchResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Actualizar resultado de partido (solo admin)
router.put('/:id/result', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;
    const { winner_id, score, duration_minutes } = req.body;

    const updateQuery = `
      UPDATE matches 
      SET 
        winner_id = $1,
        score = $2,
        duration_minutes = $3,
        status = 'completed',
        actual_end_date = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
      RETURNING *
    `;

    const result = await query(updateQuery, [winner_id, score, duration_minutes, id]);

    if (result.rows.length === 0) {
      throw createError('Partido no encontrado', 404);
    }

    // Actualizar ganador en participantes
    if (winner_id) {
      await query(
        'UPDATE match_participants SET is_winner = false WHERE match_id = $1',
        [id]
      );
      await query(
        'UPDATE match_participants SET is_winner = true WHERE match_id = $1 AND player_id = $2',
        [id, winner_id]
      );
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

// Eliminar partido (solo admin)
router.delete('/:id', authenticate, authorize('admin'), async (req, res, next) => {
  try {
    const { id } = req.params;

    const deleteQuery = 'DELETE FROM matches WHERE id = $1 RETURNING *';
    const result = await query(deleteQuery, [id]);

    if (result.rows.length === 0) {
      throw createError('Partido no encontrado', 404);
    }

    res.json({
      success: true,
      message: 'Partido eliminado correctamente'
    });
  } catch (error) {
    next(error);
  }
});

// Obtener estadísticas de partidos
router.get('/stats/overview', async (req, res, next) => {
  try {
    const statsQuery = `
      SELECT 
        COUNT(*) as total_matches,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_matches,
        COUNT(CASE WHEN status = 'live' THEN 1 END) as live_matches,
        COUNT(CASE WHEN status = 'scheduled' THEN 1 END) as scheduled_matches,
        AVG(duration_minutes) as avg_duration
      FROM matches
    `;

    const result = await query(statsQuery);
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
});

export default router;

