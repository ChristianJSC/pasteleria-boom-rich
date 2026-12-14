import express from 'express';
import {
    registrarUsuario,
    iniciarSesion,
    cerrarSesion,
    recuperarPassword,
    obtenerLogs
} from '../controladores/authControlador.js';

const rutas = express.Router();

rutas.post('/registro', registrarUsuario);
rutas.post('/login', iniciarSesion);
rutas.post('/logout', cerrarSesion);
rutas.post('/recuperar', recuperarPassword);
rutas.get('/logs', obtenerLogs);

export default rutas;
