import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';

interface Player {
  id: number;
  first_name: string;
  last_name: string;
  birth_date: string;
  height: number;
  weight: number;
  playing_hand: string;
  ranking_points: number;
  current_ranking: number;
  profile_image?: string;
  bio: string;
  country_name: string;
  country_code: string;
}

interface Match {
  id: number;
  tournament_name: string;
  opponent: string;
  score: string;
  result: 'win' | 'loss';
  date: string;
}

const PlayerDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [player, setPlayer] = useState<Player | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

  useEffect(() => {
    const fetchPlayer = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await axios.get(`${API_URL}/api/players/${id}`);
        
        if (response.data.success) {
          setPlayer(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching player:', error);
        setError('Error al cargar datos del jugador');
      } finally {
        setLoading(false);
      }
    };

    const fetchMatches = async () => {
      try {
        // Por ahora, como no tenemos un endpoint específico de partidos por jugador,
        // usaremos datos de ejemplo hasta que implementemos el ABM de partidos
        const mockMatches: Match[] = [
          {
            id: 1,
            tournament_name: 'ATP Padel Tour Asunción',
            opponent: 'Diego Martínez',
            score: '6-4, 6-2',
            result: 'win',
            date: '2025-09-20'
          },
          {
            id: 2,
            tournament_name: 'World Padel Tour Ciudad del Este',
            opponent: 'Roberto Silva',
            score: '4-6, 6-4, 6-3',
            result: 'win',
            date: '2025-09-15'
          },
          {
            id: 3,
            tournament_name: 'ATP Padel Tour Encarnación',
            opponent: 'Miguel Benítez',
            score: '6-3, 6-1',
            result: 'win',
            date: '2025-09-10'
          }
        ];
        
        setMatches(mockMatches);
      } catch (error) {
        console.error('Error fetching matches:', error);
      }
    };

    if (id) {
      fetchPlayer();
      fetchMatches();
    }
  }, [id, API_URL]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-10">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error:</strong>
          <span className="block sm:inline"> {error}</span>
        </div>
        <Link to="/jugadores" className="text-blue-600 hover:text-blue-500 mt-4 inline-block">
          ← Volver a jugadores
        </Link>
      </div>
    );
  }

  if (!player) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Jugador no encontrado</h2>
        <Link to="/jugadores" className="text-blue-600 hover:text-blue-500">
          ← Volver a jugadores
        </Link>
      </div>
    );
  }

  const age = new Date().getFullYear() - new Date(player.birth_date).getFullYear();

  return (
    <div>
      <div className="mb-6">
        <Link to="/jugadores" className="text-blue-600 hover:text-blue-500 text-sm font-medium">
          ← Volver a jugadores
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header del jugador */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-800 px-6 py-8 text-white">
          <div className="flex items-center space-x-6">
            <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center">
              <span className="text-3xl font-bold text-blue-600">
                {player.first_name[0]}{player.last_name[0]}
              </span>
            </div>
            <div>
              <h1 className="text-3xl font-bold">{player.first_name} {player.last_name}</h1>
              <p className="text-blue-100 text-lg">{player.country_name}</p>
              <div className="flex items-center space-x-4 mt-2">
                <span className="bg-blue-700 px-3 py-1 rounded-full text-sm font-medium">
                  #{player.current_ranking}
                </span>
                <span className="bg-green-600 px-3 py-1 rounded-full text-sm font-medium">
                  {player.ranking_points.toLocaleString()} pts
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Información básica */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Información Personal</h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Edad:</span> {age} años</p>
                <p><span className="font-medium">Altura:</span> {player.height} cm</p>
                <p><span className="font-medium">Peso:</span> {player.weight} kg</p>
                <p><span className="font-medium">Mano:</span> {player.playing_hand === 'right' ? 'Derecha' : 'Izquierda'}</p>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Ranking</h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Posición:</span> #{player.current_ranking}</p>
                <p><span className="font-medium">Puntos:</span> {player.ranking_points.toLocaleString()}</p>
                <p><span className="font-medium">País:</span> {player.country_name}</p>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Estadísticas</h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Partidos ganados:</span> 15</p>
                <p><span className="font-medium">Partidos perdidos:</span> 3</p>
                <p><span className="font-medium">% Victorias:</span> 83%</p>
              </div>
            </div>
          </div>

          {/* Biografía */}
          <div className="mb-8">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Biografía</h3>
            <p className="text-gray-600 leading-relaxed">{player.bio}</p>
          </div>

          {/* Partidos recientes */}
          <div>
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Partidos Recientes</h3>
            <div className="space-y-3">
              {matches.map((match) => (
                <div key={match.id} className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-gray-800">{match.tournament_name}</p>
                      <p className="text-sm text-gray-600">vs {match.opponent}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${match.result === 'win' ? 'text-green-600' : 'text-red-600'}`}>
                        {match.score}
                      </p>
                      <p className="text-sm text-gray-600">{new Date(match.date).toLocaleDateString('es-ES')}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlayerDetail;
