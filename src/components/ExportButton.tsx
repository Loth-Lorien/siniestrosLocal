'use client';

import React, { useState } from 'react';
import { FiDownload, FiFileText, FiFile } from 'react-icons/fi';

interface ExportButtonProps {
  data: any[];
  filename?: string;
  columns?: { key: string; label: string }[];
  className?: string;
}

export default function ExportButton({
  data,
  filename = 'export',
  columns,
  className = ''
}: ExportButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Convertir a CSV
  const exportToCSV = () => {
    if (!data || data.length === 0) {
      alert('No hay datos para exportar');
      return;
    }

    // Determinar columnas
    const cols = columns || Object.keys(data[0]).map(key => ({ key, label: key }));
    
    // Encabezados
    const headers = cols.map(col => col.label).join(',');
    
    // Filas
    const rows = data.map(row => 
      cols.map(col => {
        const value = row[col.key];
        // Escapar comas y comillas en los valores
        if (value === null || value === undefined) return '';
        const stringValue = String(value);
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      }).join(',')
    ).join('\n');

    const csv = `${headers}\n${rows}`;
    
    // Descargar
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setIsOpen(false);
  };

  // Convertir a JSON
  const exportToJSON = () => {
    if (!data || data.length === 0) {
      alert('No hay datos para exportar');
      return;
    }

    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.json`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    setIsOpen(false);
  };

  // Imprimir tabla
  const printTable = () => {
    if (!data || data.length === 0) {
      alert('No hay datos para imprimir');
      return;
    }

    const cols = columns || Object.keys(data[0]).map(key => ({ key, label: key }));
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${filename}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            h1 { color: #333; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f3f4f6; font-weight: bold; }
            tr:nth-child(even) { background-color: #f9fafb; }
            @media print {
              body { margin: 0; }
            }
          </style>
        </head>
        <body>
          <h1>${filename}</h1>
          <table>
            <thead>
              <tr>
                ${cols.map(col => `<th>${col.label}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${data.map(row => `
                <tr>
                  ${cols.map(col => `<td>${row[col.key] || ''}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
    }
    
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors ${className}`}
      >
        <FiDownload className="w-4 h-4" />
        <span>Exportar</span>
      </button>

      {/* Menú de opciones */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />

          {/* Opciones */}
          <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-200 z-50 animate-scale-in">
            <button
              onClick={exportToCSV}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
            >
              <FiFileText className="w-5 h-5 text-green-600" />
              <div>
                <div className="font-medium text-gray-900">CSV</div>
                <div className="text-xs text-gray-500">Excel, Sheets</div>
              </div>
            </button>

            <button
              onClick={exportToJSON}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left border-t border-gray-100"
            >
              <FiFile className="w-5 h-5 text-blue-600" />
              <div>
                <div className="font-medium text-gray-900">JSON</div>
                <div className="text-xs text-gray-500">Formato de datos</div>
              </div>
            </button>

            <button
              onClick={printTable}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left border-t border-gray-100"
            >
              <FiFileText className="w-5 h-5 text-gray-600" />
              <div>
                <div className="font-medium text-gray-900">Imprimir</div>
                <div className="text-xs text-gray-500">Vista de impresión</div>
              </div>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
