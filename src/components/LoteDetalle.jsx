// src/components/LoteDetalle.jsx
import { styles } from '../styles/globalStyles';
import { calcularValores, formatearFecha, getColorEstado } from '../utils/helpers';
import OfflineBanner from './OfflineBanner';

export default function LoteDetalle({ lote, eventos, isOnline, onVolver, onCancelar }) {
  const { pesoNeto, valor } = calcularValores(lote);

  return (
    <div style={styles.container}>
      {!isOnline && <OfflineBanner />}
      <div style={styles.header}>
        <button onClick={onVolver} style={styles.backBtn}>← Volver</button>
        <h3 style={{margin:0}}>Detalle del Lote</h3>
      </div>
      
      <div style={styles.card}>
        <h2 style={{ margin: '0 0 10px 0', color: '#166534' }}>{lote.codigo}</h2>
        <p><strong>Producto:</strong> {lote.expand?.producto?.nombre || 'N/A'}</p>
        <p>
          <strong>Estado:</strong>{' '}
          <span style={{ color: getColorEstado(lote.estado), fontWeight: 'bold', textTransform: 'uppercase' }}>
            {lote.estado.replace('_', ' ')}
          </span>
        </p>
        
        <hr style={styles.divider} />
        <h4>Información de Peso y Precio</h4>
        <p><strong>Cantidad Estimada:</strong> {lote.cantidad_estimada} kg</p>
        
        {lote.peso_bruto > 0 && (
          <>
            <p><strong>Peso Bruto:</strong> {lote.peso_bruto} kg</p>
            <p><strong>Peso Recipiente:</strong> {lote.peso_recipiente} kg</p>
            <p><strong>Peso Neto:</strong> {pesoNeto.toFixed(2)} kg</p>
          </>
        )}

        {lote.estado === 'aceptado' && (
          <div style={styles.acceptedBox}>
            <p><strong>Calidad:</strong> {lote.calidad}</p>
            <p><strong>Precio/Kg:</strong> ${lote.precio_kilo}</p>
            <p style={{ fontSize: '18px', marginTop: '10px' }}><strong>Valor Total: ${valor.toFixed(2)}</strong></p>
          </div>
        )}

        {lote.estado === 'rechazado' && (
          <div style={styles.rejectedBox}>
            <p><strong>Motivo de Rechazo:</strong> {lote.motivo_rechazo}</p>
          </div>
        )}

        {lote.estado === 'anunciado' && (
          <button 
            onClick={onCancelar} 
            style={{...styles.cancelBtn, opacity: isOnline ? 1 : 0.5}} 
            disabled={!isOnline}
          >
            {isOnline ? 'Cancelar Anuncio' : 'Requiere conexión'}
          </button>
        )}

        <hr style={styles.divider} />
        <h4>Línea de Tiempo</h4>
        <div style={styles.timeline}>
          {eventos.map((ev) => (
            <div key={ev.id} style={styles.timelineItem}>
              <div style={styles.timelineDot} />
              <div style={styles.timelineContent}>
                <p style={{ margin: 0, fontWeight: 'bold', textTransform: 'capitalize' }}>
                  {ev.estado_nuevo.replace('_', ' ')}
                </p>
                <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>
                  {formatearFecha(ev.fecha || ev.created)}
                </p>
                {ev.detalle && (
                  <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#ef4444' }}>
                    {ev.detalle}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}