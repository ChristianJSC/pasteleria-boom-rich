import { pool } from '../config/bd.js';

export const obtTodo = async () => {
    const [resultado] = await pool.query(`
        SELECT pedidos.*, usuarios.nombre AS cliente 
        FROM pedidos 
        INNER JOIN usuarios ON pedidos.usuario_id = usuarios.id
    `);
    return resultado;
};

export const obtPedido = async (id) => {
    const [pedido] = await pool.query('SELECT * FROM pedidos WHERE id = ?', [id]);
    if (!pedido[0]) return null;

    const [detalles] = await pool.query(`
        SELECT detalle_pedidos.*, tortas.nombre AS producto 
        FROM detalle_pedidos 
        INNER JOIN tortas ON detalle_pedidos.producto_id = tortas.id 
        WHERE detalle_pedidos.pedido_id = ?
    `, [id]);

    return { ...pedido[0], detalles };
};

export const inserta = async (pedido) => {
    const { usuario_id, total, productos } = pedido;
    
    const [resultado] = await pool.query(
        'INSERT INTO pedidos(usuario_id, total) VALUES (?,?)',
        [usuario_id, total]
    );
    const pedidoId = resultado.insertId;

    for (const item of productos) {
        await pool.query(
            'INSERT INTO detalle_pedidos(pedido_id, producto_id, cantidad, precio_unitario) VALUES (?,?,?,?)',
            [pedidoId, item.producto_id, item.cantidad, item.precio_unitario]
        );
    }

    return { id: pedidoId, ...pedido };
};

export const actualizaEstado = async (id, estado) => {
    await pool.query('UPDATE pedidos SET estado = ? WHERE id = ?', [estado, id]);
    return { id, estado };
};

export const elimina = async (id) => {
    await pool.query('DELETE FROM pedidos WHERE id = ?', [id]);
    return id;
};
