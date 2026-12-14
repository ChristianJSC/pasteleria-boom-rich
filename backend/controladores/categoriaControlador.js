import { obtTodo, obtCategoria, inserta, actualiza, elimina } from '../modelos/categoriaModelo.js';
import { check, validationResult } from 'express-validator';

export const obtCategorias = async (req, res) => {
    try {
        const categorias = await obtTodo();
        res.status(200).json(categorias);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const obtCategoriaPorID = async (req, res) => {
    try {
        const categoria = await obtCategoria(req.params.id);
        if (!categoria)
            return res.status(404).json({ error: 'Categoría no encontrada' });
        res.status(200).json(categoria);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const insertaCategoria = async (req, res) => {
    try {
        await check('nombre')
            .notEmpty().withMessage('El nombre no puede ir vacío')
            .run(req);

        const errores = validationResult(req);
        if (!errores.isEmpty())
            return res.status(400).send({ mensaje: errores.array() });

        const categoriaNueva = await inserta(req.body);
        res.status(201).json(categoriaNueva);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const actualizaCategoria = async (req, res) => {
    try {
        const categoria = await obtCategoria(req.params.id);
        if (!categoria)
            return res.status(404).json({ error: 'Categoría no encontrada' });

        await check('nombre')
            .notEmpty().withMessage('El nombre no puede ir vacío')
            .run(req);

        const errores = validationResult(req);
        if (!errores.isEmpty())
            return res.status(400).send({ mensaje: errores.array() });

        const categoriaAct = await actualiza(req.params.id, req.body);
        res.status(200).json(categoriaAct);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const eliminaCategoria = async (req, res) => {
    try {
        const categoria = await obtCategoria(req.params.id);
        if (!categoria)
            return res.status(404).json({ error: 'Categoría no encontrada' });

        await elimina(req.params.id);
        res.status(200).json({ mensaje: 'Categoría eliminada correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
