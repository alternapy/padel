import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { newsService, News } from '../services/newsService';

const Home: React.FC = () => {
  const [news, setNews] = useState<News[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const response = await newsService.getPublishedNews(3);
        if (response.success) {
          setNews(response.data);
        }
      } catch (error) {
        console.error('Error fetching news:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();
  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="text-center">
      <h2 className="text-4xl font-bold text-gray-800 mb-6">
        Bienvenido a Padel Manager
      </h2>
      <p className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto">
        La plataforma definitiva para gestionar torneos de pádel, seguir rankings 
        y conectar con la comunidad de jugadores profesionales.
      </p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
        <Link 
          to="/jugadores" 
          className="bg-white p-8 rounded-lg shadow-lg hover:shadow-xl transition-shadow group"
        >
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-blue-200 transition-colors">
            <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold mb-3 text-gray-800">Jugadores</h3>
          <p className="text-gray-600">Explora perfiles de jugadores, estadísticas y rankings</p>
        </Link>

        <Link 
          to="/torneos" 
          className="bg-white p-8 rounded-lg shadow-lg hover:shadow-xl transition-shadow group"
        >
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-green-200 transition-colors">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold mb-3 text-gray-800">Torneos</h3>
          <p className="text-gray-600">Organiza y sigue torneos en tiempo real</p>
        </Link>

        <Link 
          to="/partidos" 
          className="bg-white p-8 rounded-lg shadow-lg hover:shadow-xl transition-shadow group"
        >
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-red-200 transition-colors">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold mb-3 text-gray-800">Partidos</h3>
          <p className="text-gray-600">Sigue los resultados y estadísticas en vivo</p>
        </Link>

        <Link 
          to="/rankings" 
          className="bg-white p-8 rounded-lg shadow-lg hover:shadow-xl transition-shadow group"
        >
          <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-yellow-200 transition-colors">
            <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold mb-3 text-gray-800">Rankings</h3>
          <p className="text-gray-600">Consulta las clasificaciones actuales</p>
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-8">
        <h3 className="text-2xl font-bold text-gray-800 mb-4">Últimas Noticias</h3>
        {loading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : news.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {news.map((article, index) => {
              const colors = ['border-blue-500', 'border-green-500', 'border-red-500'];
              const colorClass = colors[index % colors.length];
              
              return (
                <div key={article.id} className={`border-l-4 ${colorClass} pl-4`}>
                  <h4 className="font-semibold text-gray-800 mb-2">{article.title}</h4>
                  <p className="text-gray-600 text-sm mb-2">
                    {article.content.length > 100 
                      ? `${article.content.substring(0, 100)}...` 
                      : article.content}
                  </p>
                  <div className="text-xs text-gray-500">
                    <span>{formatDate(article.published_at || article.created_at)}</span>
                    <span className="mx-2">•</span>
                    <span>{article.author_first_name} {article.author_last_name}</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">No hay noticias publicadas en este momento.</p>
          </div>
        )}
        {news.length > 0 && (
          <div className="text-center mt-6">
            <Link 
              to="/noticias" 
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              Ver todas las noticias →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
