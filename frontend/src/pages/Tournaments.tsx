import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

interface Tournament {
  id: number;
  name: string;
  location: string;
  start_date: string;
  end_date: string;
  status: 'upcoming' | 'ongoing' | 'finished';
  prize_money: number;
  currency: string;
  category: string;
  country_name: string;
}

const Tournaments: React.FC = () => {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'ongoing' | 'finished'>('all');
  const [error, setError] = useState<string | null>(null);

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

  useEffect(() => {
    fetchTournaments();
  }, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchTournaments = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: '1',
        limit: '50',
        status: filter
      });

      const response = await axios.get(`${API_URL}/api/tournaments?${params}`);

      if (response.data.success) {
        setTournaments(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching tournaments:', error);
      setError('Error al cargar torneos');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: Tournament['status']) => {
    switch (status) {
      case 'upcoming':
        return 'bg-blue-100 text-blue-800';
      case 'ongoing':
        return 'bg-green-100 text-green-800';
      case 'finished':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: Tournament['status']) => {
    switch (status) {
      case 'upcoming':
        return 'Próximo';
      case 'ongoing':
        return 'En Curso';
      case 'finished':
        return 'Finalizado';
      default:
        return status;
    }
  };

  const formatCurrency = (amount: number, currency: string) => {
    if (currency === 'PYG') {
      return `₲ ${amount.toLocaleString()}`;
    }
    return `${currency} ${amount.toLocaleString()}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading && tournaments.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">Torneos</h1>
        <p className="text-gray-600 mb-6">Descubre los próximos eventos y torneos de pádel</p>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-6" role="alert">
          <strong className="font-bold">Error:</strong>
          <span className="block sm:inline"> {error}</span>
        </div>
      )}

      {/* Filters */}
      <div className="mb-8 flex justify-center space-x-4">
        <button
          onClick={() => setFilter('all')}
          className={`px-5 py-2 rounded-lg font-medium transition-colors duration-300 ${
            filter === 'all' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Todos
        </button>
        <button
          onClick={() => setFilter('upcoming')}
          className={`px-5 py-2 rounded-lg font-medium transition-colors duration-300 ${
            filter === 'upcoming' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Próximos
        </button>
        <button
          onClick={() => setFilter('ongoing')}
          className={`px-5 py-2 rounded-lg font-medium transition-colors duration-300 ${
            filter === 'ongoing' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          En Curso
        </button>
        <button
          onClick={() => setFilter('finished')}
          className={`px-5 py-2 rounded-lg font-medium transition-colors duration-300 ${
            filter === 'finished' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          Finalizados
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tournaments.map((tournament) => (
          <div key={tournament.id} className="bg-white rounded-xl shadow-lg overflow-hidden transform hover:scale-105 transition-transform duration-300">
            <div className="p-6">
              <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full mb-3 ${getStatusColor(tournament.status)}`}>
                {getStatusText(tournament.status)}
              </span>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">{tournament.name}</h3>
              <p className="text-gray-600 mb-1">📍 {tournament.location}</p>
              <p className="text-gray-600 mb-1">🗓️ {formatDate(tournament.start_date)} - {formatDate(tournament.end_date)}</p>
              <p className="text-gray-600 mb-1">💰 Premio: {formatCurrency(tournament.prize_money, tournament.currency)}</p>
              <p className="text-gray-600 mb-4">🏅 Categoría: {tournament.category}</p>
              <Link 
                to={`/torneos/${tournament.id}`} 
                className="inline-block bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 transition-colors duration-300"
              >
                Ver Detalles
              </Link>
            </div>
          </div>
        ))}
      </div>

      {tournaments.length === 0 && !loading && (
        <div className="text-center py-12">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No se encontraron torneos</h3>
          <p className="mt-1 text-sm text-gray-500">No hay torneos disponibles con el filtro seleccionado.</p>
        </div>
      )}
    </div>
  );
};

export default Tournaments;