import bcrypt from 'bcrypt';
import { check, validationResult } from 'express-validator';
import {
    obtUsuarioPorCorreo,
    insertaUsuario,
    actualizaPassword,
    insertaLog,
    obtLogs
} from '../modelos/authModelo.js';

export const registrarUsuario = async (req, res) => {
    try {
        await check('nombre').notEmpty().withMessage('El nombre no puede ir vacío').run(req);
        await check('correo').isEmail().withMessage('Correo no válido').run(req);
        await check('password').isLength({ min: 8 }).withMessage('Mínimo 8 caracteres').run(req);

        const errores = validationResult(req);
        if (!errores.isEmpty())
            return res.status(400).json({ error: errores.array()[0].msg });

        const existe = await obtUsuarioPorCorreo(req.body.correo);
        if (existe)
            return res.status(400).json({ error: 'El correo ya está registrado' });

        const passwordEncriptada = await bcrypt.hash(req.body.password, 10);

        const nuevoUsuario = await insertaUsuario({
            ...req.body,
            password: passwordEncriptada
        });

        res.status(201).json({ mensaje: '¡Cuenta creada con éxito!', usuario: nuevoUsuario });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const iniciarSesion = async (req, res) => {
    try {
        const { correo, password } = req.body;
        const ip = req.ip || '127.0.0.1';
        const browser = req.headers['user-agent'] || 'Desconocido';

        const usuario = await obtUsuarioPorCorreo(correo);

        if (!usuario || !(await bcrypt.compare(password, usuario.password_hash))) {
            await insertaLog(usuario?.id, correo || 'desconocido', 'intento_fallido', ip, browser);
            return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
        }

        await insertaLog(usuario.id, usuario.correo, 'ingreso', ip, browser);

        res.status(200).json({
            mensaje: 'Inicio de sesión exitoso',
            usuario: {
                id: usuario.id,
                nombre: usuario.nombre,
                correo: usuario.correo,
                rol: usuario.rol
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const cerrarSesion = async (req, res) => {
    try {
        const { correo, usuarioId } = req.body;
        const ip = req.ip || '127.0.0.1';
        const browser = req.headers['user-agent'] || 'Desconocido';

        await insertaLog(usuarioId, correo || 'desconocido', 'salida', ip, browser);
        res.status(200).json({ mensaje: 'Salida registrada correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const recuperarPassword = async (req, res) => {
    try {
        const { correo, nuevaPassword } = req.body;
        const usuario = await obtUsuarioPorCorreo(correo);

        if (!usuario)
            return res.status(404).json({ error: 'No existe una cuenta con ese correo' });

        if (!nuevaPassword || nuevaPassword.length < 8)
            return res.status(400).json({ error: 'Escribe una nueva contraseña de al menos 8 caracteres' });

        const hashNuevo = await bcrypt.hash(nuevaPassword, 10);
        await actualizaPassword(correo, hashNuevo);

        res.status(200).json({ mensaje: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const obtenerLogs = async (req, res) => {
    try {
        const logs = await obtLogs(req.query.evento);
        res.status(200).json(logs);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
