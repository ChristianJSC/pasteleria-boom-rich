import { obtPorPedido, obtDetalle, inserta, actualiza, elimina } from '../modelos/detallePedidoModelo.js';
import { check, validationResult } from 'express-validator';

export const obtDetallesPorPedido = async (req, res) => {
    try {
        const detalles = await obtPorPedido(req.params.pedido_id);
        res.status(200).json(detalles);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const insertaDetalle = async (req, res) => {
    try {
        await check('pedido_id')
            .isNumeric().withMessage('ID de pedido no válido')
            .run(req);
        await check('producto_id')
            .isNumeric().withMessage('ID de producto no válido')
            .run(req);
        await check('cantidad')
            .isNumeric().withMessage('Cantidad no válida')
            .custom(valor => valor > 0).withMessage('La cantidad debe ser mayor a 0')
            .run(req);

        const errores = validationResult(req);
        if (!errores.isEmpty())
            return res.status(400).send({ mensaje: errores.array() });

        const nuevoDetalle = await inserta(req.body);
        res.status(201).json(nuevoDetalle);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const actualizaDetalle = async (req, res) => {
    try {
        const detalle = await obtDetalle(req.params.id);
        if (!detalle)
            return res.status(404).json({ error: 'Detalle no encontrado' });

        await check('cantidad')
            .isNumeric().withMessage('Cantidad no válida')
            .custom(valor => valor > 0).withMessage('La cantidad debe ser mayor a 0')
            .run(req);

        const errores = validationResult(req);
        if (!errores.isEmpty())
            return res.status(400).send({ mensaje: errores.array() });

        const detalleAct = await actualiza(req.params.id, req.body);
        res.status(200).json(detalleAct);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

export const eliminaDetalle = async (req, res) => {
    try {
        const detalle = await obtDetalle(req.params.id);
        if (!detalle)
            return res.status(404).json({ error: 'Detalle no encontrado' });

        await elimina(req.params.id);
        res.status(200).json({ mensaje: 'Detalle eliminado correctamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
