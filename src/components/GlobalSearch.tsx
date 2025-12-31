'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FiSearch, FiX, FiFileText, FiMapPin, FiUsers, FiBarChart2, FiFile } from 'react-icons/fi';

interface SearchResult {
  id: string;
  title: string;
  subtitle?: string;
  type: 'siniestro' | 'sucursal' | 'usuario' | 'page';
  path: string;
  icon: any;
}

export default function GlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();

  // Páginas principales para búsqueda
  const pages: SearchResult[] = [
    { id: 'dashboard', title: 'Dashboard', type: 'page', path: '/dashboard', icon: FiBarChart2 },
    { id: 'siniestros', title: 'Siniestros', type: 'page', path: '/siniestros', icon: FiFileText },
    { id: 'sucursales', title: 'Sucursales', type: 'page', path: '/sucursales', icon: FiMapPin },
    { id: 'usuarios', title: 'Usuarios', type: 'page', path: '/usuarios', icon: FiUsers },
    { id: 'estadisticas', title: 'Estadísticas', type: 'page', path: '/estadisticas', icon: FiBarChart2 },
    { id: 'reportes', title: 'Reportes', type: 'page', path: '/reportes', icon: FiFile },
    { id: 'powerbi', title: 'Power BI', type: 'page', path: '/powerbi', icon: FiBarChart2 },
  ];

  // Abrir/cerrar modal con Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
      
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Búsqueda en tiempo real
  useEffect(() => {
    if (!query.trim()) {
      setResults(pages);
      return;
    }

    const searchTerm = query.toLowerCase();
    const filtered = pages.filter(page => 
      page.title.toLowerCase().includes(searchTerm)
    );

    setResults(filtered);
    setSelectedIndex(0);
  }, [query]);

  // Navegación con teclado
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % results.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + results.length) % results.length);
      } else if (e.key === 'Enter' && results[selectedIndex]) {
        e.preventDefault();
        handleSelect(results[selectedIndex]);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex]);

  const handleSelect = (result: SearchResult) => {
    router.push(result.path);
    setIsOpen(false);
    setQuery('');
  };

  const handleClose = () => {
    setIsOpen(false);
    setQuery('');
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-start justify-center pt-20 animate-fade-in"
      onClick={handleClose}
    >
      <div 
        className="bg-white rounded-xl shadow-2xl w-full max-w-2xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra de búsqueda */}
        <div className="flex items-center p-4 border-b border-gray-200">
          <FiSearch className="w-5 h-5 text-gray-400 mr-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar páginas, siniestros, sucursales..."
            className="flex-1 outline-none text-lg"
            autoFocus
          />
          <button
            onClick={() => setIsOpen(false)}
            className="ml-3 text-gray-400 hover:text-gray-600"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* Resultados */}
        <div className="max-h-96 overflow-y-auto">
          {results.length > 0 ? (
            <div className="p-2">
              {results.map((result, index) => {
                const Icon = result.icon;
                return (
                  <button
                    key={result.id}
                    onClick={() => handleSelect(result)}
                    className={`
                      w-full flex items-center p-3 rounded-lg text-left transition-colors
                      ${index === selectedIndex 
                        ? 'bg-blue-50 border-2 border-blue-500' 
                        : 'hover:bg-gray-50'
                      }
                    `}
                  >
                    <div className={`
                      p-2 rounded-lg mr-3
                      ${index === selectedIndex ? 'bg-blue-100' : 'bg-gray-100'}
                    `}>
                      <Icon className={`w-5 h-5 ${index === selectedIndex ? 'text-blue-600' : 'text-gray-600'}`} />
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{result.title}</div>
                      {result.subtitle && (
                        <div className="text-sm text-gray-500">{result.subtitle}</div>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 uppercase">
                      {result.type === 'page' ? 'Página' : result.type}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">
              <FiSearch className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>No se encontraron resultados para "{query}"</p>
            </div>
          )}
        </div>

        {/* Footer con atajos */}
        <div className="p-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-4">
            <span>
              <kbd className="px-2 py-1 bg-white border border-gray-300 rounded">↑↓</kbd> Navegar
            </span>
            <span>
              <kbd className="px-2 py-1 bg-white border border-gray-300 rounded">Enter</kbd> Seleccionar
            </span>
            <span>
              <kbd className="px-2 py-1 bg-white border border-gray-300 rounded">Esc</kbd> Cerrar
            </span>
          </div>
          <div className="flex items-center gap-1">
            <kbd className="px-2 py-1 bg-white border border-gray-300 rounded">Ctrl</kbd>
            <span>+</span>
            <kbd className="px-2 py-1 bg-white border border-gray-300 rounded">K</kbd>
          </div>
        </div>
      </div>
    </div>
  );
}
