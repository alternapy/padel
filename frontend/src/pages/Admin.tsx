import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PlayerManagement from '../components/admin/PlayerManagement';
import TournamentManagement from '../components/admin/TournamentManagement';
import NewsManagement from '../components/admin/NewsManagement';
import UserManagement from '../components/admin/UserManagement';
import MatchManagement from '../components/admin/MatchManagement';
import TeamManagement from '../components/admin/TeamManagement';
import ConfigManagement from '../components/admin/ConfigManagement';

interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

const Admin: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('players');
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      navigate('/login');
      return;
    }

    setUser(JSON.parse(userData));
    setLoading(false);
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center mr-3">
                <span className="text-white font-bold text-lg">P</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Panel de Administración</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                Bienvenido, {user?.firstName} {user?.lastName}
              </span>
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Cerrar Sesión
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {[
              { id: 'players', name: 'Jugadores', icon: '👥' },
              { id: 'tournaments', name: 'Torneos', icon: '🏆' },
              { id: 'teams', name: 'Equipos', icon: '👥' },
              { id: 'matches', name: 'Partidos', icon: '⚡' },
              { id: 'news', name: 'Noticias', icon: '📰' },
              { id: 'users', name: 'Usuarios', icon: '👤' },
              { id: 'config', name: 'Configuración', icon: '⚙️' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.name}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {activeTab === 'players' && <PlayerManagement />}
          {activeTab === 'tournaments' && <TournamentManagement />}
          {activeTab === 'teams' && <TeamManagement />}
          {activeTab === 'matches' && <MatchManagement />}
          {activeTab === 'news' && <NewsManagement />}
          {activeTab === 'users' && <UserManagement />}
          {activeTab === 'config' && <ConfigManagement />}
        </div>
      </main>
    </div>
  );
};

export default Admin;
