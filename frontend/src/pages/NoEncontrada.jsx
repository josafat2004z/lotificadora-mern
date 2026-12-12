import { Link } from 'react-router-dom';

export default function NoEncontrada() {
  return (
    <div className="grid min-h-screen place-items-center bg-fondo p-6 text-center">
      <div className="tarjeta w-full max-w-md">
        <div className="text-6xl font-bold text-marca">404</div>
        <div className="mt-2 text-xl font-semibold text-marca-oscuro">Página no encontrada</div>
        <p className="my-4 text-suave">La dirección que abriste no existe o fue movida.</p>
        <Link to="/" className="boton boton-primario">Ir al inicio</Link>
      </div>
    </div>
  );
}
