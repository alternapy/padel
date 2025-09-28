import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

interface Tournament {
  id: number;
  name: string;
  location: string;
  country_id: number;
  country_name: string;
  country_code: string;
  start_date: string;
  end_date: string;
  prize_money: number;
  currency: string;
  category: string;
  status: string;
  description: string;
  created_at: string;
  updated_at: string;
}

interface Country {
  id: number;
  name: string;
  code: string;
}

interface ConfigItem {
  id: number;
  key: string;
  value: string;
  description: string;
}

const TournamentManagement: React.FC = () => {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [tournamentCategories, setTournamentCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingTournament, setEditingTournament] = useState<Tournament | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    country_id: 0,
    start_date: '',
    end_date: '',
    prize_money: 0,
    currency: 'PYG',
    category: '',
    status: 'upcoming',
    description: ''
  });

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

  const fetchTournaments = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '10',
        search: searchTerm,
        status: statusFilter
      });

      const response = await axios.get(`${API_URL}/api/tournaments?${params}`);

      if (response.data.success) {
        setTournaments(response.data.data);
        setTotalPages(response.data.pagination.pages);
      }
    } catch (error) {
      console.error('Error fetching tournaments:', error);
      setError('Error al cargar torneos');
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, statusFilter, API_URL]);

  const fetchCountries = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/countries`);
      if (response.data.success) {
        setCountries(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching countries:', error);
    }
  }, [API_URL]);

  const fetchTournamentCategories = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/api/config`);
      if (response.data.success) {
        const configData = response.data.data;
        const tournamentCategoriesConfig = configData.find((config: ConfigItem) => config.key === 'tournament_categories');
        
        if (tournamentCategoriesConfig) {
          // Dividir el string por comas y limpiar espacios en blanco
          const categories = tournamentCategoriesConfig.value
            .split(',')
            .map((category: string) => category.trim())
            .filter((category: string) => category.length > 0);
          
          setTournamentCategories(categories);
        }
      }
    } catch (error) {
      console.error('Error fetching tournament categories:', error);
      // Fallback a categorías por defecto si hay error
      setTournamentCategories(['ATP 1000', 'ATP 500', 'ATP 250', 'Challenger', 'Futures']);
    }
  }, [API_URL]);

  useEffect(() => {
    const fetchData = async () => {
      await Promise.all([
        fetchTournaments(),
        fetchCountries(),
        fetchTournamentCategories()
      ]);
    };
    
    fetchData();
  }, [fetchTournaments, fetchCountries, fetchTournamentCategories]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validación en el frontend
    if (!formData.name.trim()) {
      setError('El nombre del torneo es requerido');
      return;
    }
    if (!formData.location.trim()) {
      setError('La ubicación es requerida');
      return;
    }
    if (!formData.country_id || formData.country_id === 0) {
      setError('Debe seleccionar un país');
      return;
    }
    if (!formData.start_date) {
      setError('La fecha de inicio es requerida');
      return;
    }
    if (!formData.end_date) {
      setError('La fecha de fin es requerida');
      return;
    }
    if (!formData.prize_money || formData.prize_money <= 0) {
      setError('El premio debe ser mayor a 0');
      return;
    }
    if (!formData.category.trim()) {
      setError('La categoría es requerida');
      return;
    }
    
    try {
      const token = localStorage.getItem('token');
      const url = editingTournament 
        ? `${API_URL}/api/tournaments/${editingTournament.id}`
        : `${API_URL}/api/tournaments`;
      
      const method = editingTournament ? 'put' : 'post';
      
      const response = await axios[method](url, formData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.data.success) {
        await fetchTournaments();
        resetForm();
        setShowForm(false);
        setEditingTournament(null);
      }
    } catch (error: any) {
      console.error('Error saving tournament:', error);
      setError(error.response?.data?.message || 'Error al guardar torneo');
    }
  };

  const handleEdit = (tournament: Tournament) => {
    setEditingTournament(tournament);
    
    // Formatear las fechas para el input de tipo date (YYYY-MM-DD)
    const formatDateForInput = (dateString: string) => {
      if (!dateString) return '';
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    };
    
    setFormData({
      name: tournament.name,
      location: tournament.location,
      country_id: tournament.country_id || 1, // Usar 1 como valor por defecto (Paraguay)
      start_date: formatDateForInput(tournament.start_date),
      end_date: formatDateForInput(tournament.end_date),
      prize_money: tournament.prize_money,
      currency: tournament.currency,
      category: tournament.category,
      status: tournament.status,
      description: tournament.description || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar este torneo?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`${API_URL}/api/tournaments/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.data.success) {
        await fetchTournaments();
      }
    } catch (error: any) {
      console.error('Error deleting tournament:', error);
      setError(error.response?.data?.message || 'Error al eliminar torneo');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      location: '',
      country_id: 1, // Usar 1 como valor por defecto (Paraguay)
      start_date: '',
      end_date: '',
      prize_money: 0,
      currency: 'PYG',
      category: '',
      status: 'upcoming',
      description: ''
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'prize_money' || name === 'country_id' ? Number(value) : value
    }));
  };

  const getStatusColor = (status: string) => {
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

  const getStatusText = (status: string) => {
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
    return new Intl.NumberFormat('es-PY', {
      style: 'currency',
      currency: currency === 'PYG' ? 'PYG' : 'USD',
      minimumFractionDigits: 0
    }).format(amount);
  };

  if (loading && tournaments.length === 0) {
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
        <h2 className="text-2xl font-bold text-gray-900">Gestión de Torneos</h2>
        <button
          onClick={() => {
            resetForm();
            setEditingTournament(null);
            setShowForm(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium"
        >
          + Agregar Torneo
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Buscar
            </label>
            <input
              type="text"
              placeholder="Buscar por nombre o ubicación..."
              className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Estado
            </label>
            <select
              className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Todos</option>
              <option value="upcoming">Próximos</option>
              <option value="ongoing">En Curso</option>
              <option value="finished">Finalizados</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('all');
                setCurrentPage(1);
              }}
              className="w-full bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              Limpiar Filtros
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
          <strong className="font-bold">Error:</strong>
          <span className="block sm:inline"> {error}</span>
          <button
            onClick={() => setError(null)}
            className="absolute top-0 right-0 px-4 py-3"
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
                {editingTournament ? 'Editar Torneo' : 'Agregar Torneo'}
              </h3>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre del Torneo *
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.name}
                      onChange={handleInputChange}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Ubicación *
                    </label>
                    <input
                      type="text"
                      name="location"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.location}
                      onChange={handleInputChange}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      País *
                    </label>
                    <select
                      name="country_id"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.country_id}
                      onChange={handleInputChange}
                    >
                      {countries.map(country => (
                        <option key={country.id} value={country.id}>
                          {country.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Categoría *
                    </label>
                    <select
                      name="category"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.category}
                      onChange={handleInputChange}
                    >
                      <option value="">Seleccionar categoría</option>
                      {tournamentCategories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Fecha de Inicio *
                    </label>
                    <input
                      type="date"
                      name="start_date"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.start_date}
                      onChange={handleInputChange}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Fecha de Fin *
                    </label>
                    <input
                      type="date"
                      name="end_date"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.end_date}
                      onChange={handleInputChange}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Premio *
                    </label>
                    <input
                      type="number"
                      name="prize_money"
                      required
                      min="0"
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.prize_money}
                      onChange={handleInputChange}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Moneda *
                    </label>
                    <select
                      name="currency"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.currency}
                      onChange={handleInputChange}
                    >
                      <option value="PYG">Guaraní (₲)</option>
                      <option value="USD">Dólar ($)</option>
                      <option value="EUR">Euro (€)</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Estado *
                    </label>
                    <select
                      name="status"
                      required
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData.status}
                      onChange={handleInputChange}
                    >
                      <option value="upcoming">Próximo</option>
                      <option value="ongoing">En Curso</option>
                      <option value="finished">Finalizado</option>
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción
                  </label>
                  <textarea
                    name="description"
                    rows={3}
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.description}
                    onChange={handleInputChange}
                  />
                </div>
                
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditingTournament(null);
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
                    {editingTournament ? 'Actualizar' : 'Crear'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Tournaments Table */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <div className="px-4 py-5 sm:p-6">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Torneo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ubicación
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fechas
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Premio
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {tournaments.map((tournament) => (
                  <tr key={tournament.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {tournament.name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {tournament.category}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{tournament.location}</div>
                      <div className="text-sm text-gray-500">{tournament.country_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {new Date(tournament.start_date).toLocaleDateString('es-PY')}
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(tournament.end_date).toLocaleDateString('es-PY')}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {formatCurrency(tournament.prize_money, tournament.currency)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(tournament.status)}`}>
                        {getStatusText(tournament.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEdit(tournament)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(tournament.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-gray-700">
                Página {currentPage} de {totalPages}
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Anterior
                </button>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}

          {tournaments.length === 0 && !loading && (
            <div className="text-center py-8 text-gray-500">
              No se encontraron torneos
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TournamentManagement;
