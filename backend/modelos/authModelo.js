import { pool } from '../config/bd.js';

export const obtUsuarioPorCorreo = async (correo) => {
    const [resultado] = await pool.query('SELECT * FROM usuarios WHERE correo = ?', [correo]);
    return resultado[0];
};

export const insertaUsuario = async (usuario) => {
    const { nombre, correo, password, rol, telefono } = usuario;
    const [resultado] = await pool.query(
        'INSERT INTO usuarios(nombre, correo, telefono, password_hash, rol) VALUES (?,?,?,?,?)',
        [nombre, correo, telefono || '', password, rol || 'cliente']
    );
    return { id: resultado.insertId, nombre, correo, rol: rol || 'cliente' };
};

export const actualizaPassword = async (correo, nuevaPasswordHash) => {
    await pool.query('UPDATE usuarios SET password_hash = ? WHERE correo = ?', [nuevaPasswordHash, correo]);
};

export const insertaLog = async (usuario_id, correo_usuario, evento, ip, browser) => {
    await pool.query(
        'INSERT INTO log_accesos(usuario_id, correo_usuario, evento, ip, browser) VALUES (?,?,?,?,?)',
        [usuario_id || null, correo_usuario, evento, ip, browser]
    );
};

export const obtLogs = async (evento) => {
    if (evento) {
        const [resultado] = await pool.query(
            'SELECT * FROM log_accesos WHERE evento = ? ORDER BY id DESC LIMIT 50',
            [evento]
        );
        return resultado;
    }
    const [resultado] = await pool.query('SELECT * FROM log_accesos ORDER BY id DESC LIMIT 50');
    return resultado;
};
