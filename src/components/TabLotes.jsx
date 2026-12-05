// src/components/TabLotes.jsx
import { useState } from 'react';
import { styles } from '../styles/globalStyles';
import { getColorEstado } from '../utils/helpers';

export default function TabLotes({ lotes, onVerDetalle }) {
  const [filtroEstado, setFiltroEstado] = useState('todos');
  
  const estados = ['todos', 'anunciado', 'recibido', 'en_control', 'aceptado', 'rechazado', 'cancelado'];
  const lotesFiltrados = lotes.filter(l => filtroEstado === 'todos' || l.estado === filtroEstado);

  return (
    <div>
      <div style={styles.filtros}>
        {estados.map(est => (
          <button 
            key={est} 
            onClick={() => setFiltroEstado(est)} 
            style={{
              ...styles.filtroBtn, 
              backgroundColor: filtroEstado === est ? '#166534' : '#e2e8f0', 
              color: filtroEstado === est ? 'white' : '#333'
            }}
          >
            {est.replace('_', ' ')}
          </button>
        ))}
      </div>

      {lotesFiltrados.map(lote => (
        <div key={lote.id} style={styles.loteCard} onClick={() => onVerDetalle(lote)}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ margin: 0 }}>{lote.codigo}</h4>
            <span style={{...styles.badge, backgroundColor: getColorEstado(lote.estado)}}>
              {lote.estado.replace('_', ' ')}
            </span>
          </div>
          <p style={{ margin: '5px 0', fontSize: '14px', color: '#555' }}>
            {lote.expand?.producto?.nombre || 'Producto'} - {lote.cantidad_estimada} kg (est.)
          </p>
        </div>
      ))}

      {lotesFiltrados.length === 0 && (
        <p style={{ textAlign: 'center', color: '#666' }}>No hay lotes en este estado.</p>
      )}
    </div>
  );
}