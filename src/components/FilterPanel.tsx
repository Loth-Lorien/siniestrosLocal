'use client';

import React, { useState } from 'react';
import { FiFilter, FiX, FiRefreshCw } from 'react-icons/fi';

interface FilterOption {
  id: string;
  label: string;
  type: 'text' | 'select' | 'date' | 'dateRange' | 'checkbox';
  options?: { value: any; label: string }[];
  placeholder?: string;
}

interface FilterPanelProps {
  filters: FilterOption[];
  onApplyFilters: (filters: Record<string, any>) => void;
  onResetFilters: () => void;
  initialValues?: Record<string, any>;
  showCount?: boolean;
  activeCount?: number;
}

export default function FilterPanel({
  filters,
  onApplyFilters,
  onResetFilters,
  initialValues = {},
  showCount = true,
  activeCount = 0
}: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [values, setValues] = useState<Record<string, any>>(initialValues);

  const handleChange = (id: string, value: any) => {
    setValues(prev => ({ ...prev, [id]: value }));
  };

  const handleApply = () => {
    onApplyFilters(values);
    setIsOpen(false);
  };

  const handleReset = () => {
    setValues({});
    onResetFilters();
  };

  const renderFilter = (filter: FilterOption) => {
    switch (filter.type) {
      case 'text':
        return (
          <input
            type="text"
            value={values[filter.id] || ''}
            onChange={(e) => handleChange(filter.id, e.target.value)}
            placeholder={filter.placeholder}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        );

      case 'select':
        return (
          <select
            value={values[filter.id] || ''}
            onChange={(e) => handleChange(filter.id, e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Todos</option>
            {filter.options?.map((option, index) => (
              <option key={index} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );

      case 'date':
        return (
          <input
            type="date"
            value={values[filter.id] || ''}
            onChange={(e) => handleChange(filter.id, e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        );

      case 'dateRange':
        return (
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={values[`${filter.id}_from`] || ''}
              onChange={(e) => handleChange(`${filter.id}_from`, e.target.value)}
              placeholder="Desde"
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <input
              type="date"
              value={values[`${filter.id}_to`] || ''}
              onChange={(e) => handleChange(`${filter.id}_to`, e.target.value)}
              placeholder="Hasta"
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        );

      case 'checkbox':
        return (
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={values[filter.id] || false}
              onChange={(e) => handleChange(filter.id, e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label className="ml-2 text-sm text-gray-700">
              {filter.label}
            </label>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="relative">
      {/* Botón de filtro */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
      >
        <FiFilter className="w-4 h-4" />
        <span>Filtros</span>
        {showCount && activeCount > 0 && (
          <span className="px-2 py-0.5 bg-blue-600 text-white text-xs rounded-full">
            {activeCount}
          </span>
        )}
      </button>

      {/* Panel de filtros */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />

          {/* Panel */}
          <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-50 animate-scale-in">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Filtros</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            {/* Filtros */}
            <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
              {filters.map((filter) => (
                <div key={filter.id}>
                  {filter.type !== 'checkbox' && (
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      {filter.label}
                    </label>
                  )}
                  {renderFilter(filter)}
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-4 border-t border-gray-200 bg-gray-50">
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors"
              >
                <FiRefreshCw className="w-4 h-4" />
                <span>Limpiar</span>
              </button>
              <button
                onClick={handleApply}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Aplicar Filtros
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
