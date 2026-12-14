import express from 'express';
import {
    obtDetallesPorPedido,
    insertaDetalle,
    actualizaDetalle,
    eliminaDetalle
} from '../controladores/detallePedidoControlador.js';

const rutas = express.Router();

rutas.get('/pedido/:pedido_id', obtDetallesPorPedido);
rutas.post('/', insertaDetalle);
rutas.patch('/:id', actualizaDetalle);
rutas.delete('/:id', eliminaDetalle);

export default rutas;
