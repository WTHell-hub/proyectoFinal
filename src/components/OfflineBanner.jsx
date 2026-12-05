// src/components/OfflineBanner.jsx
import { styles } from '../styles/globalStyles';

export default function OfflineBanner() {
  return (
    <div style={styles.offlineBanner}>
      ⚠️ Modo Offline: Los datos mostrados pueden estar desactualizados.
    </div>
  );
}