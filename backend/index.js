import express from 'express';
import cors from 'cors';
import { apiReference } from '@scalar/express-api-reference';

import productoRutas from './rutas/productoRutas.js';
import authRutas from './rutas/authRutas.js';
import categoriaRutas from './rutas/categoriaRutas.js';
import pedidoRutas from './rutas/pedidoRutas.js';
import usuarioRutas from './rutas/usuarioRutas.js';
import detallePedidoRutas from './rutas/detallePedidoRutas.js';
import { obtenerLogs } from './controladores/authControlador.js';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Rutas de la API
app.use('/api/tortas', productoRutas);
app.use('/api/productos', productoRutas);
app.use('/api/auth', authRutas);
app.get('/api/logs', obtenerLogs);
app.use('/api/categorias', categoriaRutas);
app.use('/api/pedidos', pedidoRutas);
app.use('/api/usuarios', usuarioRutas);
app.use('/api/detalle-pedidos', detallePedidoRutas);

// Documentación de la API con Scalar (Punto 15)
app.get('/openapi.json', (req, res) => {
    res.json({
        openapi: '3.0.0',
        info: {
            title: 'API Pastelería Boom Rich',
            version: '1.0.0',
            description: 'Documentación de endpoints MVC con Node.js y MySQL2'
        },
        paths: {
            '/api/tortas': {
                get: { summary: 'Listar tortas activas' },
                post: { summary: 'Registrar nueva torta' }
            },
            '/api/tortas/{id}': {
                get: { summary: 'Obtener torta por ID' },
                put: { summary: 'Actualizar torta' },
                delete: { summary: 'Eliminar torta físicamente' }
            },
            '/api/tortas/{id}/estado': {
                patch: { summary: 'Eliminación lógica (activar/desactivar torta)' }
            },
            '/api/auth/registro': {
                post: { summary: 'Registrar usuario con contraseña encriptada' }
            },
            '/api/auth/login': {
                post: { summary: 'Iniciar sesión y registrar log de ingreso' }
            },
            '/api/auth/logout': {
                post: { summary: 'Cerrar sesión y registrar log de salida' }
            },
            '/api/auth/recuperar': {
                post: { summary: 'Recuperar y actualizar contraseña' }
            },
            '/api/logs': {
                get: { summary: 'Consultar historial de ingresos y salidas' }
            },
            '/api/pedidos': {
                get: { summary: 'Listar todos los pedidos' },
                post: { summary: 'Crear un nuevo pedido desde el carrito' }
            }
        }
    });
});

app.use('/docs', apiReference({
    spec: { url: '/openapi.json' }
}));

// Iniciar servidor
const PUERTO = 3001;
app.listen(PUERTO, () => {
    console.log(`Servidor en http://localhost:${PUERTO}`);
    console.log(`Documentación Scalar en http://localhost:${PUERTO}/docs`);
});
