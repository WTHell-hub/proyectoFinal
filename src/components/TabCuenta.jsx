// src/components/TabCuenta.jsx
import { styles } from '../styles/globalStyles';
import { calcularValores, formatearFecha } from '../utils/helpers';

export default function TabCuenta({ lotes, pagos }) {
  const totalAcreditado = lotes
    .filter(l => l.estado === 'aceptado')
    .reduce((sum, lote) => sum + calcularValores(lote).valor, 0);
  
  const totalPagado = pagos.reduce((sum, pago) => sum + pago.monto, 0);
  const saldoPendiente = totalAcreditado - totalPagado;

  return (
    <div>
      <div style={styles.cuentaCard}>
        <h3 style={{ margin: '0 0 15px 0', textAlign: 'center', color: '#166534' }}>Resumen Financiero</h3>
        <div style={styles.filaCuenta}>
          <span>Total Acreditado:</span>
          <strong style={{ color: '#10b981' }}>${totalAcreditado.toFixed(2)}</strong>
        </div>
        <div style={styles.filaCuenta}>
          <span>Total Pagado:</span>
          <strong style={{ color: '#3b82f6' }}>- ${totalPagado.toFixed(2)}</strong>
        </div>
        <hr style={styles.divider} />
        <div style={{...styles.filaCuenta, fontSize: '18px' }}>
          <span>Saldo Pendiente:</span>
          <strong style={{ color: saldoPendiente > 0 ? '#ef4444' : '#10b981' }}>
            ${saldoPendiente.toFixed(2)}
          </strong>
        </div>
      </div>

      <h3>Historial de Pagos</h3>
      {pagos.length === 0 ? (
        <p style={{ color: '#666', textAlign: 'center' }}>Aún no has recibido pagos.</p>
      ) : (
        pagos.map(pago => (
          <div key={pago.id} style={styles.pagoCard}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <strong style={{ color: '#166534' }}>+ ${pago.monto.toFixed(2)}</strong>
              <span style={{ fontSize: '12px', color: '#666' }}>{formatearFecha(pago.fecha)}</span>
            </div>
          </div>
        ))
      )}
    </div>
  );
}