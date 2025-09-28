import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { matchService, CreateMatchData, UpdateMatchData, Match } from '../services/matchService';
import { playerService, Player } from '../services/playerService';
import { tournamentService } from '../services/tournamentService';
import { teamService, Team } from '../services/teamService';

interface Tournament {
  id: number;
  name: string;
  location: string;
  start_date: string;
  end_date: string;
}

const MatchForm: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);

  const [formData, setFormData] = useState({
    tournament_id: '',
    round: '',
    court: '',
    scheduled_date: '',
    is_doubles: false,
    participants: [
      { player_id: '', seed: '' },
      { player_id: '', seed: '' }
    ],
    team1_id: '',
    team2_id: ''
  });

  const [players, setPlayers] = useState<Player[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Cargar jugadores, torneos y equipos
        const [playersResponse, tournamentsResponse, teamsResponse] = await Promise.all([
          playerService.getPlayers({ limit: 1000 }),
          tournamentService.getTournaments({ limit: 1000 }),
          teamService.getTeams({ limit: 1000 })
        ]);

        if (playersResponse.success) {
          setPlayers(playersResponse.data);
        }

        if (tournamentsResponse.success) {
          setTournaments(tournamentsResponse.data);
        }

        if (teamsResponse.success) {
          setTeams(teamsResponse.data);
        }

        // Si es edición, cargar datos del partido
        if (isEdit && id) {
          const matchResponse = await matchService.getMatch(parseInt(id));
          if (matchResponse.success) {
            const match = matchResponse.data;
            setFormData({
              tournament_id: match.tournament_id.toString(),
              round: match.round,
              court: match.court || '',
              scheduled_date: new Date(match.scheduled_date).toISOString().slice(0, 16),
              is_doubles: match.is_doubles,
              participants: match.participants ? match.participants.map(p => ({
                player_id: p.id.toString(),
                seed: p.seed?.toString() || ''
              })) : [],
              team1_id: match.team1_id ? match.team1_id.toString() : '',
              team2_id: match.team2_id ? match.team2_id.toString() : ''
            });
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al cargar datos');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, isEdit]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    if (name.startsWith('participants.')) {
      const [_, index, field] = name.split('.');
      const participantIndex = parseInt(index);
      
      setFormData(prev => ({
        ...prev,
        participants: prev.participants.map((p, i) => 
          i === participantIndex 
            ? { ...p, [field]: value }
            : p
        )
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
      }));
    }
  };

  const addParticipant = () => {
    setFormData(prev => ({
      ...prev,
      participants: [...prev.participants, { player_id: '', seed: '' }]
    }));
  };

  const removeParticipant = (index: number) => {
    if (formData.participants.length > 2) {
      setFormData(prev => ({
        ...prev,
        participants: prev.participants.filter((_, i) => i !== index)
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      setError(null);

      const matchData = {
        ...formData,
        tournament_id: parseInt(formData.tournament_id),
        participants: formData.participants
          .filter(p => p.player_id)
          .map(p => ({
            player_id: parseInt(p.player_id),
            seed: p.seed ? parseInt(p.seed) : undefined
          })),
        team1_id: formData.team1_id ? parseInt(formData.team1_id) : undefined,
        team2_id: formData.team2_id ? parseInt(formData.team2_id) : undefined
      };

      if (isEdit && id) {
        await matchService.updateMatch({ id: parseInt(id), ...matchData } as UpdateMatchData);
      } else {
        await matchService.createMatch(matchData as CreateMatchData);
      }

      navigate('/partidos');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar partido');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !isEdit) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">
          {isEdit ? 'Editar Partido' : 'Nuevo Partido'}
        </h1>
        <p className="text-gray-600 mt-2">
          {isEdit ? 'Modifica los datos del partido' : 'Crea un nuevo partido de pádel'}
        </p>
      </div>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Información del Partido</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="tournament_id" className="block text-sm font-medium text-gray-700 mb-2">
                Torneo *
              </label>
              <select
                id="tournament_id"
                name="tournament_id"
                value={formData.tournament_id}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Seleccionar torneo</option>
                {tournaments && tournaments.map(tournament => (
                  <option key={tournament.id} value={tournament.id}>
                    {tournament.name} - {tournament.location}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="round" className="block text-sm font-medium text-gray-700 mb-2">
                Ronda *
              </label>
              <input
                type="text"
                id="round"
                name="round"
                value={formData.round}
                onChange={handleInputChange}
                required
                placeholder="Ej: Final, Semifinal, Cuartos de Final"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="court" className="block text-sm font-medium text-gray-700 mb-2">
                Pista
              </label>
              <input
                type="text"
                id="court"
                name="court"
                value={formData.court}
                onChange={handleInputChange}
                placeholder="Ej: Pista Central, Pista 1"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="scheduled_date" className="block text-sm font-medium text-gray-700 mb-2">
                Fecha y Hora *
              </label>
              <input
                type="datetime-local"
                id="scheduled_date"
                name="scheduled_date"
                value={formData.scheduled_date}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="is_doubles"
                name="is_doubles"
                checked={formData.is_doubles}
                onChange={handleInputChange}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="is_doubles" className="ml-2 block text-sm text-gray-900">
                Partido de dobles
              </label>
            </div>
          </div>
        </div>

        {/* Participantes - Solo para partidos de singles */}
        {!formData.is_doubles && (
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-medium text-gray-900">Participantes Individuales</h2>
              <button
                type="button"
                onClick={addParticipant}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Agregar Participante
              </button>
            </div>

            <div className="space-y-4">
              {formData.participants.map((participant, index) => (
                <div key={index} className="flex items-center space-x-4">
                  <div className="flex-1">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Jugador {index + 1} *
                    </label>
                    <select
                      name={`participants.${index}.player_id`}
                      value={participant.player_id}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Seleccionar jugador</option>
                      {players && players.map(player => (
                        <option key={player.id} value={player.id}>
                          {player.first_name} {player.last_name} ({player.country_name})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="w-24">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Seed
                    </label>
                    <input
                      type="number"
                      name={`participants.${index}.seed`}
                      value={participant.seed}
                      onChange={handleInputChange}
                      placeholder="1"
                      min="1"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  {formData.participants.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeParticipant(index)}
                      className="mt-6 bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-md text-sm"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Equipos - Solo para partidos de dobles */}
        {formData.is_doubles && (
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Equipos</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="team1_id" className="block text-sm font-medium text-gray-700 mb-2">
                  Equipo 1 *
                </label>
                <select
                  id="team1_id"
                  name="team1_id"
                  value={formData.team1_id}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Seleccionar equipo</option>
                  {teams && teams.map(team => (
                    <option key={team.id} value={team.id}>
                      {team.name} ({team.players.map(p => `${p.first_name} ${p.last_name}`).join(', ')})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="team2_id" className="block text-sm font-medium text-gray-700 mb-2">
                  Equipo 2 *
                </label>
                <select
                  id="team2_id"
                  name="team2_id"
                  value={formData.team2_id}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Seleccionar equipo</option>
                  {teams && teams.map(team => (
                    <option key={team.id} value={team.id}>
                      {team.name} ({team.players.map(p => `${p.first_name} ${p.last_name}`).join(', ')})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => navigate('/partidos')}
            className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {loading ? 'Guardando...' : (isEdit ? 'Actualizar' : 'Crear')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default MatchForm;
