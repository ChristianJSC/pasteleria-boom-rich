import { pool } from '../config/bd.js';

export const obtTodo = async (incluirInactivos = false) => {
    if (incluirInactivos) {
        const [resultado] = await pool.query('SELECT * FROM tortas');
        return resultado;
    }
    const [resultado] = await pool.query('SELECT * FROM tortas WHERE activo = 1');
    return resultado;
};

export const obtProducto = async (id) => {
    const [resultado] = await pool.query('SELECT * FROM tortas WHERE id = ?', [id]);
    return resultado[0];
};

export const inserta = async (producto) => {
    const { nombre, categoria, tamano, porciones, precio, detalles, imagen } = producto;
    const [resultado] = await pool.query(
        'INSERT INTO tortas(nombre, categoria, tamano, porciones, precio, detalles, imagen, activo) VALUES (?,?,?,?,?,?,?,1)',
        [nombre, categoria, tamano || 'Mediana', porciones || '20 a 25 personas', precio, detalles || '', imagen || null]
    );
    return { id: resultado.insertId, ...producto, activo: 1 };
};

export const actualiza = async (id, producto) => {
    const { nombre, categoria, tamano, porciones, precio, detalles } = producto;
    await pool.query(
        'UPDATE tortas SET nombre = ?, categoria = ?, tamano = ?, porciones = ?, precio = ?, detalles = ? WHERE id = ?',
        [nombre, categoria, tamano, porciones, precio, detalles, id]
    );
    return { id, ...producto };
};

export const actualizaEstado = async (id, activo) => {
    await pool.query('UPDATE tortas SET activo = ? WHERE id = ?', [activo ? 1 : 0, id]);
    return { id, activo };
};

export const elimina = async (id) => {
    await pool.query('DELETE FROM tortas WHERE id = ?', [id]);
    return id;
};
