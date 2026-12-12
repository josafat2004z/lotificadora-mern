import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// `accion` (opcional): si el rol del usuario no la tiene, se le muestra "sin permiso" en vez de la pantalla.
export default function RutaProtegida({ children, accion }) {
  const { usuario, puede } = useAuth();
  if (!usuario) return <Navigate to="/login" replace />;
  if (accion && !puede(accion)) {
    return (
      <div className="p-6">
        <div className="tarjeta max-w-xl" role="alert">
          <div className="text-xl font-semibold text-marca-oscuro">🔒 Sin permiso</div>
          <p className="mt-2 text-suave">Tu rol ({usuario.rol}) no tiene acceso a esta sección. Si crees que es un error, habla con un Agente.</p>
        </div>
      </div>
    );
  }
  return children;
}
