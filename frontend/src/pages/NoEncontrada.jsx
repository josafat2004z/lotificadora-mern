import { Link } from 'react-router-dom';

export default function NoEncontrada() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
      <div className="tarjeta" style={{ maxWidth: 420 }}>
        <div style={{ fontSize: 48, fontWeight: 700 }}>404</div>
        <h2 style={{ marginTop: 0 }}>Página no encontrada</h2>
        <p>La dirección que abriste no existe o fue movida.</p>
        <Link to="/" className="boton boton-primario">Ir al inicio</Link>
      </div>
    </div>
  );
}
