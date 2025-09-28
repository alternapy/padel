import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface ConfigItem {
  id: number;
  key: string;
  value: string;
  description: string;
  created_at: string;
  updated_at: string;
}

const ConfigManagement: React.FC = () => {
  const [configs, setConfigs] = useState<ConfigItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [tagInputs, setTagInputs] = useState<{ [key: string]: string }>({});

  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/config`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.data.success) {
        setConfigs(response.data.data);
        // Inicializar inputs de tags
        const inputs: { [key: string]: string } = {};
        response.data.data.forEach((config: ConfigItem) => {
          inputs[config.key] = config.value;
        });
        setTagInputs(inputs);
      }
    } catch (error) {
      console.error('Error fetching configs:', error);
      setError('Error al cargar configuraciones');
    } finally {
      setLoading(false);
    }
  };

  const handleTagInputChange = (key: string, value: string) => {
    setTagInputs(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSaveConfig = async (key: string) => {
    try {
      const token = localStorage.getItem('token');
      const value = tagInputs[key];
      
      if (!value.trim()) {
        setError('El valor no puede estar vacío');
        return;
      }

      await axios.put(`${API_URL}/api/config/${key}`, 
        { value: value.trim() },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      await fetchConfigs();
      setEditingKey(null);
    } catch (error: any) {
      console.error('Error saving config:', error);
      setError(error.response?.data?.message || 'Error al guardar configuración');
    }
  };

  const handleCancelEdit = (key: string) => {
    // Restaurar valor original
    const originalConfig = configs.find(c => c.key === key);
    if (originalConfig) {
      setTagInputs(prev => ({
        ...prev,
        [key]: originalConfig.value
      }));
    }
    setEditingKey(null);
  };

  const handleStartEdit = (key: string) => {
    setEditingKey(key);
  };

  const parseTags = (value: string): string[] => {
    return value.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
  };

  const formatTags = (tags: string[]): string => {
    return tags.join(',');
  };

  const addTag = (key: string, newTag: string) => {
    if (!newTag.trim()) return;
    
    const currentTags = parseTags(tagInputs[key] || '');
    if (!currentTags.includes(newTag.trim())) {
      const updatedTags = [...currentTags, newTag.trim()];
      setTagInputs(prev => ({
        ...prev,
        [key]: formatTags(updatedTags)
      }));
    }
  };

  const removeTag = (key: string, tagToRemove: string) => {
    const currentTags = parseTags(tagInputs[key] || '');
    const updatedTags = currentTags.filter(tag => tag !== tagToRemove);
    setTagInputs(prev => ({
      ...prev,
      [key]: formatTags(updatedTags)
    }));
  };

  const getConfigDisplayName = (key: string): string => {
    switch (key) {
      case 'tournament_categories':
        return 'Categorías de Torneos';
      case 'match_rounds':
        return 'Rondas de Partidos';
      case 'courts':
        return 'Canchas';
      default:
        return key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  };

  const getConfigDescription = (key: string): string => {
    switch (key) {
      case 'tournament_categories':
        return 'Categorías disponibles para los torneos (ej: ATP 1000, ATP 500, etc.)';
      case 'match_rounds':
        return 'Rondas disponibles para los partidos (ej: Primera Ronda, Semifinal, etc.)';
      case 'courts':
        return 'Canchas disponibles para los partidos (ej: Pista Central, Pista 1, etc.)';
      default:
        return 'Configuración del sistema';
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Configuración del Sistema</h2>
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

      {/* Config Items */}
      <div className="space-y-6">
        {configs.map((config) => (
          <div key={config.id} className="bg-white shadow rounded-lg p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {getConfigDisplayName(config.key)}
                </h3>
                <p className="text-sm text-gray-600 mt-1">
                  {getConfigDescription(config.key)}
                </p>
              </div>
              {editingKey !== config.key && (
                <button
                  onClick={() => handleStartEdit(config.key)}
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  Editar
                </button>
              )}
            </div>

            {editingKey === config.key ? (
              <div className="space-y-4">
                {/* Tag Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Valores (separados por comas)
                  </label>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {parseTags(tagInputs[config.key] || '').map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800"
                      >
                        {tag}
                        <button
                          onClick={() => removeTag(config.key, tag)}
                          className="ml-2 text-blue-600 hover:text-blue-800"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Agregar nuevo valor..."
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag(config.key, e.currentTarget.value);
                          e.currentTarget.value = '';
                        }
                      }}
                    />
                    <button
                      onClick={(e) => {
                        const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                        addTag(config.key, input.value);
                        input.value = '';
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      Agregar
                    </button>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => handleCancelEdit(config.key)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-md"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => handleSaveConfig(config.key)}
                    className="px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap gap-2">
                  {parseTags(config.value).map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                {parseTags(config.value).length === 0 && (
                  <p className="text-gray-500 text-sm italic">No hay valores configurados</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {configs.length === 0 && !loading && (
        <div className="text-center py-10">
          <p className="text-gray-500">No se encontraron configuraciones.</p>
        </div>
      )}
    </div>
  );
};

export default ConfigManagement;
