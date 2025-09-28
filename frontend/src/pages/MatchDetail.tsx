import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { matchService, Match, UpdateMatchResultData } from '../services/matchService';
import { useAuth } from '../contexts/AuthContext';

const MatchDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadMatch = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        setError(null);
        
        const response = await matchService.getMatch(parseInt(id));
        if (response.success) {
          setMatch(response.data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al cargar partido');
      } finally {
        setLoading(false);
      }
    };

    loadMatch();
  }, [id]);


  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'live': return 'bg-red-100 text-red-800 animate-pulse';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'live': return 'En Vivo';
      case 'completed': return 'Finalizado';
      case 'scheduled': return 'Programado';
      case 'cancelled': return 'Cancelado';
      default: return 'Desconocido';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !match) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">
          <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Error al cargar partido</h3>
        <p className="text-gray-600 mb-4">{error || 'Partido no encontrado'}</p>
        <Link
          to="/partidos"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
        >
          Volver a Partidos
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              {match.tournament_name}
            </h1>
            <p className="text-lg text-gray-600">{match.round}</p>
          </div>
          <div className="flex items-center space-x-4">
            <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(match.status)}`}>
              {getStatusText(match.status)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Información del Partido */}
        <div className="lg:col-span-2">
          <div className="bg-white shadow rounded-lg p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Información del Partido</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Torneo</label>
                <p className="mt-1 text-sm text-gray-900">{match.tournament_name}</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Ciudad</label>
                <p className="mt-1 text-sm text-gray-900">{match.tournament_city}</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Superficie</label>
                <p className="mt-1 text-sm text-gray-900">{match.tournament_surface}</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Ronda</label>
                <p className="mt-1 text-sm text-gray-900">{match.round}</p>
              </div>
              
              {match.court && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Pista</label>
                  <p className="mt-1 text-sm text-gray-900">{match.court}</p>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Tipo</label>
                <p className="mt-1 text-sm text-gray-900">
                  {match.is_doubles ? 'Dobles' : 'Singles'}
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700">Fecha Programada</label>
                <p className="mt-1 text-sm text-gray-900">{formatDate(match.scheduled_date)}</p>
              </div>
              
              {match.actual_start_date && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Inicio Real</label>
                  <p className="mt-1 text-sm text-gray-900">{formatDate(match.actual_start_date)}</p>
                </div>
              )}
              
              {match.actual_end_date && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Finalización</label>
                  <p className="mt-1 text-sm text-gray-900">{formatDate(match.actual_end_date)}</p>
                </div>
              )}
              
              {match.duration_minutes && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">Duración</label>
                  <p className="mt-1 text-sm text-gray-900">
                    {Math.floor(match.duration_minutes / 60)}h {match.duration_minutes % 60}m
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Participantes */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              {match.is_doubles ? 'Equipos' : 'Participantes'}
            </h2>
            
            <div className="space-y-4">
              {match.is_doubles ? (
                // Partidos de dobles - mostrar equipos
                <>
                  {/* Equipo 1 */}
                  {match.team1_name && (
                    <div className="p-4 border rounded-lg">
                      <h3 className="font-semibold text-gray-900 mb-2">{match.team1_name}</h3>
                      {match.team1_players && match.team1_players.length > 0 ? (
                        <div className="space-y-2">
                          {match.team1_players.map((player: any) => (
                            <div key={player.id} className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                <span className="text-blue-600 font-medium text-sm">
                                  {player.first_name[0]}{player.last_name[0]}
                                </span>
                              </div>
                              <span className="text-gray-700">
                                {player.first_name} {player.last_name}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gray-500 text-sm">Jugadores no disponibles</p>
                      )}
                    </div>
                  )}
                  
                  {/* Equipo 2 */}
                  {match.team2_name && (
                    <div className="p-4 border rounded-lg">
                      <h3 className="font-semibold text-gray-900 mb-2">{match.team2_name}</h3>
                      {match.team2_players && match.team2_players.length > 0 ? (
                        <div className="space-y-2">
                          {match.team2_players.map((player: any) => (
                            <div key={player.id} className="flex items-center space-x-3">
                              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                <span className="text-green-600 font-medium text-sm">
                                  {player.first_name[0]}{player.last_name[0]}
                                </span>
                              </div>
                              <span className="text-gray-700">
                                {player.first_name} {player.last_name}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gray-500 text-sm">Jugadores no disponibles</p>
                      )}
                    </div>
                  )}
                </>
              ) : (
                // Partidos de singles - mostrar participantes individuales
                match.participants && match.participants.length > 0 ? (
                  match.participants.map((participant, index) => (
                    <div key={participant.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                          {participant.profile_image_url ? (
                            <img
                              src={participant.profile_image_url}
                              alt={`${participant.first_name} ${participant.last_name}`}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <span className="text-gray-600 font-medium">
                              {participant.first_name[0]}{participant.last_name[0]}
                            </span>
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            {participant.first_name} {participant.last_name}
                          </h3>
                          <p className="text-sm text-gray-600">{participant.country_name}</p>
                          {participant.seed && (
                            <p className="text-xs text-blue-600">Seed #{participant.seed}</p>
                          )}
                        </div>
                      </div>
                      
                      {participant.is_winner && (
                        <div className="flex items-center text-green-600">
                          <svg className="w-5 h-5 mr-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          <span className="font-medium">Ganador</span>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No hay participantes disponibles</p>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Resultado */}
        <div className="lg:col-span-1">
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">Resultado</h2>
            
            {match.score ? (
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600 mb-2">{match.score}</div>
                {match.winner_first_name && match.winner_last_name && (
                  <p className="text-gray-600">
                    Ganador: {match.winner_first_name} {match.winner_last_name}
                  </p>
                )}
              </div>
            ) : (
              <div className="text-center text-gray-500">
                <p>Sin resultado</p>
                {match.status === 'scheduled' && (
                  <p className="text-sm mt-2">El partido aún no se ha jugado</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>


      <div className="mt-8">
        <Link
          to="/partidos"
          className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium"
        >
          ← Volver a Partidos
        </Link>
      </div>
    </div>
  );
};

export default MatchDetail;