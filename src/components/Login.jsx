// src/components/Login.jsx
import { useState } from 'react';
import { styles } from '../styles/globalStyles';

export default function Login({ onLogin, isOnline, error }) {
  const [codigoInput, setCodigoInput] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onLogin(codigoInput);
  };

  return (
    <div style={styles.container}>
      {!isOnline && (
        <div style={styles.offlineBanner}>
          Estás sin conexión. Conéctate para iniciar sesión.
        </div>
      )}
      <h1 style={styles.title}>AgroAcopio</h1>
      <p style={styles.subtitle}>Ingresa tu código de productor</p>
      <form onSubmit={handleSubmit} style={styles.form}>
        <input 
          type="text" 
          value={codigoInput} 
          onChange={(e) => setCodigoInput(e.target.value)} 
          placeholder="Ej: PROD-001" 
          style={styles.input} 
          disabled={!isOnline} 
        />
        {error && <p style={styles.error}>{error}</p>}
        <button type="submit" style={styles.button} disabled={!isOnline}>
          Entrar
        </button>
      </form>
    </div>
  );
}