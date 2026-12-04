import { useState } from 'react';
import Modal from './Modal';
import { aInputFecha, archivoABase64, formatoLempiras } from '../utils/formato';

const METODOS = ['Transferencia', 'Deposito', 'Efectivo', 'Cheque', 'Otro'];
const MAX_BYTES = 3 * 1024 * 1024;

// Formulario para que el cliente avise de un pago y adjunte su comprobante.
// `enviar(payload)` lo provee la página (cada forma de entrar al portal usa su propio endpoint).
export default function ReportarPago({ datos, enviar, onCerrar, onListo }) {
  const sugerido = datos.proximaCuota ? Math.min(datos.proximaCuota.saldo, datos.saldo) : datos.saldo;
  const [form, setForm] = useState({
    monto: String(sugerido || ''), fecha: aInputFecha(), metodo: 'Transferencia', referencia: '', observacion: '',
  });
  const [archivo, setArchivo] = useState(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  function elegirArchivo(e) {
    const f = e.target.files?.[0];
    setError('');
    if (!f) return setArchivo(null);
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(f.type)) {
      e.target.value = '';
      return setError('El comprobante debe ser una imagen JPG/PNG o un PDF.');
    }
    if (f.size > MAX_BYTES) {
      e.target.value = '';
      return setError('El comprobante pesa más de 3 MB. Toma una foto más liviana.');
    }
    setArchivo(f);
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!archivo) return setError('Adjunta el comprobante de pago.');
    setEnviando(true);
    try {
      const comprobante = await archivoABase64(archivo);
      const mensaje = await enviar({
        monto: Number(form.monto),
        fecha: form.fecha,
        metodo: form.metodo,
        referencia: form.referencia,
        observacion: form.observacion,
        comprobante,
      });
      onListo(mensaje);
    } catch (err) {
      setError(err.response?.data?.mensaje || err.message || 'No se pudo enviar el pago. Inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Realizar pago" onCerrar={onCerrar} ancho={460}>
      <p style={{ marginTop: 0, fontSize: 13, color: '#66736C' }}>
        Sube tu comprobante. El pago aparecerá como <b>Pendiente</b> hasta que un agente lo revise y lo confirme.
        Saldo actual: {formatoLempiras(datos.saldo)}.
      </p>
      {error && <div className="mensaje-error" role="alert">{error}</div>}
      <form onSubmit={submit}>
        <div className="grid-2" style={{ gap: 12 }}>
          <div className="campo">
            <label htmlFor="rp-monto">Monto pagado (L.)</label>
            <input id="rp-monto" type="number" step="0.01" min="0.01" max={datos.saldo} value={form.monto}
              onChange={(e) => setForm({ ...form, monto: e.target.value })} required autoFocus />
          </div>
          <div className="campo">
            <label htmlFor="rp-fecha">Fecha del pago</label>
            <input id="rp-fecha" type="date" max={aInputFecha()} value={form.fecha}
              onChange={(e) => setForm({ ...form, fecha: e.target.value })} required />
          </div>
        </div>
        <div className="grid-2" style={{ gap: 12 }}>
          <div className="campo">
            <label htmlFor="rp-metodo">Método</label>
            <select id="rp-metodo" value={form.metodo} onChange={(e) => setForm({ ...form, metodo: e.target.value })}>
              {METODOS.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="rp-ref">N° de referencia</label>
            <input id="rp-ref" value={form.referencia} maxLength={60} placeholder="Opcional"
              onChange={(e) => setForm({ ...form, referencia: e.target.value })} />
          </div>
        </div>
        <div className="campo">
          <label htmlFor="rp-archivo">Comprobante (foto o PDF, máx. 3 MB)</label>
          <input id="rp-archivo" type="file" accept="image/jpeg,image/png,application/pdf" onChange={elegirArchivo} required />
        </div>
        <div className="campo">
          <label htmlFor="rp-obs">Comentario</label>
          <textarea id="rp-obs" rows={2} maxLength={300} value={form.observacion}
            onChange={(e) => setForm({ ...form, observacion: e.target.value })} />
        </div>
        <button className="boton boton-primario" style={{ width: '100%', justifyContent: 'center' }} disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar pago'}
        </button>
      </form>
    </Modal>
  );
}
