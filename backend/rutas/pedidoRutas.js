import express from 'express';
import {
    obtPedidos,
    obtPedidoPorID,
    insertaPedido,
    actualizaEstadoPedido,
    eliminaPedido
} from '../controladores/pedidoControlador.js';

const rutas = express.Router();

rutas.get('/', obtPedidos);
rutas.get('/:id', obtPedidoPorID);
rutas.post('/', insertaPedido);
rutas.patch('/:id', actualizaEstadoPedido);
rutas.delete('/:id', eliminaPedido);

export default rutas;
