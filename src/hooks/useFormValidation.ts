import { useState, useEffect } from 'react';

interface ValidationRules {
  [key: string]: {
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    pattern?: RegExp;
    custom?: (value: any) => boolean;
    message?: string;
  };
}

interface ValidationErrors {
  [key: string]: string;
}

export function useFormValidation(initialValues: any, rules: ValidationRules) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});

  // Validar un campo individual
  const validateField = (name: string, value: any): string => {
    const rule = rules[name];
    if (!rule) return '';

    // Required
    if (rule.required && (!value || value.toString().trim() === '')) {
      return rule.message || 'Este campo es requerido';
    }

    // Min length
    if (rule.minLength && value.toString().length < rule.minLength) {
      return rule.message || `Debe tener al menos ${rule.minLength} caracteres`;
    }

    // Max length
    if (rule.maxLength && value.toString().length > rule.maxLength) {
      return rule.message || `No debe exceder ${rule.maxLength} caracteres`;
    }

    // Pattern
    if (rule.pattern && !rule.pattern.test(value.toString())) {
      return rule.message || 'Formato inválido';
    }

    // Custom validation
    if (rule.custom && !rule.custom(value)) {
      return rule.message || 'Valor inválido';
    }

    return '';
  };

  // Validar todos los campos
  const validateAll = (): boolean => {
    const newErrors: ValidationErrors = {};
    let isValid = true;

    Object.keys(rules).forEach(fieldName => {
      const error = validateField(fieldName, values[fieldName]);
      if (error) {
        newErrors[fieldName] = error;
        isValid = false;
      }
    });

    setErrors(newErrors);
    return isValid;
  };

  // Manejar cambio de valor
  const handleChange = (name: string, value: any) => {
    setValues((prev: any) => ({ ...prev, [name]: value }));

    // Validar solo si el campo ya fue tocado
    if (touched[name]) {
      const error = validateField(name, value);
      setErrors(prev => ({
        ...prev,
        [name]: error
      }));
    }
  };

  // Manejar blur (campo tocado)
  const handleBlur = (name: string) => {
    setTouched(prev => ({ ...prev, [name]: true }));
    
    // Validar al perder foco
    const error = validateField(name, values[name]);
    setErrors(prev => ({
      ...prev,
      [name]: error
    }));
  };

  // Resetear formulario
  const reset = () => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
  };

  return {
    values,
    errors,
    touched,
    handleChange,
    handleBlur,
    validateAll,
    reset,
    setValues
  };
}
