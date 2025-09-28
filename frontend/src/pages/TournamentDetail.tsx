import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';

interface Tournament {
  id: number;
  name: string;
  location: string;
  start_date: string;
  end_date: string;
  prize_money: number;
  currency: string;
  category: string;
  status: string;
  description: string;
  country_name: string;
  country_code: string;
}

interface Match {
  id: number;
  round: string;
  match_date: string;
  match_time: string;
  score: string;
  status: string;
  player1_first_name: string;
  player1_last_name: string;
  player2_first_name: string;
  player2_last_name: string;
  winner_first_name?: string;
  winner_last_name?: string;
}

const TournamentDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTournament = async () => {
      try {
        const response = await fetch(`http://localhost:3001/api/tournaments/${id}`);
        const data = await response.json();
        
        if (data.success) {
          setTournament(data.data);
        }
      } catch (error) {
        console.error('Error fetching tournament:', error);
      } finally {
        setLoading(false);
      }
    };

    const fetchMatches = async () => {
      try {
        const response = await fetch(`http://localhost:3001/api/tournaments/${id}/matches`);
        const data = await response.json();
        
        if (data.success) {
          setMatches(data.data);
        }
      } catch (error) {
        console.error('Error fetching matches:', error);
      }
    };

    fetchTournament();
    fetchMatches();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Torneo no encontrado</h2>
        <Link to="/torneos" className="text-blue-600 hover:text-blue-500">
          ← Volver a torneos
        </Link>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'upcoming': return 'bg-blue-100 text-blue-800';
      case 'ongoing': return 'bg-green-100 text-green-800';
      case 'finished': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'upcoming': return 'Próximo';
      case 'ongoing': return 'En Curso';
      case 'finished': return 'Finalizado';
      default: return 'Desconocido';
    }
  };

  const formatPrizeMoney = (amount: number, currency: string) => {
    if (currency === 'PYG') {
      return `₲ ${amount.toLocaleString()}`;
    }
    return `${currency} ${amount.toLocaleString()}`;
  };

  return (
    <div>
      <div className="mb-6">
        <Link to="/torneos" className="text-blue-600 hover:text-blue-500 text-sm font-medium">
          ← Volver a torneos
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header del torneo */}
        <div className="bg-gradient-to-r from-green-600 to-green-800 px-6 py-8 text-white">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-3xl font-bold mb-2">{tournament.name}</h1>
              <p className="text-green-100 text-lg mb-4">{tournament.location}</p>
              <div className="flex items-center space-x-4">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(tournament.status)}`}>
                  {getStatusText(tournament.status)}
                </span>
                <span className="bg-green-700 px-3 py-1 rounded-full text-sm font-medium">
                  {tournament.category}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold">{formatPrizeMoney(tournament.prize_money, tournament.currency)}</div>
              <div className="text-green-100 text-sm">Premio Total</div>
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Información del torneo */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-3">Fechas del Torneo</h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Inicio:</span> {new Date(tournament.start_date).toLocaleDateString('es-ES')}</p>
                <p><span className="font-medium">Fin:</span> {new Date(tournament.end_date).toLocaleDateString('es-ES')}</p>
                <p><span className="font-medium">Duración:</span> {Math.ceil((new Date(tournament.end_date).getTime() - new Date(tournament.start_date).getTime()) / (1000 * 60 * 60 * 24))} días</p>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-3">Información General</h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Categoría:</span> {tournament.category}</p>
                <p><span className="font-medium">País:</span> {tournament.country_name}</p>
                <p><span className="font-medium">Moneda:</span> {tournament.currency}</p>
                <p><span className="font-medium">Estado:</span> {getStatusText(tournament.status)}</p>
              </div>
            </div>
          </div>

          {/* Descripción */}
          {tournament.description && (
            <div className="mb-8">
              <h3 className="text-xl font-semibold text-gray-800 mb-4">Descripción</h3>
              <p className="text-gray-600 leading-relaxed">{tournament.description}</p>
            </div>
          )}

          {/* Partidos */}
          <div>
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Partidos del Torneo</h3>
            {matches.length > 0 ? (
              <div className="space-y-3">
                {matches.map((match) => (
                  <div key={match.id} className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex justify-between items-center">
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium text-gray-800">{match.round}</h4>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            match.status === 'live' ? 'bg-red-100 text-red-800' :
                            match.status === 'finished' ? 'bg-gray-100 text-gray-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {match.status === 'live' ? 'En Vivo' :
                             match.status === 'finished' ? 'Finalizado' : 'Programado'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="text-sm">
                            <p className="font-medium">{match.player1_first_name} {match.player1_last_name}</p>
                            <p className="text-gray-600">vs</p>
                            <p className="font-medium">{match.player2_first_name} {match.player2_last_name}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-lg">{match.score || '-'}</p>
                            <p className="text-sm text-gray-600">
                              {new Date(match.match_date).toLocaleDateString('es-ES')} {match.match_time}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No hay partidos programados para este torneo.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TournamentDetail;
