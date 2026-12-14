import { pool } from '../config/bd.js';

export const obtTodo = async () => {
    const [resultado] = await pool.query('SELECT * FROM categorias');
    return resultado;
};

export const obtCategoria = async (id) => {
    const [resultado] = await pool.query('SELECT * FROM categorias WHERE id = ?', [id]);
    return resultado[0];
};

export const inserta = async (categoria) => {
    const { nombre } = categoria;
    const [resultado] = await pool.query('INSERT INTO categorias(nombre) VALUES (?)', [nombre]);
    return { id: resultado.insertId, ...categoria };
};

export const actualiza = async (id, categoria) => {
    const { nombre } = categoria;
    await pool.query('UPDATE categorias SET nombre = ? WHERE id = ?', [nombre, id]);
    return { id, ...categoria };
};

export const elimina = async (id) => {
    await pool.query('DELETE FROM categorias WHERE id = ?', [id]);
    return id;
};
