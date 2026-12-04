// Limitador de intentos muy simple, en memoria (sin dependencias extra).
// Como la búsqueda por número de lote es pública y los números son fáciles de
// adivinar, esto frena que alguien recorra lote por lote de forma automática.
//
// Con { soloFallos: true } (usado en el login) solo cuentan las respuestas 401:
// quien escribe bien su clave nunca queda bloqueado, y un acierto reinicia el contador.
function limitarIntentos({ ventanaMs = 15 * 60 * 1000, maximo = 30, soloFallos = false } = {}) {
  const intentos = new Map(); // ip -> { cuenta, expira }

  return (req, res, next) => {
    const ahora = Date.now();
    const ip = req.ip;
    const registro = intentos.get(ip);

    if (soloFallos) {
      if (registro && registro.expira >= ahora && registro.cuenta >= maximo) {
        return res.status(429).json({ mensaje: 'Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.' });
      }
      res.on('finish', () => {
        if (res.statusCode === 401) {
          const r = intentos.get(ip);
          if (!r || r.expira < Date.now()) intentos.set(ip, { cuenta: 1, expira: Date.now() + ventanaMs });
          else r.cuenta += 1;
        } else if (res.statusCode === 200) {
          intentos.delete(ip);
        }
      });
      return next();
    }

    if (!registro || registro.expira < ahora) {
      intentos.set(ip, { cuenta: 1, expira: ahora + ventanaMs });
      return next();
    }

    registro.cuenta += 1;
    if (registro.cuenta > maximo) {
      return res.status(429).json({ mensaje: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' });
    }
    next();
  };
}

module.exports = limitarIntentos;
