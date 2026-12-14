require("dotenv").config();
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const swaggerUi = require("swagger-ui-express");
const swaggerJsdoc = require("swagger-jsdoc");

const app = express();
const HOST = process.env.HOST || "0.0.0.0";
const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || "clave_secreta_boom_rich_2026";
const MAX_INTENTOS = 3;
const SEGUNDOS_BLOQUEO = 60;

app.use(cors());
app.use(express.json());

const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "boom_rich",
  waitForConnections: true,
  connectionLimit: 10,
});

function obtenerIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "127.0.0.1";
}

async function registrarLog(req, { usuarioId = null, correoUsuario, evento }) {
  const ip = obtenerIp(req);
  const browser = String(req.headers["user-agent"] || "Desconocido").slice(0, 240);
  await pool.query(
    `INSERT INTO log_accesos (usuario_id, correo_usuario, evento, ip, browser)
     VALUES (?, ?, ?, ?, ?)`,
    [usuarioId, correoUsuario || "sin_correo", evento, ip, browser]
  );
}

function evaluarFortaleza(clave) {
  if (typeof clave !== "string" || clave.length < 8) return "debil";
  let puntos = 1;
  if (/[A-Z]/.test(clave) && /[a-z]/.test(clave)) puntos++;
  if (/[0-9]/.test(clave)) puntos++;
  if (/[^A-Za-z0-9]/.test(clave)) puntos++;
  if (puntos <= 1) return "debil";
  if (puntos <= 3) return "intermedia";
  return "fuerte";
}

function verificarTokenOpcional(req, _res, next) {
  const auth = req.headers.authorization || "";
  if (auth.startsWith("Bearer ")) {
    const token = auth.slice(7);
    try {
      req.usuario = jwt.verify(token, JWT_SECRET);
    } catch {
      req.usuario = null;
    }
  }
  next();
}

function requerirAdmin(req, res, next) {
  if (!req.usuario) {
    return res.status(401).json({ error: "Debes iniciar sesión como administrador." });
  }
  if (req.usuario.rol !== "admin") {
    return res.status(403).json({ error: "Acceso restringido solo para administradores." });
  }
  next();
}

app.use(verificarTokenOpcional);

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Boom Rich API",
      version: "1.0.0",
      description: "API unificada de pastelería Boom Rich (Auth, Tortas CRUD, Logs)",
    },
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
  apis: [__filename],
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({
      ok: true,
      baseDatos: "conectada",
      puertoDb: Number(process.env.DB_PORT || 3306),
    });
  } catch (err) {
    console.error("Error en /api/health:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/auth/registro", async (req, res) => {
  try {
    const { nombre, correo, telefono, password } = req.body || {};
    if (!nombre || !correo || !telefono || !password) {
      return res.status(400).json({ error: "Todos los campos son obligatorios." });
    }

    const fortaleza = evaluarFortaleza(password);
    if (fortaleza === "debil") {
      return res.status(400).json({
        error: "La contraseña es débil. Usa al menos 8 caracteres.",
        fortaleza,
      });
    }

    const correoNormalizado = String(correo).trim().toLowerCase();
    const [existentes] = await pool.query(
      "SELECT id FROM usuarios WHERE correo = ? LIMIT 1",
      [correoNormalizado]
    );
    if (existentes.length > 0) {
      return res.status(409).json({ error: "El correo ya está registrado." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      `INSERT INTO usuarios (nombre, correo, telefono, password_hash, rol)
       VALUES (?, ?, ?, ?, 'cliente')`,
      [String(nombre).trim(), correoNormalizado, String(telefono).trim(), passwordHash]
    );

    return res.status(201).json({
      mensaje: "Usuario registrado correctamente.",
      id: result.insertId,
      fortaleza,
    });
  } catch (err) {
    console.error("Error en /api/auth/registro:", err);
    return res.status(500).json({ error: "Error en el servidor al registrar usuario." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { correo, password } = req.body || {};
    if (!correo || !password) {
      return res.status(400).json({ error: "Correo y contraseña requeridos." });
    }

    const correoNormalizado = String(correo).trim().toLowerCase();
    const [rows] = await pool.query(
      `SELECT id, nombre, correo, rol, password_hash, intentos_fallidos, bloqueado_hasta, activo
       FROM usuarios WHERE correo = ? LIMIT 1`,
      [correoNormalizado]
    );

    if (rows.length === 0) {
      await registrarLog(req, { correoUsuario: correoNormalizado, evento: "intento_fallido" });
      return res.status(401).json({ error: "Credenciales inválidas." });
    }

    const usuario = rows[0];
    if (!usuario.activo) {
      return res.status(403).json({ error: "Usuario desactivado." });
    }

    if (usuario.bloqueado_hasta && new Date(usuario.bloqueado_hasta) > new Date()) {
      const restanteSeg = Math.ceil((new Date(usuario.bloqueado_hasta) - new Date()) / 1000);
      await registrarLog(req, {
        usuarioId: usuario.id,
        correoUsuario: usuario.correo,
        evento: "bloqueo_temporal",
      });
      return res.status(429).json({
        error: `Cuenta bloqueada temporalmente. Espera ${restanteSeg}s para reintentar.`,
        segundosBloqueo: restanteSeg,
      });
    }

    const coincide = await bcrypt.compare(password, usuario.password_hash);
    if (!coincide) {
      const nuevosIntentos = (usuario.intentos_fallidos || 0) + 1;
      await registrarLog(req, {
        usuarioId: usuario.id,
        correoUsuario: usuario.correo,
        evento: "intento_fallido",
      });

      if (nuevosIntentos >= MAX_INTENTOS) {
        const hasta = new Date(Date.now() + SEGUNDOS_BLOQUEO * 1000);
        await pool.query(
          "UPDATE usuarios SET intentos_fallidos = ?, bloqueado_hasta = ? WHERE id = ?",
          [nuevosIntentos, hasta, usuario.id]
        );
        await registrarLog(req, {
          usuarioId: usuario.id,
          correoUsuario: usuario.correo,
          evento: "bloqueo_temporal",
        });
        return res.status(429).json({
          error: `Superaste los ${MAX_INTENTOS} intentos. Bloqueado por ${SEGUNDOS_BLOQUEO} segundos.`,
          segundosBloqueo: SEGUNDOS_BLOQUEO,
        });
      }

      await pool.query("UPDATE usuarios SET intentos_fallidos = ? WHERE id = ?", [
        nuevosIntentos,
        usuario.id,
      ]);

      return res.status(401).json({
        error: `Credenciales inválidas. Intento ${nuevosIntentos} de ${MAX_INTENTOS}.`,
        intentosFallidos: nuevosIntentos,
      });
    }

    await pool.query(
      "UPDATE usuarios SET intentos_fallidos = 0, bloqueado_hasta = NULL WHERE id = ?",
      [usuario.id]
    );
    await registrarLog(req, {
      usuarioId: usuario.id,
      correoUsuario: usuario.correo,
      evento: "ingreso",
    });

    const token = jwt.sign(
      { id: usuario.id, correo: usuario.correo, rol: usuario.rol },
      JWT_SECRET,
      { expiresIn: "4h" }
    );

    return res.json({
      mensaje: "Inicio de sesión exitoso.",
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol,
      },
    });
  } catch (err) {
    console.error("Error en /api/auth/login:", err);
    return res.status(500).json({ error: "Error en el servidor al iniciar sesión." });
  }
});

app.post("/api/auth/logout", async (req, res) => {
  try {
    const { correo, usuarioId } = req.body || {};
    await registrarLog(req, {
      usuarioId: usuarioId || req.usuario?.id || null,
      correoUsuario: correo || req.usuario?.correo || "usuario_sesion",
      evento: "salida",
    });
    return res.json({ mensaje: "Salida registrada en el log de acceso." });
  } catch (err) {
    console.error("Error en /api/auth/logout:", err);
    return res.status(500).json({ error: "Error al registrar salida." });
  }
});

app.post("/api/auth/recuperar", async (req, res) => {
  try {
    const { correo, nuevaPassword } = req.body || {};
    if (!correo) {
      return res.status(400).json({ error: "Ingresa tu correo electrónico." });
    }

    const correoNormalizado = String(correo).trim().toLowerCase();
    const [rows] = await pool.query(
      "SELECT id FROM usuarios WHERE correo = ? AND activo = 1 LIMIT 1",
      [correoNormalizado]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "No existe una cuenta activa con ese correo." });
    }

    if (nuevaPassword) {
      if (evaluarFortaleza(nuevaPassword) === "debil") {
        return res.status(400).json({
          error: "La nueva contraseña debe tener al menos 8 caracteres.",
        });
      }
      const hash = await bcrypt.hash(nuevaPassword, 10);
      await pool.query(
        `UPDATE usuarios
         SET password_hash = ?, intentos_fallidos = 0, bloqueado_hasta = NULL, token_recuperacion = NULL
         WHERE id = ?`,
        [hash, rows[0].id]
      );
      return res.json({ mensaje: "Contraseña actualizada. Ya puedes iniciar sesión." });
    }

    const token = crypto.randomBytes(16).toString("hex");
    await pool.query("UPDATE usuarios SET token_recuperacion = ? WHERE id = ?", [
      token,
      rows[0].id,
    ]);
    return res.json({
      mensaje: "Código de recuperación generado.",
      tokenRecuperacion: token,
    });
  } catch (err) {
    console.error("Error en /api/auth/recuperar:", err);
    return res.status(500).json({ error: "Error en recuperación de contraseña." });
  }
});

app.post("/api/auth/restablecer", async (req, res) => {
  try {
    const { token, nuevaPassword } = req.body || {};
    if (!token || !nuevaPassword || evaluarFortaleza(nuevaPassword) === "debil") {
      return res.status(400).json({
        error: "Token inválido o contraseña demasiado débil (mínimo 8 caracteres).",
      });
    }

    const [rows] = await pool.query(
      "SELECT id FROM usuarios WHERE token_recuperacion = ? AND activo = 1 LIMIT 1",
      [token]
    );
    if (rows.length === 0) {
      return res.status(400).json({ error: "El token de recuperación no es válido." });
    }

    const hash = await bcrypt.hash(nuevaPassword, 10);
    await pool.query(
      `UPDATE usuarios
       SET password_hash = ?, token_recuperacion = NULL, intentos_fallidos = 0, bloqueado_hasta = NULL
       WHERE id = ?`,
      [hash, rows[0].id]
    );
    return res.json({ mensaje: "Contraseña restablecida correctamente." });
  } catch (err) {
    console.error("Error en /api/auth/restablecer:", err);
    return res.status(500).json({ error: "Error al restablecer contraseña." });
  }
});

app.get("/api/tortas", async (req, res) => {
  try {
    const incluirInactivos =
      req.query.incluirInactivos === "true" && req.usuario?.rol === "admin";
    const [rows] = incluirInactivos
      ? await pool.query("SELECT * FROM tortas ORDER BY id DESC")
      : await pool.query("SELECT * FROM tortas WHERE activo = 1 ORDER BY id DESC");
    return res.json(rows);
  } catch (err) {
    console.error("Error en GET /api/tortas:", err);
    return res.status(500).json({ error: "Error al consultar tortas." });
  }
});

app.post("/api/tortas", requerirAdmin, async (req, res) => {
  try {
    const { nombre, categoria, tamano, porciones, masa, relleno, cobertura, detalles, precio } =
      req.body || {};
    const precioNum = Number(precio);
    if (!nombre || !categoria || !tamano || !porciones || Number.isNaN(precioNum) || precioNum <= 0) {
      return res.status(400).json({ error: "Datos de torta inválidos o incompletos." });
    }

    const [result] = await pool.query(
      `INSERT INTO tortas (nombre, categoria, tamano, porciones, masa, relleno, cobertura, detalles, precio, activo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        String(nombre).trim(),
        String(categoria).trim(),
        String(tamano).trim(),
        String(porciones).trim(),
        String(masa || "Vainilla").trim(),
        String(relleno || "Dulce de leche").trim(),
        String(cobertura || "Crema").trim(),
        String(detalles || "").trim(),
        precioNum,
      ]
    );

    return res.status(201).json({ id: result.insertId, mensaje: "Torta creada." });
  } catch (err) {
    console.error("Error en POST /api/tortas:", err);
    return res.status(500).json({ error: "Error al crear torta." });
  }
});

app.put("/api/tortas/:id", requerirAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { nombre, categoria, tamano, porciones, masa, relleno, cobertura, detalles, precio } =
      req.body || {};
    const precioNum = Number(precio);

    if (!id || !nombre || !categoria || !tamano || !porciones || Number.isNaN(precioNum) || precioNum <= 0) {
      return res.status(400).json({ error: "Datos de actualización inválidos." });
    }

    const [result] = await pool.query(
      `UPDATE tortas
       SET nombre = ?, categoria = ?, tamano = ?, porciones = ?, masa = ?, relleno = ?, cobertura = ?, detalles = ?, precio = ?
       WHERE id = ?`,
      [
        String(nombre).trim(),
        String(categoria).trim(),
        String(tamano).trim(),
        String(porciones).trim(),
        String(masa || "Vainilla").trim(),
        String(relleno || "Dulce de leche").trim(),
        String(cobertura || "Crema").trim(),
        String(detalles || "").trim(),
        precioNum,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Torta no encontrada." });
    }
    return res.json({ mensaje: "Torta actualizada." });
  } catch (err) {
    console.error("Error en PUT /api/tortas/:id:", err);
    return res.status(500).json({ error: "Error al actualizar torta." });
  }
});

app.patch("/api/tortas/:id/estado", requerirAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const activo = req.body?.activo ? 1 : 0;
    const [result] = await pool.query("UPDATE tortas SET activo = ? WHERE id = ?", [activo, id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Torta no encontrada." });
    }
    return res.json({
      mensaje: activo ? "Torta restaurada como activa." : "Torta desactivada (eliminación lógica).",
      activo: Boolean(activo),
    });
  } catch (err) {
    console.error("Error en PATCH /api/tortas/:id/estado:", err);
    return res.status(500).json({ error: "Error al cambiar estado de torta." });
  }
});

app.get("/api/logs", requerirAdmin, async (req, res) => {
  try {
    const evento = String(req.query.evento || "").trim();
    const [rows] = evento
      ? await pool.query(
          "SELECT * FROM log_accesos WHERE evento = ? ORDER BY fecha_hora DESC, id DESC LIMIT 200",
          [evento]
        )
      : await pool.query("SELECT * FROM log_accesos ORDER BY fecha_hora DESC, id DESC LIMIT 200");
    return res.json(rows);
  } catch (err) {
    console.error("Error en GET /api/logs:", err);
    return res.status(500).json({ error: "Error al consultar log de acceso." });
  }
});

const distPath = path.join(__dirname, "dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

app.listen(PORT, HOST, () => {
  console.log(`Servidor Boom Rich corriendo en http://localhost:${PORT}`);
  console.log(`Acceso por red local API: http://192.168.1.24:${PORT}`);
  console.log(`Swagger disponible en http://localhost:${PORT}/api-docs`);
});