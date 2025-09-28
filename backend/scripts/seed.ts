import { query } from '../src/config/database';

const seedData = async () => {
  try {
    console.log('🌱 Iniciando seed de datos...');

    // Insertar países
    const countries = [
      { name: 'España', code: 'ESP', flag_url: 'https://flagcdn.com/w40/es.png' },
      { name: 'Argentina', code: 'ARG', flag_url: 'https://flagcdn.com/w40/ar.png' },
      { name: 'Brasil', code: 'BRA', flag_url: 'https://flagcdn.com/w40/br.png' },
      { name: 'México', code: 'MEX', flag_url: 'https://flagcdn.com/w40/mx.png' },
      { name: 'Italia', code: 'ITA', flag_url: 'https://flagcdn.com/w40/it.png' },
      { name: 'Francia', code: 'FRA', flag_url: 'https://flagcdn.com/w40/fr.png' },
      { name: 'Portugal', code: 'POR', flag_url: 'https://flagcdn.com/w40/pt.png' },
      { name: 'Chile', code: 'CHI', flag_url: 'https://flagcdn.com/w40/cl.png' },
    ];

    for (const country of countries) {
      await query(
        'INSERT INTO countries (name, code, flag_url) VALUES ($1, $2, $3) ON CONFLICT (code) DO NOTHING',
        [country.name, country.code, country.flag_url]
      );
    }

    // Obtener IDs de países
    const spainResult = await query('SELECT id FROM countries WHERE code = $1', ['ESP']);
    const argentinaResult = await query('SELECT id FROM countries WHERE code = $1', ['ARG']);
    const brazilResult = await query('SELECT id FROM countries WHERE code = $1', ['BRA']);
    const mexicoResult = await query('SELECT id FROM countries WHERE code = $1', ['MEX']);

    const spainId = spainResult.rows[0].id;
    const argentinaId = argentinaResult.rows[0].id;
    const brazilId = brazilResult.rows[0].id;
    const mexicoId = mexicoResult.rows[0].id;

    // Insertar categorías de torneos
    const categories = [
      { name: 'ATP Masters 1000', description: 'Torneos más importantes', level: 1, points_multiplier: 1.0 },
      { name: 'ATP 500', description: 'Torneos importantes', level: 2, points_multiplier: 0.5 },
      { name: 'ATP 250', description: 'Torneos regulares', level: 3, points_multiplier: 0.25 },
      { name: 'Challenger', description: 'Torneos de desarrollo', level: 4, points_multiplier: 0.1 },
      { name: 'Futures', description: 'Torneos de iniciación', level: 5, points_multiplier: 0.05 },
    ];

    for (const category of categories) {
      await query(
        'INSERT INTO tournament_categories (name, description, level, points_multiplier) VALUES ($1, $2, $3, $4) ON CONFLICT (name) DO NOTHING',
        [category.name, category.description, category.level, category.points_multiplier]
      );
    }

    // Obtener ID de categoría ATP Masters 1000
    const mastersResult = await query('SELECT id FROM tournament_categories WHERE name = $1', ['ATP Masters 1000']);
    const mastersId = mastersResult.rows[0].id;

    // Insertar jugadores
    const players = [
      {
        first_name: 'Alejandro',
        last_name: 'Galán',
        birth_date: '1995-05-15',
        country_id: spainId,
        height: 185,
        weight: 80,
        playing_hand: 'right',
        turn_pro_year: 2018,
        biography: 'Jugador español de pádel profesional, número 1 del mundo en 2022.',
      },
      {
        first_name: 'Juan',
        last_name: 'Lebrón',
        birth_date: '1995-01-30',
        country_id: spainId,
        height: 180,
        weight: 75,
        playing_hand: 'right',
        turn_pro_year: 2017,
        biography: 'Jugador español de pádel profesional, ex número 1 del mundo.',
      },
      {
        first_name: 'Paquito',
        last_name: 'Navarro',
        birth_date: '1990-03-10',
        country_id: spainId,
        height: 175,
        weight: 70,
        playing_hand: 'left',
        turn_pro_year: 2015,
        biography: 'Jugador español de pádel profesional, especialista en dobles.',
      },
      {
        first_name: 'Sanyo',
        last_name: 'Gutiérrez',
        birth_date: '1988-08-20',
        country_id: argentinaId,
        height: 182,
        weight: 78,
        playing_hand: 'right',
        turn_pro_year: 2014,
        biography: 'Jugador argentino de pádel profesional, ex número 1 del mundo.',
      },
      {
        first_name: 'Agustín',
        last_name: 'Tapia',
        birth_date: '1999-07-15',
        country_id: argentinaId,
        height: 188,
        weight: 82,
        playing_hand: 'right',
        turn_pro_year: 2020,
        biography: 'Jugador argentino de pádel profesional, promesa del pádel mundial.',
      },
    ];

    const playerIds = [];
    for (const player of players) {
      const result = await query(
        'INSERT INTO players (first_name, last_name, birth_date, country_id, height, weight, playing_hand, turn_pro_year, biography) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id',
        [player.first_name, player.last_name, player.birth_date, player.country_id, player.height, player.weight, player.playing_hand, player.turn_pro_year, player.biography]
      );
      playerIds.push(result.rows[0].id);
    }

    // Insertar torneos
    const tournaments = [
      {
        name: 'Madrid Master',
        category_id: mastersId,
        city: 'Madrid',
        country_id: spainId,
        start_date: '2024-03-15',
        end_date: '2024-03-24',
        surface: 'clay',
        indoor: false,
        prize_money: 1000000,
        currency: 'EUR',
        status: 'upcoming',
        description: 'Uno de los torneos más importantes del circuito mundial de pádel.',
      },
      {
        name: 'Buenos Aires Open',
        category_id: mastersId,
        city: 'Buenos Aires',
        country_id: argentinaId,
        start_date: '2024-04-10',
        end_date: '2024-04-19',
        surface: 'clay',
        indoor: false,
        prize_money: 800000,
        currency: 'USD',
        status: 'upcoming',
        description: 'Torneo de pádel profesional en Buenos Aires, Argentina.',
      },
    ];

    const tournamentIds = [];
    for (const tournament of tournaments) {
      const result = await query(
        'INSERT INTO tournaments (name, category_id, city, country_id, start_date, end_date, surface, indoor, prize_money, currency, status, description) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id',
        [tournament.name, tournament.category_id, tournament.city, tournament.country_id, tournament.start_date, tournament.end_date, tournament.surface, tournament.indoor, tournament.prize_money, tournament.currency, tournament.status, tournament.description]
      );
      tournamentIds.push(result.rows[0].id);
    }

    // Insertar rankings
    const currentDate = new Date().toISOString().split('T')[0];
    const rankings = [
      { player_id: playerIds[0], position: 1, points: 12000, previous_position: 2, previous_points: 11500 },
      { player_id: playerIds[1], position: 2, points: 11500, previous_position: 1, previous_points: 12000 },
      { player_id: playerIds[2], position: 3, points: 10800, previous_position: 3, previous_points: 10800 },
      { player_id: playerIds[3], position: 4, points: 10200, previous_position: 4, previous_points: 10200 },
      { player_id: playerIds[4], position: 5, points: 9800, previous_position: 6, previous_points: 9500 },
    ];

    for (const ranking of rankings) {
      await query(
        'INSERT INTO rankings (player_id, position, points, previous_position, previous_points, ranking_date, category) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [ranking.player_id, ranking.position, ranking.points, ranking.previous_position, ranking.previous_points, currentDate, 'singles']
      );
    }

    // Insertar estadísticas de jugadores
    const currentYear = new Date().getFullYear();
    for (let i = 0; i < playerIds.length; i++) {
      const matchesPlayed = Math.floor(Math.random() * 50) + 20;
      const matchesWon = Math.floor(matchesPlayed * (0.6 + Math.random() * 0.3));
      const matchesLost = matchesPlayed - matchesWon;

      await query(
        'INSERT INTO player_stats (player_id, season, matches_played, matches_won, matches_lost, sets_won, sets_lost, games_won, games_lost, aces, double_faults, first_serve_percentage, first_serve_points_won, second_serve_points_won) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)',
        [
          playerIds[i],
          currentYear,
          matchesPlayed,
          matchesWon,
          matchesLost,
          Math.floor(matchesWon * 1.5),
          Math.floor(matchesLost * 1.2),
          Math.floor(matchesWon * 6.5),
          Math.floor(matchesLost * 4.2),
          Math.floor(Math.random() * 200) + 50,
          Math.floor(Math.random() * 100) + 20,
          65 + Math.random() * 10,
          70 + Math.random() * 15,
          50 + Math.random() * 20,
        ]
      );
    }

    // Insertar usuario admin
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('admin123', 12);

    await query(
      'INSERT INTO users (email, password_hash, first_name, last_name, role) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING',
      ['admin@padelmanager.com', hashedPassword, 'Admin', 'Sistema', 'admin']
    );

    console.log('✅ Seed completado exitosamente!');
    console.log('👤 Usuario admin creado: admin@padelmanager.com / admin123');

  } catch (error) {
    console.error('❌ Error durante el seed:', error);
    throw error;
  }
};

// Ejecutar seed si se llama directamente
if (require.main === module) {
  seedData()
    .then(() => {
      console.log('🎉 Seed finalizado');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Error en seed:', error);
      process.exit(1);
    });
}

export default seedData;

