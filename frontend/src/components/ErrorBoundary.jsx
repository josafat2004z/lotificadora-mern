import { Component } from 'react';

// Si una pantalla falla al dibujarse, muestra un mensaje amable en vez de dejar la página en blanco.
export default class ErrorBoundary extends Component {
  state = { fallo: false };
  static getDerivedStateFromError() { return { fallo: true }; }
  componentDidCatch(error) { console.error('Error de pantalla:', error); }
  render() {
    if (!this.state.fallo) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-fondo p-6 text-center" role="alert">
        <div className="tarjeta w-full max-w-md">
          <div className="text-xl font-semibold text-marca-oscuro">Algo salió mal</div>
          <p className="my-4 text-suave">Ocurrió un problema al mostrar esta pantalla. Tus datos están a salvo.</p>
          <button className="boton boton-primario" onClick={() => { window.location.href = '/'; }}>Volver al inicio</button>
        </div>
      </div>
    );
  }
}
