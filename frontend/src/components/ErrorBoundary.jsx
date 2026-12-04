import { Component } from 'react';

// Si una pantalla falla al dibujarse, muestra un mensaje amable en vez de dejar la página en blanco.
export default class ErrorBoundary extends Component {
  state = { fallo: false };
  static getDerivedStateFromError() { return { fallo: true }; }
  componentDidCatch(error) { console.error('Error de pantalla:', error); }
  render() {
    if (!this.state.fallo) return this.props.children;
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }} role="alert">
        <div className="tarjeta" style={{ maxWidth: 420 }}>
          <h2 style={{ marginTop: 0 }}>Algo salió mal</h2>
          <p>Ocurrió un problema al mostrar esta pantalla. Tus datos están a salvo.</p>
          <button className="boton boton-primario" onClick={() => { window.location.href = '/'; }}>Volver al inicio</button>
        </div>
      </div>
    );
  }
}
