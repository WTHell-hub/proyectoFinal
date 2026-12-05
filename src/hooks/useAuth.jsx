// src/hooks/useAuth.js
import { useState, useEffect } from 'react';
import { pb } from '../pb';

export function useAuth() {
  const [productor, setProductor] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // 1. Escuchar cambios en la conexión
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // 2. Verificar sesión guardada
  useEffect(() => {
    const codigoGuardado = localStorage.getItem('productor_codigo');
    const productorGuardado = localStorage.getItem('productor_data');

    if (codigoGuardado && productorGuardado) {
      setProductor(JSON.parse(productorGuardado));
      setCargando(false);
      
      if (navigator.onLine) {
        validarProductor(codigoGuardado, true);
      }
    } else if (codigoGuardado && navigator.onLine) {
      validarProductor(codigoGuardado);
    } else {
      setCargando(false);
    }
  }, []);

  const validarProductor = async (codigo, silencioso = false) => {
    try {
      if (!silencioso) setCargando(true);
      setError('');
      const record = await pb.collection('productores').getFirstListItem(`codigo="${codigo}"`);
      setProductor(record);
      localStorage.setItem('productor_codigo', codigo);
      localStorage.setItem('productor_data', JSON.stringify(record));
    } catch (err) {
      if (err.status === 0 || err.message.includes('Failed to fetch')) {
        if (!silencioso) setError('Sin conexión. Mostrando datos guardados.');
      } else {
        setError('Código de productor no válido o no encontrado.');
        localStorage.removeItem('productor_codigo');
        localStorage.removeItem('productor_data');
        setProductor(null);
      }
    } finally {
      if (!silencioso) setCargando(false);
    }
  };

  const login = (codigoInput) => {
    if (codigoInput.trim() === '') return;
    if (!isOnline) {
      setError('Se requiere conexión a internet para iniciar sesión por primera vez.');
      return;
    }
    validarProductor(codigoInput.trim().toUpperCase());
  };

  const logout = () => {
    localStorage.removeItem('productor_codigo');
    localStorage.removeItem('productor_data');
    localStorage.removeItem('cached_lotes');
    localStorage.removeItem('cached_pagos');
    localStorage.removeItem('cached_productos');
    setProductor(null);
  };

  return { productor, error, cargando, isOnline, login, logout };
}