import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const Header: React.FC = () => {
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <header className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
              <span className="text-blue-600 font-bold text-lg">P</span>
            </div>
            <h1 className="text-2xl font-bold">Padel Manager</h1>
          </Link>
          
          <nav className="hidden md:flex space-x-8">
            <Link
              to="/"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/') 
                  ? 'bg-blue-700 text-white' 
                  : 'text-blue-100 hover:bg-blue-700 hover:text-white'
              }`}
            >
              Inicio
            </Link>
            <Link
              to="/jugadores"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/jugadores') 
                  ? 'bg-blue-700 text-white' 
                  : 'text-blue-100 hover:bg-blue-700 hover:text-white'
              }`}
            >
              Jugadores
            </Link>
            <Link
              to="/torneos"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/torneos') 
                  ? 'bg-blue-700 text-white' 
                  : 'text-blue-100 hover:bg-blue-700 hover:text-white'
              }`}
            >
              Torneos
            </Link>
            <Link
              to="/partidos"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/partidos') 
                  ? 'bg-blue-700 text-white' 
                  : 'text-blue-100 hover:bg-blue-700 hover:text-white'
              }`}
            >
              Partidos
            </Link>
            <Link
              to="/rankings"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/rankings') 
                  ? 'bg-blue-700 text-white' 
                  : 'text-blue-100 hover:bg-blue-700 hover:text-white'
              }`}
            >
              Rankings
            </Link>
            <Link
              to="/noticias"
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/noticias') 
                  ? 'bg-blue-700 text-white' 
                  : 'text-blue-100 hover:bg-blue-700 hover:text-white'
              }`}
            >
              Noticias
            </Link>
          </nav>

          <div className="flex items-center space-x-4">
            <Link
              to="/login"
              className="bg-blue-700 hover:bg-blue-800 px-4 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Iniciar Sesión
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
