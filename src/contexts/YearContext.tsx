'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { API_URL } from '../config/api';

interface YearContextType {
  selectedYear: number;
  setSelectedYear: (year: number) => void;
  availableYears: number[];
  setAvailableYears: (years: number[]) => void;
  isLoadingYears: boolean;
  setIsLoadingYears: (loading: boolean) => void;
  loadAvailableYears: () => Promise<void>;
}

const YearContext = createContext<YearContextType | undefined>(undefined);

export function YearProvider({ children }: { children: ReactNode }) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [availableYears, setAvailableYears] = useState<number[]>([currentYear]);
  const [isLoadingYears, setIsLoadingYears] = useState<boolean>(false);

  // Cargar años disponibles al montar el componente
  useEffect(() => {
    loadAvailableYears();
  }, []);

  const loadAvailableYears = async () => {
    try {
      setIsLoadingYears(true);
      const authData = localStorage.getItem('auth_credentials');
      if (!authData) return;

      const { username, password } = JSON.parse(authData);
      const basicAuth = btoa(`${username}:${password}`);

      const response = await fetch(`${API_URL}/siniestros/anios-disponibles`, {
        headers: {
          'Authorization': `Basic ${basicAuth}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        const years = data.map((item: { anio: number }) => item.anio);
        setAvailableYears(years.length > 0 ? years : [currentYear]);
        
        // Si el año actual no está en la lista, seleccionar el más reciente
        if (years.length > 0 && !years.includes(currentYear)) {
          setSelectedYear(years[0]);
        }
      }
    } catch (error) {
      console.error('Error cargando años disponibles:', error);
      setAvailableYears([currentYear]);
    } finally {
      setIsLoadingYears(false);
    }
  };

  return (
    <YearContext.Provider 
      value={{ 
        selectedYear, 
        setSelectedYear, 
        availableYears, 
        setAvailableYears,
        isLoadingYears,
        setIsLoadingYears,
        loadAvailableYears
      }}
    >
      {children}
    </YearContext.Provider>
  );
}

export function useYear() {
  const context = useContext(YearContext);
  if (context === undefined) {
    throw new Error('useYear must be used within a YearProvider');
  }
  return context;
}
