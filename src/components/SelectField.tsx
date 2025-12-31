import React from 'react';
import { FiAlertCircle, FiCheck } from 'react-icons/fi';

interface SelectFieldProps {
  label: string;
  name: string;
  value: any;
  onChange: (name: string, value: any) => void;
  onBlur: (name: string) => void;
  options: { value: any; label: string }[];
  error?: string;
  touched?: boolean;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  helpText?: string;
}

export default function SelectField({
  label,
  name,
  value,
  onChange,
  onBlur,
  options,
  error,
  touched,
  required = false,
  placeholder = 'Seleccionar...',
  disabled = false,
  className = '',
  helpText
}: SelectFieldProps) {
  const hasError = touched && error;
  const isValid = touched && !error && value;

  return (
    <div className={`mb-4 ${className}`}>
      <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      
      <div className="relative">
        <select
          id={name}
          name={name}
          value={value}
          onChange={(e) => onChange(name, e.target.value)}
          onBlur={() => onBlur(name)}
          disabled={disabled}
          className={`
            w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 transition-colors
            ${hasError 
              ? 'border-red-300 focus:border-red-500 focus:ring-red-200' 
              : isValid
              ? 'border-green-300 focus:border-green-500 focus:ring-green-200'
              : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
            }
            ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}
          `}
        >
          <option value="">{placeholder}</option>
          {options.map((option, index) => (
            <option key={index} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        
        {/* Icono de validación */}
        {touched && (
          <div className="absolute right-10 top-1/2 transform -translate-y-1/2 pointer-events-none">
            {hasError ? (
              <FiAlertCircle className="w-5 h-5 text-red-500" />
            ) : isValid ? (
              <FiCheck className="w-5 h-5 text-green-500" />
            ) : null}
          </div>
        )}
      </div>

      {/* Mensaje de error */}
      {hasError && (
        <p className="mt-1 text-sm text-red-600 flex items-center animate-slide-in">
          <FiAlertCircle className="w-4 h-4 mr-1" />
          {error}
        </p>
      )}

      {/* Texto de ayuda */}
      {helpText && !hasError && (
        <p className="mt-1 text-sm text-gray-500">{helpText}</p>
      )}
    </div>
  );
}
