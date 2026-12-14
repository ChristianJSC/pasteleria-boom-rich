import { obtTodo, obtProducto, inserta, actualiza, actualizaEstado, elimina } from '../modelos/productoModelo.js';
import { check, validationResult } from 'express-validator';



export const obtProductos = async (req, res) => {
    try {
        const incluirInactivos =
            req.query.incluirInactivos === 'true' ||
            req.query.todos === 'true' ||
            req.query.estado === 'todos';

        const productos = await obtTodo(incluirInactivos);
        res.status(200).json(productos);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


export const obtProductoPorID = async (req, res) => {
    try {
        const producto = await obtProducto(req.params.id);
        if (!producto)
            return res.status(404).json({ error: 'Producto no encontrado' });
        res.status(200).json(producto);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const insertaProducto = async (req, res) => {
    try {
        // Manejar errores
        await check('nombre')
            .notEmpty().withMessage('El nombre no puede ir vacío')
            .run(req);
        await check('precio')
            .isNumeric().withMessage('Valor no válido')
            .custom(resultado => resultado > 0).withMessage('Precio no válido')
            .run(req);

        const errores = validationResult(req);
        if (!errores.isEmpty())
            return res.status(400).send({ mensaje: errores.array() });

        const productoNuevo = await inserta(req.body);
        res.status(201).json(productoNuevo);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const actualizaProducto = async (req, res) => {
    try {
        const producto = await obtProducto(req.params.id);
        if (!producto)
            return res.status(404).json({ error: 'Producto no encontrado' });

        // Manejar errores
        await check('nombre')
            .notEmpty().withMessage('El nombre no puede ir vacío')
            .run(req);
        await check('precio')
            .isNumeric().withMessage('Valor no válido')
            .custom(resultado => resultado > 0).withMessage('Precio no válido')
            .run(req);

        const errores = validationResult(req);
        if (!errores.isEmpty())
            return res.status(400).send({ mensaje: errores.array() });

        const productoAct = await actualiza(req.params.id, req.body);
        res.status(200).json(productoAct);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const eliminaProducto = async (req, res) => {
    try {
        const producto = await obtProducto(req.params.id);
        if (!producto)
            return res.status(404).json({ error: 'Producto no encontrado' });

        await elimina(req.params.id);
        res.status(200).json({ mensaje: 'Producto eliminado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


export const cambiarEstadoProducto = async (req, res) => {
    try {
        const producto = await obtProducto(req.params.id);
        if (!producto)
            return res.status(404).json({ error: 'Producto no encontrado' });

        await actualizaEstado(req.params.id, req.body.activo);
        res.status(200).json({ mensaje: 'Estado del registro actualizado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
