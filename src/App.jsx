// src/App.jsx
import { useState, useEffect, useRef } from 'react';
import { useAuth } from './hooks/useAuth';
import { useData } from './hooks/useData';
import { styles } from './styles/globalStyles';

// Componentes visuales
import Login from './components/Login';
import OfflineBanner from './components/OfflineBanner';
import TabAnunciar from './components/TabAnunciar';
import TabLotes from './components/TabLotes';
import TabCuenta from './components/TabCuenta';
import TabPrecios from './components/TabPrecios';
import LoteDetalle from './components/LoteDetalle';

function App() {
  // 1. Hook de Autenticación y Conexión
  const { productor, error, cargando, isOnline, login, logout } = useAuth();
  
  // 2. Estado de Navegación
  const [tabActual, setTabActual] = useState('anunciar');
  const [loteSeleccionado, setLoteSeleccionado] = useState(null);

  // Ref para el WebSocket (evita bucles infinitos en el useEffect)
  const loteAbiertoRef = useRef(null);
  useEffect(() => {
    loteAbiertoRef.current = loteSeleccionado;
  }, [loteSeleccionado]);

  // 3. Callback para tiempo real
  const handleLoteUpdate = (updatedLote) => {
    // Si el usuario está viendo el detalle de este lote, lo actualizamos
    if (loteAbiertoRef.current && loteAbiertoRef.current.id === updatedLote.id) {
      setLoteSeleccionado(updatedLote);
      cargarEventos(updatedLote.id); 
    }
  };

  // 4. Hook de Datos (le pasamos el callback de tiempo real)
  const { 
    productos, 
    lotes, 
    pagos, 
    eventos, 
    cargarEventos, 
    crearLote, 
    cancelarLote 
  } = useData(productor, isOnline, handleLoteUpdate);

  // --- MANEJADORES DE EVENTOS ---
  const verDetalle = (lote) => {
    setLoteSeleccionado(lote);
    cargarEventos(lote.id);
    setTabActual('detalle');
  };

  const handleCancelar = async () => {
    if (!window.confirm("¿Estás seguro de que deseas cancelar este anuncio?")) return;
    try {
      await cancelarLote(loteSeleccionado.id);
      alert("Anuncio cancelado correctamente.");
      setTabActual('lista');
    } catch (err) {
      alert("Error al cancelar: " + (err.message || "Verifica que el lote siga en estado 'anunciado'."));
    }
  };

  // --- RENDERIZADO ---
  if (cargando) return <div style={styles.center}>Cargando...</div>;
  
  if (!productor) {
    return <Login onLogin={login} isOnline={isOnline} error={error} />;
  }

  if (tabActual === 'detalle' && loteSeleccionado) {
    return (
      <LoteDetalle 
        lote={loteSeleccionado} 
        eventos={eventos} 
        isOnline={isOnline} 
        onVolver={() => setTabActual('lista')} 
        onCancelar={handleCancelar} 
      />
    );
  }

  return (
    <div style={styles.container}>
      {!isOnline && <OfflineBanner />}
      
      <div style={styles.header}>
        <h2>Hola, {productor.nombre}</h2>
        <button onClick={logout} style={styles.logoutBtn}>Salir</button>
      </div>

      <div style={styles.tabs}>
        <button onClick={() => setTabActual('anunciar')} style={{...styles.tab, borderBottom: tabActual === 'anunciar' ? '3px solid #166534' : '3px solid transparent'}}>Anunciar</button>
        <button onClick={() => setTabActual('lista')} style={{...styles.tab, borderBottom: tabActual === 'lista' ? '3px solid #166534' : '3px solid transparent'}}>Lotes</button>
        <button onClick={() => setTabActual('cuenta')} style={{...styles.tab, borderBottom: tabActual === 'cuenta' ? '3px solid #166534' : '3px solid transparent'}}>Cuenta</button>
        <button onClick={() => setTabActual('precios')} style={{...styles.tab, borderBottom: tabActual === 'precios' ? '3px solid #166534' : '3px solid transparent'}}>Precios</button>
      </div>

      {tabActual === 'anunciar' && <TabAnunciar productos={productos} onCrearLote={crearLote} isOnline={isOnline} />}
      {tabActual === 'lista' && <TabLotes lotes={lotes} onVerDetalle={verDetalle} />}
      {tabActual === 'cuenta' && <TabCuenta lotes={lotes} pagos={pagos} />}
      {tabActual === 'precios' && <TabPrecios productos={productos} />}
    </div>
  );
}

export default App;