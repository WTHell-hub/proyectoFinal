import { useState, useEffect, useRef } from 'react';
import { pb } from './pb';

function App() {
  // --- ESTADOS DE SESIÓN ---
  const [codigoInput, setCodigoInput] = useState('');
  const [productor, setProductor] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  // --- ESTADO DE CONEXIÓN ---
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // --- ESTADOS DE NAVEGACIÓN ---
  const [tabActual, setTabActual] = useState('anunciar'); 
  const [loteSeleccionado, setLoteSeleccionado] = useState(null);

  // --- ESTADOS DE DATOS ---
  const [productos, setProductos] = useState([]);
  const [lotes, setLotes] = useState([]);
  const [pagos, setPagos] = useState([]);
  const [eventos, setEventos] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('todos');

  // --- ESTADOS DEL FORMULARIO DE ANUNCIO ---
  const [formData, setFormData] = useState({
    producto: '',
    cantidad_estimada: '',
    fecha_prevista: new Date().toISOString().split('T')[0],
  });
  const [fotos, setFotos] = useState([]);
  const [mensajeAnuncio, setMensajeAnuncio] = useState({ tipo: '', texto: '', codigo: '' });
  const [enviando, setEnviando] = useState(false);

  const loteAbiertoRef = useRef(null);
  useEffect(() => {
    loteAbiertoRef.current = loteSeleccionado;
  }, [loteSeleccionado]);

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

  // 2. Verificar sesión guardada (con soporte offline)
  useEffect(() => {
    const codigoGuardado = localStorage.getItem('productor_codigo');
    const productorGuardado = localStorage.getItem('productor_data');

    if (codigoGuardado && productorGuardado) {
      // Si hay datos guardados, los usamos de inmediato para que la app abra rápido
      setProductor(JSON.parse(productorGuardado));
      setCargando(false);
      
      // Si hay internet, validamos en segundo plano
      if (navigator.onLine) {
        validarProductor(codigoGuardado, true);
      }
    } else if (codigoGuardado && navigator.onLine) {
      validarProductor(codigoGuardado);
    } else {
      setCargando(false);
    }
  }, []);

  // 3. Cargar datos iniciales y suscripciones
  useEffect(() => {
    if (productor) {
      cargarProductos();
      cargarLotes();
      cargarPagos();
    }
  }, [productor]);

  // 4. Suscripción en tiempo real
  useEffect(() => {
    if (!productor || !isOnline) return;

    pb.collection('lotes').subscribe('*', function (e) {
      if (e.record.productor === productor.id) {
        cargarLotes();
        if (loteAbiertoRef.current && loteAbiertoRef.current.id === e.record.id) {
          setLoteSeleccionado(e.record);
          pb.collection('eventos').getFullList({
            filter: `lote="${e.record.id}"`,
            sort: 'created'
          }).then(evs => {
            setEventos(evs);
            localStorage.setItem(`eventos_${e.record.id}`, JSON.stringify(evs));
          });
        }
      }
    });

    return () => {
      pb.collection('lotes').unsubscribe('*');
    };
  }, [productor, isOnline]);

  const validarProductor = async (codigo, silencioso = false) => {
    try {
      if (!silencioso) setCargando(true);
      setError('');
      const record = await pb.collection('productores').getFirstListItem(`codigo="${codigo}"`);
      setProductor(record);
      localStorage.setItem('productor_codigo', codigo);
      localStorage.setItem('productor_data', JSON.stringify(record));
    } catch (err) {
      // Si falla por red, no borramos la sesión, dejamos que use el modo offline
      if (err.status === 0 || err.message.includes('Failed to fetch')) {
        if (!silencioso) setError('Sin conexión. Mostrando datos guardados.');
      } else {
        // Si el código realmente no existe
        setError('Código de productor no válido o no encontrado.');
        localStorage.removeItem('productor_codigo');
        localStorage.removeItem('productor_data');
        setProductor(null);
      }
    } finally {
      if (!silencioso) setCargando(false);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (codigoInput.trim() === '') return;
    if (!isOnline) {
      setError('Se requiere conexión a internet para iniciar sesión por primera vez.');
      return;
    }
    validarProductor(codigoInput.trim().toUpperCase());
  };

  const handleLogout = () => {
    localStorage.removeItem('productor_codigo');
    localStorage.removeItem('productor_data');
    // Opcional: limpiar caché de lotes y pagos
    localStorage.removeItem('cached_lotes');
    localStorage.removeItem('cached_pagos');
    localStorage.removeItem('cached_productos');
    setProductor(null);
    setCodigoInput('');
    setTabActual('anunciar');
  };

  // --- CARGA DE DATOS CON CACHÉ ---
  const cargarProductos = async () => {
    try {
      const data = await pb.collection('productos').getFullList();
      setProductos(data);
      localStorage.setItem('cached_productos', JSON.stringify(data));
      if (data.length > 0) setFormData(prev => ({ ...prev, producto: data[0].id }));
    } catch (err) {
      const cache = localStorage.getItem('cached_productos');
      if (cache) {
        const data = JSON.parse(cache);
        setProductos(data);
        if (data.length > 0) setFormData(prev => ({ ...prev, producto: data[0].id }));
      }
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

  const verDetalle = async (lote) => {
    setLoteSeleccionado(lote);
    setTabActual('detalle');
    try {
      const evs = await pb.collection('eventos').getFullList({
        filter: `lote="${lote.id}"`,
        sort: 'created'
      });
      setEventos(evs);
      localStorage.setItem(`eventos_${lote.id}`, JSON.stringify(evs));
    } catch (err) {
      const cache = localStorage.getItem(`eventos_${lote.id}`);
      if (cache) setEventos(JSON.parse(cache));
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

  // --- ACCIONES ---
  const cancelarLote = async () => {
    if (!isOnline) return alert("Necesitas conexión a internet para realizar esta acción.");
    if (!window.confirm("¿Estás seguro de que deseas cancelar este anuncio?")) return;
    
    try {
      await pb.collection('lotes').update(loteSeleccionado.id, { estado: 'cancelado' });
      alert("Anuncio cancelado correctamente.");
      cargarLotes();
      setTabActual('lista');
    } catch (err) {
      alert("Error al cancelar: " + (err.message || "Verifica que el lote siga en estado 'anunciado'."));
    }
  };

  const handleAnunciar = async (e) => {
    e.preventDefault();
    if (!isOnline) return alert("Necesitas conexión a internet para anunciar una entrega.");
    
    setEnviando(true);
    setMensajeAnuncio({ tipo: '', texto: '', codigo: '' });

    try {
      const data = new FormData();
      data.append('productor', productor.id);
      data.append('producto', formData.producto);
      data.append('cantidad_estimada', formData.cantidad_estimada);
      data.append('fecha_prevista', formData.fecha_prevista);
      fotos.forEach(foto => data.append('fotos', foto));

      const record = await pb.collection('lotes').create(data);
      
      setMensajeAnuncio({ tipo: 'exito', texto: '¡Anuncio registrado!', codigo: record.codigo });
      setFormData({ ...formData, cantidad_estimada: '' });
      setFotos([]);
      e.target.reset();
      cargarLotes(); 
    } catch (err) {
      setMensajeAnuncio({ tipo: 'error', texto: err.message || 'Error al registrar.', codigo: '' });
    } finally {
      setEnviando(false);
    }
  };

  // --- HELPERS ---
  const formatearFecha = (fechaStr) => {
    if (!fechaStr) return '-';
    return new Date(fechaStr.replace(" ", "T")).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const calcularValores = (lote) => {
    if (!lote.peso_bruto || !lote.peso_recipiente) return { pesoNeto: 0, valor: 0 };
    const pesoNeto = lote.peso_bruto - lote.peso_recipiente;
    let factor = 0;
    if (lote.calidad === 'A') factor = 1.0;
    else if (lote.calidad === 'B') factor = 0.7;
    else if (lote.calidad === 'C') factor = 0.4;
    const valor = pesoNeto * lote.precio_kilo * factor;
    return { pesoNeto, valor };
  };

  const getColorEstado = (estado) => {
    const colores = {
      anunciado: '#3b82f6', recibido: '#8b5cf6', en_control: '#f59e0b',
      aceptado: '#10b981', rechazado: '#ef4444', cancelado: '#6b7280'
    };
    return colores[estado] || '#333';
  };

  const totalAcreditado = lotes.filter(l => l.estado === 'aceptado').reduce((sum, lote) => sum + calcularValores(lote).valor, 0);
  const totalPagado = pagos.reduce((sum, pago) => sum + pago.monto, 0);
  const saldoPendiente = totalAcreditado - totalPagado;

  if (cargando) return <div style={styles.center}>Cargando...</div>;

  // --- PANTALLA DE LOGIN ---
  if (!productor) {
    return (
      <div style={styles.container}>
        {!isOnline && <div style={styles.offlineBanner}>Estás sin conexión. Conéctate para iniciar sesión.</div>}
        <h1 style={styles.title}>AgroAcopio</h1>
        <p style={styles.subtitle}>Ingresa tu código de productor</p>
        <form onSubmit={handleLogin} style={styles.form}>
          <input type="text" value={codigoInput} onChange={(e) => setCodigoInput(e.target.value)} placeholder="Ej: PROD-001" style={styles.input} disabled={!isOnline} />
          {error && <p style={styles.error}>{error}</p>}
          <button type="submit" style={styles.button} disabled={!isOnline}>Entrar</button>
        </form>
      </div>
    );
  }

  // --- PANTALLA DE DETALLE ---
  if (tabActual === 'detalle' && loteSeleccionado) {
    const { pesoNeto, valor } = calcularValores(loteSeleccionado);
    return (
      <div style={styles.container}>
        {!isOnline && <div style={styles.offlineBanner}>⚠️ Modo Offline: Los datos mostrados pueden estar desactualizados.</div>}
        <div style={styles.header}>
          <button onClick={() => setTabActual('lista')} style={styles.backBtn}>← Volver</button>
          <h3 style={{margin:0}}>Detalle del Lote</h3>
        </div>
        
        <div style={styles.card}>
          <h2 style={{ margin: '0 0 10px 0', color: '#166534' }}>{loteSeleccionado.codigo}</h2>
          <p><strong>Producto:</strong> {loteSeleccionado.expand?.producto?.nombre || 'N/A'}</p>
          <p><strong>Estado:</strong> <span style={{ color: getColorEstado(loteSeleccionado.estado), fontWeight: 'bold', textTransform: 'uppercase' }}>{loteSeleccionado.estado.replace('_', ' ')}</span></p>
          
          <hr style={styles.divider} />
          <h4>Información de Peso y Precio</h4>
          <p><strong>Cantidad Estimada:</strong> {loteSeleccionado.cantidad_estimada} kg</p>
          
          {loteSeleccionado.peso_bruto > 0 && (
            <>
              <p><strong>Peso Bruto:</strong> {loteSeleccionado.peso_bruto} kg</p>
              <p><strong>Peso Recipiente:</strong> {loteSeleccionado.peso_recipiente} kg</p>
              <p><strong>Peso Neto:</strong> {pesoNeto.toFixed(2)} kg</p>
            </>
          )}

          {loteSeleccionado.estado === 'aceptado' && (
            <div style={styles.acceptedBox}>
              <p><strong>Calidad:</strong> {loteSeleccionado.calidad}</p>
              <p><strong>Precio/Kg:</strong> ${loteSeleccionado.precio_kilo}</p>
              <p style={{ fontSize: '18px', marginTop: '10px' }}><strong>Valor Total: ${valor.toFixed(2)}</strong></p>
            </div>
          )}

          {loteSeleccionado.estado === 'rechazado' && (
            <div style={styles.rejectedBox}>
              <p><strong>Motivo de Rechazo:</strong> {loteSeleccionado.motivo_rechazo}</p>
            </div>
          )}

          {loteSeleccionado.estado === 'anunciado' && (
            <button onClick={cancelarLote} style={{...styles.cancelBtn, opacity: isOnline ? 1 : 0.5}} disabled={!isOnline}>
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
                  <p style={{ margin: 0, fontWeight: 'bold', textTransform: 'capitalize' }}>{ev.estado_nuevo.replace('_', ' ')}</p>
                  <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>{formatearFecha(ev.fecha || ev.created)}</p>
                  {ev.detalle && <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#ef4444' }}>{ev.detalle}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- PANTALLA PRINCIPAL (CON PESTAÑAS) ---
  return (
    <div style={styles.container}>
      {!isOnline && <div style={styles.offlineBanner}>⚠️ Modo Offline: Los datos mostrados pueden estar desactualizados.</div>}
      
      <div style={styles.header}>
        <h2>Hola, {productor.nombre}</h2>
        <button onClick={handleLogout} style={styles.logoutBtn}>Salir</button>
      </div>

      <div style={styles.tabs}>
        <button onClick={() => setTabActual('anunciar')} style={{...styles.tab, borderBottom: tabActual === 'anunciar' ? '3px solid #166534' : '3px solid transparent'}}>Anunciar</button>
        <button onClick={() => { setTabActual('lista'); cargarLotes(); }} style={{...styles.tab, borderBottom: tabActual === 'lista' ? '3px solid #166534' : '3px solid transparent'}}>Lotes</button>
        <button onClick={() => { setTabActual('cuenta'); cargarLotes(); cargarPagos(); }} style={{...styles.tab, borderBottom: tabActual === 'cuenta' ? '3px solid #166534' : '3px solid transparent'}}>Cuenta</button>
        <button onClick={() => setTabActual('precios')} style={{...styles.tab, borderBottom: tabActual === 'precios' ? '3px solid #166534' : '3px solid transparent'}}>Precios</button>
      </div>

      {/* VISTA: ANUNCIAR */}
      {tabActual === 'anunciar' && (
        <div style={styles.card}>
          <h3>Anunciar nueva entrega</h3>
          <form onSubmit={handleAnunciar} style={styles.form}>
            <label style={styles.label}>Producto:</label>
            <select value={formData.producto} onChange={(e) => setFormData({...formData, producto: e.target.value})} style={styles.input} required disabled={!isOnline}>
              {productos.map(p => <option key={p.id} value={p.id}>{p.nombre} (${p.precio_kilo}/kg)</option>)}
            </select>

            <label style={styles.label}>Cantidad estimada (kg):</label>
            <input type="number" min="0.1" step="any" value={formData.cantidad_estimada} onChange={(e) => setFormData({...formData, cantidad_estimada: e.target.value})} style={styles.input} placeholder="Ej: 50" required disabled={!isOnline} />

            <label style={styles.label}>Fecha prevista:</label>
            <input type="date" min={new Date().toISOString().split('T')[0]} value={formData.fecha_prevista} onChange={(e) => setFormData({...formData, fecha_prevista: e.target.value})} style={styles.input} required disabled={!isOnline} />

            <label style={styles.label}>Fotos (máx 3):</label>
            <input type="file" multiple accept="image/*" onChange={(e) => setFotos(Array.from(e.target.files).slice(0, 3))} style={styles.fileInput} disabled={!isOnline} />

            <button type="submit" disabled={enviando || !isOnline} style={{...styles.button, opacity: isOnline ? 1 : 0.5}}>
              {enviando ? 'Enviando...' : (isOnline ? 'Registrar Anuncio' : 'Requiere conexión')}
            </button>
          </form>

          {mensajeAnuncio.texto && (
            <div style={{...styles.mensaje, backgroundColor: mensajeAnuncio.tipo === 'exito' ? '#dcfce7' : '#fee2e2', color: mensajeAnuncio.tipo === 'exito' ? '#166534' : '#991b1b'}}>
              <p>{mensajeAnuncio.texto}</p>
              {mensajeAnuncio.codigo && <p><strong>Código:</strong> {mensajeAnuncio.codigo}</p>}
            </div>
          )}
        </div>
      )}

      {/* VISTA: MIS LOTES */}
      {tabActual === 'lista' && (
        <div>
          <div style={styles.filtros}>
            {['todos', 'anunciado', 'recibido', 'en_control', 'aceptado', 'rechazado', 'cancelado'].map(est => (
              <button key={est} onClick={() => setFiltroEstado(est)} style={{...styles.filtroBtn, backgroundColor: filtroEstado === est ? '#166534' : '#e2e8f0', color: filtroEstado === est ? 'white' : '#333'}}>
                {est.replace('_', ' ')}
              </button>
            ))}
          </div>

          {lotes.filter(l => filtroEstado === 'todos' || l.estado === filtroEstado).map(lote => (
            <div key={lote.id} style={styles.loteCard} onClick={() => verDetalle(lote)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h4 style={{ margin: 0 }}>{lote.codigo}</h4>
                <span style={{...styles.badge, backgroundColor: getColorEstado(lote.estado)}}>{lote.estado.replace('_', ' ')}</span>
              </div>
              <p style={{ margin: '5px 0', fontSize: '14px', color: '#555' }}>
                {lote.expand?.producto?.nombre || 'Producto'} - {lote.cantidad_estimada} kg (est.)
              </p>
            </div>
          ))}

          {lotes.filter(l => filtroEstado === 'todos' || l.estado === filtroEstado).length === 0 && (
            <p style={{ textAlign: 'center', color: '#666' }}>No hay lotes en este estado.</p>
          )}
        </div>
      )}

      {/* VISTA: MI CUENTA */}
      {tabActual === 'cuenta' && (
        <div>
          <div style={styles.cuentaCard}>
            <h3 style={{ margin: '0 0 15px 0', textAlign: 'center', color: '#166534' }}>Resumen Financiero</h3>
            <div style={styles.filaCuenta}><span>Total Acreditado:</span><strong style={{ color: '#10b981' }}>${totalAcreditado.toFixed(2)}</strong></div>
            <div style={styles.filaCuenta}><span>Total Pagado:</span><strong style={{ color: '#3b82f6' }}>- ${totalPagado.toFixed(2)}</strong></div>
            <hr style={styles.divider} />
            <div style={{...styles.filaCuenta, fontSize: '18px' }}>
              <span>Saldo Pendiente:</span>
              <strong style={{ color: saldoPendiente > 0 ? '#ef4444' : '#10b981' }}>${saldoPendiente.toFixed(2)}</strong>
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
      )}

      {/* VISTA: PRECIOS Y CALIDADES */}
      {tabActual === 'precios' && (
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
      )}
    </div>
  );
}

// --- ESTILOS ---
const styles = {
  center: { display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' },
  container: { padding: '20px', fontFamily: 'system-ui, sans-serif', maxWidth: '400px', margin: '0 auto', backgroundColor: '#fff' },
  title: { textAlign: 'center', color: '#166534', marginBottom: '5px' },
  subtitle: { textAlign: 'center', color: '#666', marginBottom: '30px' },
  form: { display: 'flex', flexDirection: 'column', gap: '10px' },
  label: { fontSize: '14px', fontWeight: 'bold', color: '#333', marginTop: '5px' },
  input: { padding: '10px', fontSize: '16px', border: '1px solid #ccc', borderRadius: '8px' },
  fileInput: { padding: '10px', border: '1px dashed #ccc', borderRadius: '8px' },
  button: { marginTop: '15px', padding: '12px', backgroundColor: '#166534', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #ddd', paddingBottom: '10px', marginBottom: '15px' },
  logoutBtn: { padding: '8px 12px', backgroundColor: '#ef4444', color: 'white', border: 'none', borderRadius: '5px' },
  card: { backgroundColor: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' },
  mensaje: { marginTop: '20px', padding: '15px', borderRadius: '8px', textAlign: 'center' },
  tabs: { display: 'flex', marginBottom: '20px', borderBottom: '1px solid #ddd' },
  tab: { flex: 1, padding: '10px 5px', background: 'none', border: 'none', fontSize: '14px', fontWeight: 'bold', color: '#333', cursor: 'pointer' },
  filtros: { display: 'flex', overflowX: 'auto', gap: '8px', paddingBottom: '10px', marginBottom: '10px' },
  filtroBtn: { padding: '6px 12px', borderRadius: '20px', border: 'none', fontSize: '12px', whiteSpace: 'nowrap', textTransform: 'capitalize' },
  loteCard: { border: '1px solid #e2e8f0', borderRadius: '10px', padding: '15px', marginBottom: '10px', cursor: 'pointer', backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' },
  badge: { color: 'white', padding: '4px 8px', borderRadius: '12px', fontSize: '12px', textTransform: 'uppercase', fontWeight: 'bold' },
  backBtn: { background: 'none', border: 'none', fontSize: '16px', color: '#166534', cursor: 'pointer', padding: 0 },
  divider: { border: 'none', borderTop: '1px solid #e2e8f0', margin: '15px 0' },
  acceptedBox: { backgroundColor: '#dcfce7', padding: '10px', borderRadius: '8px', marginTop: '10px' },
  rejectedBox: { backgroundColor: '#fee2e2', padding: '10px', borderRadius: '8px', marginTop: '10px', color: '#991b1b' },
  cancelBtn: { marginTop: '20px', width: '100%', padding: '12px', backgroundColor: '#ef4444', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: 'bold' },
  timeline: { display: 'flex', flexDirection: 'column', gap: '15px', marginTop: '10px' },
  timelineItem: { display: 'flex', gap: '15px', position: 'relative' },
  timelineDot: { width: '12px', height: '12px', borderRadius: '50%', backgroundColor: '#166534', marginTop: '5px', flexShrink: 0 },
  timelineContent: { backgroundColor: '#fff', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0', flex: 1 },
  cuentaCard: { backgroundColor: '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '20px' },
  filaCuenta: { display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '16px' },
  pagoCard: { backgroundColor: '#fff', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '10px', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },
  productoCard: { backgroundColor: '#fff', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '10px', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' },
  factorCard: { display: 'flex', justifyContent: 'space-between', backgroundColor: '#fff', padding: '15px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '10px' },
  offlineBanner: { backgroundColor: '#fef08a', color: '#854d0e', padding: '10px', textAlign: 'center', fontSize: '14px', fontWeight: 'bold', borderRadius: '8px', marginBottom: '15px' }
};

export default App;