import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { matchService, Match, MatchFilters } from '../services/matchService';
import { useAuth } from '../contexts/AuthContext';

const Matches: React.FC = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'live' | 'completed' | 'scheduled'>('all');
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  });
  const { user } = useAuth();

  const loadMatches = async (filters: MatchFilters = {}) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await matchService.getMatches({
        ...filters,
        status: filter === 'all' ? undefined : filter,
        page: pagination.page,
        limit: pagination.limit
      });

      if (response.success) {
        setMatches(response.data.matches);
        setPagination(response.data.pagination);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar partidos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, [filter, pagination.page]);

  const handleFilterChange = (newFilter: 'all' | 'live' | 'completed' | 'scheduled') => {
    setFilter(newFilter);
    setPagination(prev => ({ ...prev, page: 1 }));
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getParticipantNames = (participants: any[]) => {
    return participants.map(p => `${p.first_name} ${p.last_name}`).join(' vs ');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 mb-4">
          <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Error al cargar partidos</h3>
        <p className="text-gray-600 mb-4">{error}</p>
        <button
          onClick={() => loadMatches()}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md"
        >
          Reintentar
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Partidos</h1>
            <p className="text-gray-600">Sigue todos los partidos de pádel en tiempo real</p>
          </div>
        </div>
        
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { key: 'all', label: 'Todos' },
            { key: 'live', label: 'En Vivo' },
            { key: 'completed', label: 'Finalizados' },
            { key: 'scheduled', label: 'Programados' }
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => handleFilterChange(key as any)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                filter === key
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {matches.map((match) => (
          <div key={match.id} className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold text-gray-800">{match.tournament_name}</h3>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(match.status)}`}>
                    {getStatusText(match.status)}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-2">{match.round}</p>
                {match.court && (
                  <p className="text-sm text-gray-500">Pista: {match.court}</p>
                )}
              </div>
              <div className="text-right text-sm text-gray-600">
                <div>{formatDate(match.scheduled_date)}</div>
                <div>{formatTime(match.scheduled_date)}</div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
              <div className="text-center">
                <div className="font-semibold text-gray-800">
                  {match.is_doubles ? (
                    match.team1_name || 'TBD'
                  ) : (
                    match.participants && match.participants[0] 
                      ? `${match.participants[0].first_name} ${match.participants[0].last_name}` 
                      : 'TBD'
                  )}
                </div>
                <div className="text-sm text-gray-600">
                  {match.is_doubles ? (
                    match.team1_players ? match.team1_players.map((p: any) => `${p.first_name} ${p.last_name}`).join(' & ') : ''
                  ) : (
                    match.participants && match.participants[0] ? match.participants[0].country_name : ''
                  )}
                </div>
              </div>
              
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600 mb-1">
                  {match.score || '-'}
                </div>
                {match.status === 'live' && (
                  <div className="flex items-center justify-center text-red-600">
                    <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse mr-2"></div>
                    <span className="text-sm font-medium">EN VIVO</span>
                  </div>
                )}
                {match.duration_minutes && (
                  <div className="text-xs text-gray-500 mt-1">
                    {Math.floor(match.duration_minutes / 60)}h {match.duration_minutes % 60}m
                  </div>
                )}
              </div>
              
              <div className="text-center">
                <div className="font-semibold text-gray-800">
                  {match.is_doubles ? (
                    match.team2_name || 'TBD'
                  ) : (
                    match.participants && match.participants[1] 
                      ? `${match.participants[1].first_name} ${match.participants[1].last_name}` 
                      : 'TBD'
                  )}
                </div>
                <div className="text-sm text-gray-600">
                  {match.is_doubles ? (
                    match.team2_players ? match.team2_players.map((p: any) => `${p.first_name} ${p.last_name}`).join(' & ') : ''
                  ) : (
                    match.participants && match.participants[1] ? match.participants[1].country_name : ''
                  )}
                </div>
              </div>
            </div>
            
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">
                  {match.tournament_city} - {match.tournament_surface}
                </span>
                <div className="flex gap-2">
                  <Link
                    to={`/partidos/${match.id}`}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
                  >
                    Ver Detalles
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {matches.length === 0 && !loading && (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No hay partidos</h3>
          <p className="mt-1 text-sm text-gray-500">No se encontraron partidos con el filtro seleccionado.</p>
        </div>
      )}

      {/* Paginación */}
      {pagination.pages > 1 && (
        <div className="mt-8 flex justify-center">
          <nav className="flex items-center space-x-2">
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
              disabled={pagination.page === 1}
              className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Anterior
            </button>
            
            {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
              const page = i + 1;
              return (
                <button
                  key={page}
                  onClick={() => setPagination(prev => ({ ...prev, page }))}
                  className={`px-3 py-2 text-sm font-medium rounded-md ${
                    pagination.page === page
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              );
            })}
            
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.pages, prev.page + 1) }))}
              disabled={pagination.page === pagination.pages}
              className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Siguiente
            </button>
          </nav>
        </div>
      )}
    </div>
  );
};

export default Matches;
