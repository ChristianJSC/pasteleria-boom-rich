import { pool } from '../config/bd.js';

export const obtTodo = async () => {
    const [resultado] = await pool.query('SELECT id, nombre, correo, telefono, rol, activo, creado_en FROM usuarios');
    return resultado;
};

export const obtUsuario = async (id) => {
    const [resultado] = await pool.query('SELECT id, nombre, correo, telefono, rol, activo, creado_en FROM usuarios WHERE id = ?', [id]);
    return resultado[0];
};

export const actualiza = async (id, usuario) => {
    const { nombre, correo, rol, telefono } = usuario;
    await pool.query(
        'UPDATE usuarios SET nombre = ?, correo = ?, rol = ?, telefono = ? WHERE id = ?',
        [nombre, correo, rol, telefono, id]
    );
    return { id, ...usuario };
};

export const elimina = async (id) => {
    await pool.query('DELETE FROM usuarios WHERE id = ?', [id]);
    return id;
};
