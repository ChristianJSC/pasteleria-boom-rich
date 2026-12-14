import { obtTodo, obtUsuario, actualiza, elimina } from '../modelos/usuarioModelo.js';
import { check, validationResult } from 'express-validator';

export const obtUsuarios = async (req, res) => {
    try {
        const usuarios = await obtTodo();
        res.status(200).json(usuarios);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const obtUsuarioPorID = async (req, res) => {
    try {
        const usuario = await obtUsuario(req.params.id);
        if (!usuario)
            return res.status(404).json({ error: 'Usuario no encontrado' });
        res.status(200).json(usuario);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const actualizaUsuario = async (req, res) => {
    try {
        const usuario = await obtUsuario(req.params.id);
        if (!usuario)
            return res.status(404).json({ error: 'Usuario no encontrado' });

        await check('nombre')
            .notEmpty().withMessage('El nombre no puede ir vacío')
            .run(req);
        await check('correo')
            .isEmail().withMessage('Correo no válido')
            .run(req);

        const errores = validationResult(req);
        if (!errores.isEmpty())
            return res.status(400).send({ mensaje: errores.array() });

        const usuarioAct = await actualiza(req.params.id, req.body);
        res.status(200).json(usuarioAct);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const eliminaUsuario = async (req, res) => {
    try {
        const usuario = await obtUsuario(req.params.id);
        if (!usuario)
            return res.status(404).json({ error: 'Usuario no encontrado' });

        await elimina(req.params.id);
        res.status(200).json({ mensaje: 'Usuario eliminado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
