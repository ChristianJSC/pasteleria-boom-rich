import { obtTodo, obtPedido, inserta, actualizaEstado, elimina } from '../modelos/pedidoModelo.js';
import { check, validationResult } from 'express-validator';

export const obtPedidos = async (req, res) => {
    try {
        const pedidos = await obtTodo();
        res.status(200).json(pedidos);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const obtPedidoPorID = async (req, res) => {
    try {
        const pedido = await obtPedido(req.params.id);
        if (!pedido)
            return res.status(404).json({ error: 'Pedido no encontrado' });
        res.status(200).json(pedido);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const insertaPedido = async (req, res) => {
    try {
        await check('usuario_id')
            .isNumeric().withMessage('ID de usuario no válido')
            .run(req);
        await check('total')
            .isNumeric().withMessage('Total no válido')
            .custom(valor => valor > 0).withMessage('El total debe ser mayor a 0')
            .run(req);
        await check('productos')
            .isArray({ min: 1 }).withMessage('Debe incluir al menos un producto')
            .run(req);

        const errores = validationResult(req);
        if (!errores.isEmpty())
            return res.status(400).send({ mensaje: errores.array() });

        const pedidoNuevo = await inserta(req.body);
        res.status(201).json(pedidoNuevo);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const actualizaEstadoPedido = async (req, res) => {
    try {
        const pedido = await obtPedido(req.params.id);
        if (!pedido)
            return res.status(404).json({ error: 'Pedido no encontrado' });

        await check('estado')
            .notEmpty().withMessage('El estado no puede ir vacío')
            .run(req);

        const errores = validationResult(req);
        if (!errores.isEmpty())
            return res.status(400).send({ mensaje: errores.array() });

        const pedidoAct = await actualizaEstado(req.params.id, req.body.estado);
        res.status(200).json(pedidoAct);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const eliminaPedido = async (req, res) => {
    try {
        const pedido = await obtPedido(req.params.id);
        if (!pedido)
            return res.status(404).json({ error: 'Pedido no encontrado' });

        await elimina(req.params.id);
        res.status(200).json({ mensaje: 'Pedido eliminado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
