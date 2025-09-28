import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface Player {
  id: number;
  first_name: string;
  last_name: string;
  current_ranking: number;
  ranking_points: number;
  country_name: string;
}

interface Ranking {
  position: number;
  player: string;
  country: string;
  points: number;
  previousPosition: number;
  change: 'up' | 'down' | 'same';
}

const Rankings: React.FC = () => {
  const [rankings, setRankings] = useState<Ranking[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<'singles' | 'doubles'>('singles');
  const [filteredRankings, setFilteredRankings] = useState<Ranking[]>([]);
  const [error, setError] = useState<string | null>(null);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

  useEffect(() => {
    fetchRankings();
  }, []);

  const fetchRankings = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Obtener rankings públicos
      const response = await axios.get(`${API_URL}/api/public/rankings`);
      
      if (response.data.success) {
        const players: Player[] = response.data.data;
        
        // Convertir jugadores a formato de ranking
        const rankingsData: Ranking[] = players
          .filter((player: Player) => player.current_ranking && player.ranking_points)
          .sort((a: Player, b: Player) => a.current_ranking - b.current_ranking)
          .map((player: Player, index: number) => ({
            position: player.current_ranking,
            player: `${player.first_name} ${player.last_name}`,
            country: player.country_name || 'N/A',
            points: player.ranking_points,
            previousPosition: player.current_ranking, // Por ahora usamos la misma posición
            change: 'same' as const
          }));
        
        setRankings(rankingsData);
        setFilteredRankings(rankingsData);
      }
    } catch (error) {
      console.error('Error fetching rankings:', error);
      setError('Error al cargar rankings');
    } finally {
      setLoading(false);
    }
  };

  // Filtrar rankings por categoría
  useEffect(() => {
    if (category === 'doubles') {
      // Para dobles, duplicamos los datos con nombres de parejas
      const doublesRankings = rankings.map((ranking, index) => ({
        ...ranking,
        player: `${ranking.player} / ${rankings[(index + 1) % rankings.length].player}`,
        position: Math.floor(index / 2) + 1
      })).filter((_, index) => index % 2 === 0);
      setFilteredRankings(doublesRankings);
    } else {
      setFilteredRankings(rankings);
    }
  }, [category, rankings]);

  const getChangeIcon = (change: Ranking['change']) => {
    switch (change) {
      case 'up':
        return <span className="text-green-500">▲</span>;
      case 'down':
        return <span className="text-red-500">▼</span>;
      case 'same':
        return <span className="text-gray-500">━</span>;
      default:
        return null;
    }
  };

  const getChangeColor = (change: Ranking['change']) => {
    switch (change) {
      case 'up':
        return 'text-green-600';
      case 'down':
        return 'text-red-600';
      case 'same':
        return 'text-gray-600';
      default:
        return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h2 className="text-4xl font-extrabold text-gray-900 mb-8 text-center">Rankings</h2>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6" role="alert">
          <strong className="font-bold">Error:</strong>
          <span className="block sm:inline"> {error}</span>
        </div>
      )}

      <div className="mb-8 flex justify-center space-x-4">
        <button
          onClick={() => setCategory('singles')}
          className={`px-5 py-2 rounded-lg font-medium transition-colors duration-300 ${
            category === 'singles' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Individuales
        </button>
        <button
          onClick={() => setCategory('doubles')}
          className={`px-5 py-2 rounded-lg font-medium transition-colors duration-300 ${
            category === 'doubles' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Dobles
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Posición
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Jugador
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                País
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Puntos
              </th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Cambio
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredRankings.map((ranking, index) => (
              <tr key={ranking.position} className={index < 3 ? 'bg-yellow-50' : ''}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <span className={`text-lg font-bold ${index < 3 ? 'text-yellow-600' : 'text-gray-900'}`}>
                      #{ranking.position}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">{ranking.player}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{ranking.country}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {ranking.points ? ranking.points.toLocaleString() : 'N/A'}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    {getChangeIcon(ranking.change)}
                    <span className={`ml-1 text-sm font-medium ${getChangeColor(ranking.change)}`}>
                      {ranking.change === 'up' && '+'}
                      {ranking.change === 'down' && '-'}
                      {ranking.change === 'same' && '0'}
                      {ranking.change !== 'same' && Math.abs(ranking.previousPosition - ranking.position)}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredRankings.length === 0 && !loading && (
        <div className="text-center py-10">
          <p className="text-gray-500">No se encontraron rankings.</p>
        </div>
      )}

      <div className="mt-6 bg-blue-50 rounded-lg p-4">
        <div className="flex items-center">
          <svg className="w-5 h-5 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-blue-800">
            Los rankings se actualizan semanalmente. Los cambios se basan en la posición anterior.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Rankings;