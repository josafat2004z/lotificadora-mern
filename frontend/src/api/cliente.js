import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  timeout: 30000, // 30 s: evita pantallas "cargando" infinitas
});

// Adjunta el token guardado a cada petición (si existe)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lotificadora_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Si el token expiró o es inválido, manda de vuelta al login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    // Sin respuesta del servidor (sin internet, servidor dormido o caído): mensaje claro para el usuario.
    // Las pantallas muestran error.response.data.mensaje, así que se lo damos aquí.
    if (!error.response) {
      error.response = {
        status: 0,
        data: { mensaje: 'No se pudo conectar con el servidor. Revisa tu internet e inténtalo de nuevo (si el servicio estaba inactivo, puede tardar hasta un minuto en despertar).' },
      };
    } else if (error.response.status === 429 && !error.response.data?.mensaje) {
      error.response.data = { mensaje: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.' };
    } else if (error.response.status === 403 && !error.response.data?.mensaje) {
      error.response.data = { mensaje: 'No tienes permiso para realizar esta acción.' };
    }
    if (error.response?.status === 401 && localStorage.getItem('lotificadora_token')) {
      localStorage.removeItem('lotificadora_token');
      localStorage.removeItem('lotificadora_usuario');
      if (!window.location.pathname.startsWith('/portal')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
