import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import api from '../api/cliente';
import { useAuth } from '../context/AuthContext';
import '../styles/layout.css';

const ENLACES = [
  { ruta: '/panel', etiqueta: '📊 Dashboard' },
  { ruta: '/proyectos', etiqueta: '🏘️ Proyectos' },
  { ruta: '/lotes', etiqueta: '📐 Lotes' },
  { ruta: '/clientes', etiqueta: '👤 Clientes' },
  { ruta: '/contratos', etiqueta: '📄 Contratos' },
  { ruta: '/pagos', etiqueta: '💳 Pagos' },
  { ruta: '/usuarios', etiqueta: '🔑 Usuarios', accion: 'usuarios' },
];

export default function Layout() {
  const { usuario, cerrarSesion, puede } = useAuth();
  const navigate = useNavigate();
  const [menuAbierto, setMenuAbierto] = useState(false);

  // Aviso de pagos reportados por clientes que esperan validación
  const [pendientes, setPendientes] = useState({ cantidad: 0, monto: 0 });
  useEffect(() => {
    let vivo = true;
    const cargar = () =>
      api.get('/pagos/pendientes/resumen').then((r) => vivo && setPendientes(r.data)).catch(() => {});
    cargar();
    const timer = setInterval(cargar, 30000);
    window.addEventListener('pagos-actualizados', cargar);
    return () => { vivo = false; clearInterval(timer); window.removeEventListener('pagos-actualizados', cargar); };
  }, []);

  function salir() {
    cerrarSesion();
    navigate('/login');
  }

  return (
    <div className="app">
      {/* Barra superior: solo se ve en celular */}
      <header className="app-barra">
        <button className="app-menu-boton" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú" aria-expanded={menuAbierto}>☰</button>
        Lotificadora
      </header>

      <div className={`app-velo ${menuAbierto ? 'abierto' : ''}`} onClick={() => setMenuAbierto(false)} />

      <aside className={`app-lateral ${menuAbierto ? 'abierto' : ''}`}>
        <div className="app-marca">
          <span className="sello">L</span>
          <div>
            <b>Lotificadora</b>
            <small>Sistema de Gestión</small>
          </div>
        </div>

        <Link
          to="/pagos?estado=Pendiente"
          className={`app-campana ${pendientes.cantidad ? 'activa' : ''}`}
          onClick={() => setMenuAbierto(false)}
          title="Pagos reportados por clientes por validar"
        >
          🔔 {pendientes.cantidad
            ? <span><b>{pendientes.cantidad}</b> pago(s) por validar</span>
            : <span>Sin pagos por validar</span>}
        </Link>

        <nav className="app-nav">
          {ENLACES.filter((e) => !e.accion || puede(e.accion)).map((e) => (
            <NavLink
              key={e.ruta}
              to={e.ruta}
              end={e.ruta === '/panel'}
              className="app-enlace"
              onClick={() => setMenuAbierto(false)}
            >
              {e.etiqueta}
              {e.ruta === '/pagos' && pendientes.cantidad > 0 && <span className="app-contador">{pendientes.cantidad}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="app-usuario">
          <div className="nombre">
            {usuario?.nombreCompleto}
            <div className="rol">{usuario?.rol}</div>
          </div>
          <button onClick={salir} className="boton boton-secundario" style={{ width: '100%', justifyContent: 'center' }}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="app-principal">
        <div className="contenedor">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
