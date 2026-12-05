// src/components/TabAnunciar.jsx
import { useState } from 'react';
import { styles } from '../styles/globalStyles';

export default function TabAnunciar({ productos, onCrearLote, isOnline }) {
  const [formData, setFormData] = useState({
    producto: productos.length > 0 ? productos[0].id : '',
    cantidad_estimada: '',
    fecha_prevista: new Date().toISOString().split('T')[0],
  });
  const [fotos, setFotos] = useState([]);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '', codigo: '' });
  const [enviando, setEnviando] = useState(false);

  // Si los productos cargan después, seleccionamos el primero por defecto
  if (formData.producto === '' && productos.length > 0) {
    setFormData(prev => ({ ...prev, producto: productos[0].id }));
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isOnline) return alert("Necesitas conexión a internet para anunciar una entrega.");
    
    setEnviando(true);
    setMensaje({ tipo: '', texto: '', codigo: '' });

    try {
      const record = await onCrearLote(formData, fotos);
      setMensaje({ tipo: 'exito', texto: '¡Anuncio registrado!', codigo: record.codigo });
      setFormData({ ...formData, cantidad_estimada: '' });
      setFotos([]);
      e.target.reset();
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'Error al registrar.', codigo: '' });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div style={styles.card}>
      <h3>Anunciar nueva entrega</h3>
      <form onSubmit={handleSubmit} style={styles.form}>
        <label style={styles.label}>Producto:</label>
        <select 
          value={formData.producto} 
          onChange={(e) => setFormData({...formData, producto: e.target.value})} 
          style={styles.input} 
          required 
          disabled={!isOnline}
        >
          {productos.map(p => <option key={p.id} value={p.id}>{p.nombre} (${p.precio_kilo}/kg)</option>)}
        </select>

        <label style={styles.label}>Cantidad estimada (kg):</label>
        <input 
          type="number" 
          min="0.1" 
          step="any" 
          value={formData.cantidad_estimada} 
          onChange={(e) => setFormData({...formData, cantidad_estimada: e.target.value})} 
          style={styles.input} 
          placeholder="Ej: 50" 
          required 
          disabled={!isOnline} 
        />

        <label style={styles.label}>Fecha prevista:</label>
        <input 
          type="date" 
          min={new Date().toISOString().split('T')[0]} 
          value={formData.fecha_prevista} 
          onChange={(e) => setFormData({...formData, fecha_prevista: e.target.value})} 
          style={styles.input} 
          required 
          disabled={!isOnline} 
        />

        <label style={styles.label}>Fotos (máx 3):</label>
        <input 
          type="file" 
          multiple 
          accept="image/*" 
          onChange={(e) => setFotos(Array.from(e.target.files).slice(0, 3))} 
          style={styles.fileInput} 
          disabled={!isOnline} 
        />

        <button type="submit" disabled={enviando || !isOnline} style={{...styles.button, opacity: isOnline ? 1 : 0.5}}>
          {enviando ? 'Enviando...' : (isOnline ? 'Registrar Anuncio' : 'Requiere conexión')}
        </button>
      </form>

      {mensaje.texto && (
        <div style={{...styles.mensaje, backgroundColor: mensaje.tipo === 'exito' ? '#dcfce7' : '#fee2e2', color: mensaje.tipo === 'exito' ? '#166534' : '#991b1b'}}>
          <p>{mensaje.texto}</p>
          {mensaje.codigo && <p><strong>Código:</strong> {mensaje.codigo}</p>}
        </div>
      )}
    </div>
  );
}