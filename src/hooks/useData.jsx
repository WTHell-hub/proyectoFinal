// src/hooks/useData.js
import { useState, useEffect } from 'react';
import { pb } from '../pb';

export function useData(productor, isOnline, onLoteUpdate) {
  const [productos, setProductos] = useState([]);
  const [lotes, setLotes] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [eventos, setEventos] = useState([]);

  // Cargar datos iniciales
  useEffect(() => {
    if (productor) {
      cargarProductos();
      cargarLotes();
      cargarPagos();
    }
  }, [productor]);

  // Suscripción en tiempo real
  useEffect(() => {
    if (!productor || !isOnline) return;

    pb.collection('lotes').subscribe('*', function (e) {
      if (e.record.productor === productor.id) {
        cargarLotes();
        if (onLoteUpdate) onLoteUpdate(e.record);
      }
    });

    return () => {
      pb.collection('lotes').unsubscribe('*');
    };
  }, [productor, isOnline, onLoteUpdate]);

  const cargarProductos = async () => {
    try {
      const data = await pb.collection('productos').getFullList();
      setProductos(data);
      localStorage.setItem('cached_productos', JSON.stringify(data));
    } catch (err) {
      const cache = localStorage.getItem('cached_productos');
      if (cache) setProductos(JSON.parse(cache));
    }
  };

  const cargarLotes = async () => {
    try {
      const records = await pb.collection('lotes').getFullList({
        filter: `productor="${productor.id}"`,
        expand: 'producto',
        sort: '-created'
      });
      setLotes(records);
      localStorage.setItem('cached_lotes', JSON.stringify(records));
    } catch (err) {
      const cache = localStorage.getItem('cached_lotes');
      if (cache) setLotes(JSON.parse(cache));
    }
  };

  const cargarPagos = async () => {
    try {
      const records = await pb.collection('pagos').getFullList({
        filter: `productor="${productor.id}"`,
        sort: '-fecha'
      });
      setPagos(records);
      localStorage.setItem('cached_pagos', JSON.stringify(records));
    } catch (err) {
      const cache = localStorage.getItem('cached_pagos');
      if (cache) setPagos(JSON.parse(cache));
    }
  };

  const cargarEventos = async (loteId) => {
    try {
      const evs = await pb.collection('eventos').getFullList({
        filter: `lote="${loteId}"`,
        sort: 'created'
      });
      setEventos(evs);
      localStorage.setItem(`eventos_${loteId}`, JSON.stringify(evs));
    } catch (err) {
      const cache = localStorage.getItem(`eventos_${loteId}`);
      if (cache) setEventos(JSON.parse(cache));
    }
  };

  const crearLote = async (formData, fotos) => {
    const data = new FormData();
    data.append('productor', productor.id);
    data.append('producto', formData.producto);
    data.append('cantidad_estimada', formData.cantidad_estimada);
    data.append('fecha_prevista', formData.fecha_prevista);
    fotos.forEach(foto => data.append('fotos', foto));

    const record = await pb.collection('lotes').create(data);
    cargarLotes(); // Recargar tras crear
    return record;
  };

  const cancelarLote = async (loteId) => {
    await pb.collection('lotes').update(loteId, { estado: 'cancelado' });
    cargarLotes(); // Recargar tras cancelar
  };

  return { 
    productos, 
    lotes, 
    pagos, 
    eventos, 
    cargarEventos, 
    crearLote, 
    cancelarLote, 
    recargarLotes: cargarLotes, 
    recargarPagos: cargarPagos 
  };
}