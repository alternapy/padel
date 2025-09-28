import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

interface Match {
  id: number;
  tournament_id: number;
  round: string;
  court: string;
  scheduled_date: string;
  status: 'scheduled' | 'live' | 'completed';
  is_doubles: boolean;
  team1_id?: number;
  team2_id?: number;
  team1_name?: string;
  team2_name?: string;
  team1_players?: Array<{
    id: number;
    first_name: string;
    last_name: string;
    position: number;
  }>;
  team2_players?: Array<{
    id: number;
    first_name: string;
    last_name: string;
    position: number;
  }>;
  winner_id?: number;
  score?: string;
  duration_minutes?: number;
  tournament_name: string;
  participants: Array<{
    id: number;
    first_name: string;
    last_name: string;
    seed: number;
    is_winner: boolean;
    country_name?: string;
  }> | null;
}

interface Tournament {
  id: number;
  name: string;
}

interface Player {
  id: number;
  first_name: string;
  last_name: string;
  current_ranking: number;
}

interface Team {
  id: number;
  name: string;
  players: Array<{
    id: number;
    first_name: string;
    last_name: string;
    position: number;
    country_name: string;
  }>;
}

interface ConfigItem {
  id: number;
  key: string;
  value: string;
  description: string;
}

const MatchManagement: React.FC = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [matchRounds, setMatchRounds] = useState<string[]>([]);
  const [courts, setCourts] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showResultForm, setShowResultForm] = useState(false);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [resultMatch, setResultMatch] = useState<Match | null>(null);
  const [filter, setFilter] = useState<'all' | 'scheduled' | 'live' | 'completed'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [formData, setFormData] = useState({
    tournament_id: '',
    round: '',
    court: '',
    scheduled_date: '',
    is_doubles: false,
    // Para partidos de singles
    player1_id: '',
    player2_id: '',
    // Para partidos de dobles
    team1_id: '',
    team2_id: ''
  });
  const [resultData, setResultData] = useState({
    winner_id: '',
    score: '',
    duration_minutes: ''
  });

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

  const fetchMatches = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '10',
        status: filter === 'all' ? '' : filter
      });

      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/matches?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.data.success) {
        setMatches(response.data.data.matches);
        setTotalPages(response.data.data.pagination.pages);
      }
    } catch (error) {
      console.error('Error fetching matches:', error);
      setError('Error al cargar partidos');
    } finally {
      setLoading(false);
    }
  }, [currentPage, filter, API_URL]);

  const fetchTournaments = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/tournaments?page=1&limit=100`);
      if (response.data.success) {
        setTournaments(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching tournaments:', error);
    }
  }, [API_URL]);

  const fetchPlayers = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/players?page=1&limit=100`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.data.success) {
        setPlayers(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching players:', error);
    }
  }, [API_URL]);

  const fetchTeams = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/teams?page=1&limit=100`);
      if (response.data.success) {
        setTeams(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
    }
  }, [API_URL]);

  const fetchMatchConfigs = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/config`);
      if (response.data.success) {
        const configData = response.data.data;
        
        // Cargar rondas de partidos
        const matchRoundsConfig = configData.find((config: ConfigItem) => config.key === 'match_rounds');
        if (matchRoundsConfig) {
          const rounds = matchRoundsConfig.value
            .split(',')
            .map((round: string) => round.trim())
            .filter((round: string) => round.length > 0);
          setMatchRounds(rounds);
        }
        
        // Cargar canchas
        const courtsConfig = configData.find((config: ConfigItem) => config.key === 'courts');
        if (courtsConfig) {
          const courtsList = courtsConfig.value
            .split(',')
            .map((court: string) => court.trim())
            .filter((court: string) => court.length > 0);
          setCourts(courtsList);
        }
      }
    } catch (error) {
      console.error('Error fetching match configs:', error);
      // Fallback a valores por defecto si hay error
      setMatchRounds(['Primera Ronda', 'Segunda Ronda', 'Semifinal', 'Final']);
      setCourts(['Pista Central', 'Pista 1', 'Pista 2']);
    }
  }, [API_URL]);

  useEffect(() => {
    const fetchData = async () => {
      await Promise.all([
        fetchMatches(),
        fetchTournaments(),
        fetchPlayers(),
        fetchTeams(),
        fetchMatchConfigs()
      ]);
    };
    
    fetchData();
  }, [fetchMatches, fetchTournaments, fetchPlayers, fetchTeams, fetchMatchConfigs]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validación
    if (!formData.tournament_id || !formData.round || !formData.court || !formData.scheduled_date) {
      setError('Todos los campos requeridos deben ser proporcionados');
      return;
    }

    if (formData.is_doubles) {
      // Validación para partidos de dobles
      if (!formData.team1_id || !formData.team2_id) {
        setError('Se requieren 2 equipos para partidos de dobles');
        return;
      }
      if (formData.team1_id === formData.team2_id) {
        setError('Los equipos deben ser diferentes');
        return;
      }
    } else {
      // Validación para partidos de singles
      if (!formData.player1_id || !formData.player2_id) {
        setError('Se requieren 2 jugadores para partidos de singles');
        return;
      }
      if (formData.player1_id === formData.player2_id) {
        setError('Los jugadores deben ser diferentes');
        return;
      }
    }

    try {
      const token = localStorage.getItem('token');
      const url = editingMatch 
        ? `${API_URL}/api/matches/${editingMatch.id}`
        : `${API_URL}/api/matches`;
      
      const method = editingMatch ? 'put' : 'post';
      
      const submitData = {
        tournament_id: parseInt(formData.tournament_id),
        round: formData.round,
        court: formData.court,
        scheduled_date: formData.scheduled_date,
        is_doubles: formData.is_doubles,
        ...(formData.is_doubles ? {
          team1_id: parseInt(formData.team1_id),
          team2_id: parseInt(formData.team2_id)
        } : {
          player1_id: parseInt(formData.player1_id),
          player2_id: parseInt(formData.player2_id)
        })
      };
      
      const response = await axios[method](url, submitData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.data.success) {
        await fetchMatches();
        resetForm();
        setShowForm(false);
        setEditingMatch(null);
      }
    } catch (error: any) {
      console.error('Error saving match:', error);
      setError(error.response?.data?.message || 'Error al guardar partido');
    }
  };

  const handleEdit = (match: Match) => {
    setEditingMatch(match);
    
    // Cargar datos existentes del partido
    let player1_id = '';
    let player2_id = '';
    let team1_id = '';
    let team2_id = '';
    
    if (match.is_doubles) {
      // Para partidos de dobles, cargar team1_id y team2_id
      team1_id = match.team1_id?.toString() || '';
      team2_id = match.team2_id?.toString() || '';
    } else {
      // Para partidos de singles, cargar player1_id y player2_id desde participants
      if (match.participants && match.participants.length >= 2) {
        player1_id = match.participants[0].id.toString();
        player2_id = match.participants[1].id.toString();
      }
    }
    
    setFormData({
      tournament_id: match.tournament_id.toString(),
      round: match.round,
      court: match.court,
      scheduled_date: new Date(match.scheduled_date).toISOString().slice(0, 16),
      is_doubles: match.is_doubles,
      player1_id,
      player2_id,
      team1_id,
      team2_id
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar este partido?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_URL}/api/matches/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      await fetchMatches();
    } catch (error: any) {
      console.error('Error deleting match:', error);
      setError(error.response?.data?.message || 'Error al eliminar partido');
    }
  };

  const handleShowResultForm = (match: Match) => {
    setResultMatch(match);
    setResultData({
      winner_id: '',
      score: '',
      duration_minutes: ''
    });
    setShowResultForm(true);
  };

  const handleSubmitResult = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!resultData.winner_id || !resultData.score || !resultData.duration_minutes) {
      setError('Todos los campos son requeridos');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/api/matches/${resultMatch?.id}/result`, 
        { 
          winner_id: parseInt(resultData.winner_id), 
          score: resultData.score, 
          duration_minutes: parseInt(resultData.duration_minutes) 
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      await fetchMatches();
      setShowResultForm(false);
      setResultMatch(null);
      setResultData({ winner_id: '', score: '', duration_minutes: '' });
    } catch (error: any) {
      console.error('Error updating result:', error);
      setError(error.response?.data?.message || 'Error al actualizar resultado');
    }
  };

  const handleResultInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setResultData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const resetForm = () => {
    setFormData({
      tournament_id: '',
      round: '',
      court: '',
      scheduled_date: '',
      is_doubles: false,
      player1_id: '',
      player2_id: '',
      team1_id: '',
      team2_id: ''
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    setFormData(prev => {
      const newData = {
        ...prev,
        [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
      };
      
      // Si se cambia el tipo de partido (singles/dobles), limpiar los campos correspondientes
      if (name === 'is_doubles') {
        const isDoubles = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value === 'true';
        if (isDoubles) {
          // Cambiar a dobles, limpiar jugadores
          newData.player1_id = '';
          newData.player2_id = '';
        } else {
          // Cambiar a singles, limpiar equipos
          newData.team1_id = '';
          newData.team2_id = '';
        }
      }
      
      return newData;
    });
  };


  const getStatusColor = (status: string) => {
    switch (status) {
      case 'live':
        return 'bg-red-100 text-red-800 animate-pulse';
      case 'completed':
        return 'bg-gray-100 text-gray-800';
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'live':
        return 'En Vivo';
      case 'completed':
        return 'Finalizado';
      case 'scheduled':
        return 'Programado';
      default:
        return status;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading && matches.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Gestión de Partidos</h2>
        <button
          onClick={() => {
            resetForm();
            setEditingMatch(null);
            setShowForm(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
        >
          + Agregar Partido
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="flex space-x-4">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-md text-sm font-medium ${
              filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Todos
          </button>
          <button
            onClick={() => setFilter('scheduled')}
            className={`px-4 py-2 rounded-md text-sm font-medium ${
              filter === 'scheduled' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Programados
          </button>
          <button
            onClick={() => setFilter('live')}
            className={`px-4 py-2 rounded-md text-sm font-medium ${
              filter === 'live' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            En Vivo
          </button>
            <button
            onClick={() => setFilter('completed')}
            className={`px-4 py-2 rounded-md text-sm font-medium ${
              filter === 'completed' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Finalizados
            </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error:</strong>
          <span className="block sm:inline"> {error}</span>
          <button
            onClick={() => setError(null)}
            className="absolute top-0 bottom-0 right-0 px-4 py-3"
          >
            <span className="sr-only">Cerrar</span>
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingMatch ? 'Editar Partido' : 'Agregar Partido'}
              </h3>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Torneo *
                    </label>
                    <select
                      name="tournament_id"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.tournament_id}
                      onChange={handleInputChange}
                    >
                      <option value="">Seleccionar torneo</option>
                      {tournaments.map(tournament => (
                        <option key={tournament.id} value={tournament.id}>
                          {tournament.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Ronda *
                    </label>
                    <select
                      name="round"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.round}
                      onChange={handleInputChange}
                    >
                      <option value="">Seleccionar ronda</option>
                      {matchRounds.map((round) => (
                        <option key={round} value={round}>
                          {round}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Cancha *
                    </label>
                    <select
                      name="court"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.court}
                      onChange={handleInputChange}
                    >
                      <option value="">Seleccionar cancha</option>
                      {courts.map((court) => (
                        <option key={court} value={court}>
                          {court}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Fecha y Hora *
                    </label>
                    <input
                      type="datetime-local"
                      name="scheduled_date"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.scheduled_date}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
                
                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      name="is_doubles"
                      className="mr-2"
                      checked={formData.is_doubles}
                      onChange={handleInputChange}
                    />
                    <span className="text-sm font-medium text-gray-700">Partido de dobles</span>
                  </label>
                </div>

                {formData.is_doubles ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Equipo 1 *
                      </label>
                      <select
                        name="team1_id"
                        required
                        className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={formData.team1_id}
                        onChange={handleInputChange}
                      >
                        <option value="">Seleccionar equipo 1</option>
                        {teams.map(team => (
                          <option key={team.id} value={team.id}>
                            {team.name} ({team.players.map(p => `${p.first_name} ${p.last_name}`).join(' & ')})
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Equipo 2 *
                      </label>
                      <select
                        name="team2_id"
                        required
                        className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={formData.team2_id}
                        onChange={handleInputChange}
                      >
                        <option value="">Seleccionar equipo 2</option>
                        {teams.map(team => (
                          <option key={team.id} value={team.id}>
                            {team.name} ({team.players.map(p => `${p.first_name} ${p.last_name}`).join(' & ')})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Jugador 1 *
                      </label>
                      <select
                        name="player1_id"
                        required
                        className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={formData.player1_id}
                        onChange={handleInputChange}
                      >
                        <option value="">Seleccionar jugador 1</option>
                        {players.map(player => (
                          <option key={player.id} value={player.id}>
                            {player.first_name} {player.last_name} (Ranking: {player.current_ranking || 'N/A'})
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Jugador 2 *
                      </label>
                      <select
                        name="player2_id"
                        required
                        className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={formData.player2_id}
                        onChange={handleInputChange}
                      >
                        <option value="">Seleccionar jugador 2</option>
                        {players.map(player => (
                          <option key={player.id} value={player.id}>
                            {player.first_name} {player.last_name} (Ranking: {player.current_ranking || 'N/A'})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditingMatch(null);
                      resetForm();
                    }}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-md"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
                  >
                    {editingMatch ? 'Actualizar' : 'Crear'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Result Form Modal */}
      {showResultForm && resultMatch && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Registrar Resultado
              </h3>
              
              <form onSubmit={handleSubmitResult} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Ganador *
                  </label>
                  <select
                    name="winner_id"
                    required
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={resultData.winner_id}
                    onChange={handleResultInputChange}
                  >
                    <option value="">Seleccionar ganador</option>
                    {resultMatch.participants ? resultMatch.participants.map(participant => (
                      <option key={participant.id} value={participant.id}>
                        {participant.first_name} {participant.last_name}
                      </option>
                    )) : []}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Marcador *
                  </label>
                  <input
                    type="text"
                    name="score"
                    required
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={resultData.score}
                    onChange={handleResultInputChange}
                    placeholder="Ej: 6-4, 6-2"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Duración (minutos) *
                  </label>
                  <input
                    type="number"
                    name="duration_minutes"
                    required
                    min="1"
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={resultData.duration_minutes}
                    onChange={handleResultInputChange}
                    placeholder="120"
                  />
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowResultForm(false);
                      setResultMatch(null);
                      setResultData({ winner_id: '', score: '', duration_minutes: '' });
                    }}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-md"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md"
                  >
                    Guardar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Matches List */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Torneo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ronda
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Tipo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Participantes
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Fecha
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Resultado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {matches.map((match) => (
                <tr key={match.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {match.tournament_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {match.round}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      match.is_doubles 
                        ? 'bg-purple-100 text-purple-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {match.is_doubles ? 'Dobles' : 'Singles'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {match.is_doubles ? (
                      // Para partidos de dobles, mostrar equipos
                      <>
                        {match.team1_name && match.team2_name ? (
                          `${match.team1_name} vs ${match.team2_name}`
                        ) : (
                          'Equipos no asignados'
                        )}
                      </>
                    ) : (
                      // Para partidos de singles, mostrar jugadores
                      match.participants && match.participants.length >= 2 ? (
                        match.participants.map(p => 
                          `${p.first_name} ${p.last_name}${p.country_name ? ` (${p.country_name})` : ''}`
                        ).join(' vs ')
                      ) : (
                        'Jugadores no asignados'
                      )
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatDate(match.scheduled_date)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(match.status)}`}>
                      {getStatusText(match.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {match.status === 'completed' ? (
                      <div>
                        <div className="font-medium">{match.score}</div>
                        <div className="text-xs text-gray-500">
                          {match.duration_minutes} min
                        </div>
                      </div>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(match)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(match.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Eliminar
                      </button>
                      {match.status === 'scheduled' && (
                        <button
                          onClick={() => handleShowResultForm(match)}
                          className="text-green-600 hover:text-green-900"
                        >
                          Resultado
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center space-x-2">
                <button
            onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Anterior
                </button>
          <span className="px-3 py-2 text-sm font-medium text-gray-700">
            Página {currentPage} de {totalPages}
          </span>
                    <button
            onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Siguiente
                </button>
            </div>
          )}

      {matches.length === 0 && !loading && (
        <div className="text-center py-10">
          <p className="text-gray-500">No se encontraron partidos.</p>
        </div>
      )}
    </div>
  );
};

export default MatchManagement;