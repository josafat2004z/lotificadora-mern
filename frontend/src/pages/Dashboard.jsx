import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/cliente';
import { formatoLempiras, formatoFecha } from '../utils/formato';

function Tarjeta({ titulo, valor, color }) {
  return (
    <div className="tarjeta transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="mb-1.5 text-sm text-suave">{titulo}</div>
      <div className={`whitespace-nowrap text-2xl font-bold ${color || 'text-gray-900'}`}>{valor}</div>
    </div>
  );
}

export default function Dashboard() {
  const [resumen, setResumen] = useState(null);
  const [notificaciones, setNotificaciones] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/dashboard/resumen'), api.get('/dashboard/notificaciones')])
      .then(([r1, r2]) => {
        setResumen(r1.data);
        setNotificaciones(r2.data);
      })
      .finally(() => setCargando(false));
  }, []);

  if (cargando) return <p>Cargando…</p>;

  return (
    <div>
      <h1>Dashboard</h1>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Tarjeta titulo="Lotes totales" valor={resumen.totalLotes} />
        <Tarjeta titulo="Disponibles" valor={resumen.lotesDisponibles} color="text-exito" />
        <Tarjeta titulo="Vendidos" valor={resumen.lotesVendidos} color="text-marca" />
        <Tarjeta titulo="En mora" valor={resumen.lotesEnMora} color="text-peligro" />
        <Tarjeta titulo="Contratos activos" valor={resumen.contratosActivos} />
        <Tarjeta titulo="Total recaudado" valor={formatoLempiras(resumen.totalRecaudado)} color="text-exito" />
      </div>

      {notificaciones.pagosPorValidar?.length > 0 && (
        <div className="tarjeta" style={{ marginBottom: 16, borderLeft: '4px solid #B7791F' }}>
          <h3 style={{ marginTop: 0 }}>💳 Pagos por validar ({notificaciones.pagosPorValidar.length})</h3>
          {notificaciones.pagosPorValidar.slice(0, 6).map((p) => (
            <div key={p._id} className="border-b border-borde py-2 text-[13px]">
              <strong>{p.contrato?.cliente?.nombreCompleto}</strong> reportó {formatoLempiras(p.monto)} ({p.metodo}) el {formatoFecha(p.fecha)}
            </div>
          ))}
          <Link to="/pagos?estado=Pendiente" className="boton boton-primario" style={{ marginTop: 10, display: 'inline-flex' }}>Revisar comprobantes</Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="tarjeta">
          <h3 style={{ marginTop: 0 }}>⚠️ Cuotas vencidas ({notificaciones.vencidas.length})</h3>
          {notificaciones.vencidas.length === 0 && <p className="text-suave">No hay cuotas vencidas.</p>}
          {notificaciones.vencidas.slice(0, 8).map((c) => (
            <div key={c._id} className="border-b border-borde py-2 text-[13px]">
              <strong>{c.contrato?.cliente?.nombreCompleto}</strong> — cuota #{c.numeroCuota} venció el {formatoFecha(c.fechaVencimiento)}
            </div>
          ))}
        </div>

        <div className="tarjeta">
          <h3 style={{ marginTop: 0 }}>🔔 Próximas a vencer ({notificaciones.proximasAVencer.length})</h3>
          {notificaciones.proximasAVencer.length === 0 && <p className="text-suave">Nada en los próximos 7 días.</p>}
          {notificaciones.proximasAVencer.slice(0, 8).map((c) => (
            <div key={c._id} className="border-b border-borde py-2 text-[13px]">
              <strong>{c.contrato?.cliente?.nombreCompleto}</strong> — cuota #{c.numeroCuota} vence el {formatoFecha(c.fechaVencimiento)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
