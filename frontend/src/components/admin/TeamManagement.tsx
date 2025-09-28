import React, { useState, useEffect } from 'react';
import { teamService, Team, CreateTeamData, UpdateTeamData } from '../../services/teamService';
import { playerService } from '../../services/playerService';

const TeamManagement: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [availablePlayers, setAvailablePlayers] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    player_ids: [] as number[]
  });

  useEffect(() => {
    fetchTeams();
    fetchAvailablePlayers();
  }, [currentPage, search]);

  const fetchTeams = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await teamService.getTeams({
        page: currentPage,
        limit: 10,
        search: search || undefined
      });

      if (response.success) {
        setTeams(response.data);
        setTotalPages(response.pagination.pages);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar equipos');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailablePlayers = async () => {
    try {
      const response = await teamService.getAvailablePlayers();
      if (response.success) {
        setAvailablePlayers(response.data);
      }
    } catch (err) {
      console.error('Error fetching available players:', err);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    if (name === 'player_ids') {
      const select = e.target as HTMLSelectElement;
      const selectedOptions = Array.from(select.selectedOptions);
      const playerIds = selectedOptions.map(option => parseInt(option.value));
      setFormData(prev => ({ ...prev, [name]: playerIds }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      setError(null);

      if (editingTeam) {
        await teamService.updateTeam(editingTeam.id, formData);
      } else {
        await teamService.createTeam(formData as CreateTeamData);
      }

      setShowForm(false);
      setEditingTeam(null);
      setFormData({ name: '', player_ids: [] });
      fetchTeams();
      fetchAvailablePlayers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar equipo');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (team: Team) => {
    setEditingTeam(team);
    setFormData({
      name: team.name,
      player_ids: team.players.map(p => p.id)
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`¿Estás seguro de que quieres eliminar el equipo "${name}"?`)) {
      return;
    }

    try {
      setLoading(true);
      await teamService.deleteTeam(id);
      fetchTeams();
      fetchAvailablePlayers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al eliminar equipo');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingTeam(null);
    setFormData({ name: '', player_ids: [] });
  };

  if (loading && teams.length === 0) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestión de Equipos</h2>
          <p className="mt-2 text-gray-600">
            Administra los equipos para partidos de dobles
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="mt-4 sm:mt-0 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
        >
          + Nuevo Equipo
        </button>
      </div>

      {/* Filtros */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Buscar equipos
            </label>
            <input
              type="text"
              placeholder="Buscar por nombre..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-end">
            <div className="text-sm text-gray-600">
              {teams.length} equipo{teams.length !== 1 ? 's' : ''} encontrado{teams.length !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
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

      {/* Formulario */}
      {showForm && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {editingTeam ? 'Editar Equipo' : 'Nuevo Equipo'}
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                Nombre del Equipo *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Ej: Las Águilas"
              />
            </div>

            <div>
              <label htmlFor="player_ids" className="block text-sm font-medium text-gray-700 mb-2">
                Jugadores (selecciona exactamente 2) *
              </label>
              <select
                id="player_ids"
                name="player_ids"
                multiple
                value={formData.player_ids.map(String)}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                size={6}
              >
                {availablePlayers.map(player => (
                  <option key={player.id} value={player.id}>
                    {player.first_name} {player.last_name} ({player.country_name})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">
                Mantén presionado Ctrl (Cmd en Mac) para seleccionar múltiples jugadores
              </p>
            </div>

            <div className="flex justify-end space-x-4">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading || formData.player_ids.length !== 2}
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Guardando...' : (editingTeam ? 'Actualizar' : 'Crear')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lista de equipos */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {teams.map((team) => (
            <li key={team.id}>
              <div className="px-4 py-4 flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium text-gray-900">{team.name}</h3>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleEdit(team)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(team.id, team.name)}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                  
                  <div className="mt-2">
                    <div className="text-sm text-gray-600">
                      <strong>Jugadores:</strong>
                    </div>
                    <div className="mt-1 space-y-1">
                      {team.players.map((player, index) => (
                        <div key={player.id} className="text-sm text-gray-500">
                          {index + 1}. {player.first_name} {player.last_name} ({player.country_name})
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Página {currentPage} de {totalPages}
            </div>
            <div className="flex space-x-2">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Anterior
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-2 text-sm font-medium rounded-md ${
                    currentPage === page 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              ))}
              <button 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Siguiente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamManagement;
