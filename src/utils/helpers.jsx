// src/utils/helpers.js

export const formatearFecha = (fechaStr) => {
  if (!fechaStr) return '-';
  return new Date(fechaStr.replace(" ", "T")).toLocaleDateString('es-ES', { 
    day: '2-digit', 
    month: 'short', 
    year: 'numeric', 
    hour: '2-digit', 
    minute: '2-digit' 
  });
};

export const calcularValores = (lote) => {
  if (!lote.peso_bruto || !lote.peso_recipiente) return { pesoNeto: 0, valor: 0 };
  
  const pesoNeto = lote.peso_bruto - lote.peso_recipiente;
  let factor = 0;
  
  if (lote.calidad === 'A') factor = 1.0;
  else if (lote.calidad === 'B') factor = 0.7;
  else if (lote.calidad === 'C') factor = 0.4;
  
  const valor = pesoNeto * lote.precio_kilo * factor;
  return { pesoNeto, valor };
};

export const getColorEstado = (estado) => {
  const colores = {
    anunciado: '#3b82f6', 
    recibido: '#8b5cf6', 
    en_control: '#f59e0b',
    aceptado: '#10b981', 
    rechazado: '#ef4444', 
    cancelado: '#6b7280'
  };
  return colores[estado] || '#333';
};