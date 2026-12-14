import { pool } from '../config/bd.js';

export const obtPorPedido = async (pedido_id) => {
    const [resultado] = await pool.query(`
        SELECT detalle_pedidos.*, productos.nombre AS producto 
        FROM detalle_pedidos 
        INNER JOIN productos ON detalle_pedidos.producto_id = productos.id 
        WHERE detalle_pedidos.pedido_id = ?
    `, [pedido_id]);
    return resultado;
};

export const obtDetalle = async (id) => {
    const [resultado] = await pool.query('SELECT * FROM detalle_pedidos WHERE id = ?', [id]);
    return resultado[0];
};

export const inserta = async (detalle) => {
    const { pedido_id, producto_id, cantidad, precio_unitario } = detalle;
    const [resultado] = await pool.query(
        'INSERT INTO detalle_pedidos(pedido_id, producto_id, cantidad, precio_unitario) VALUES (?,?,?,?)',
        [pedido_id, producto_id, cantidad, precio_unitario]
    );
    return { id: resultado.insertId, ...detalle };
};

export const actualiza = async (id, detalle) => {
    const { cantidad, precio_unitario } = detalle;
    await pool.query(
        'UPDATE detalle_pedidos SET cantidad = ?, precio_unitario = ? WHERE id = ?',
        [cantidad, precio_unitario, id]
    );
    return { id, ...detalle };
};

export const elimina = async (id) => {
    await pool.query('DELETE FROM detalle_pedidos WHERE id = ?', [id]);
    return id;
};
