// src/components/TabPrecios.jsx
import { styles } from '../styles/globalStyles';

export default function TabPrecios({ productos }) {
  return (
    <div>
      <h3 style={{ color: '#166534', marginBottom: '15px' }}>Precios Vigentes</h3>
      {productos.map(prod => (
        <div key={prod.id} style={styles.productoCard}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ margin: 0 }}>{prod.nombre}</h4>
            <span style={{ fontWeight: 'bold', color: '#166534', fontSize: '18px' }}>${prod.precio_kilo}/kg</span>
          </div>
          <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#666' }}>Vida útil: {prod.vida_util_dias} días</p>
        </div>
      ))}

      <h3 style={{ color: '#166534', marginTop: '25px', marginBottom: '15px' }}>Factores de Calidad</h3>
      <p style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>El precio final se calcula multiplicando el precio por kilo por estos factores:</p>
      <div style={styles.factorCard}><span><strong>Calidad A</strong></span><span style={{ fontWeight: 'bold', color: '#10b981' }}>100%</span></div>
      <div style={styles.factorCard}><span><strong>Calidad B</strong></span><span style={{ fontWeight: 'bold', color: '#f59e0b' }}>70%</span></div>
      <div style={styles.factorCard}><span><strong>Calidad C</strong></span><span style={{ fontWeight: 'bold', color: '#ef4444' }}>40%</span></div>
    </div>
  );
}