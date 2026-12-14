import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE } from "../../config/api";
import { tortas as tortasLocales } from "../../data/tortas";
import { useCarrito } from "../../context/CarritoContext";
import "./Carrito.css";

function Carrito() {
  const navigate = useNavigate();
  const {
    carrito,
    actualizarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
  } = useCarrito();

  const [listaTortas, setListaTortas] = useState(tortasLocales);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  // 1. Obtener tortas actualizadas desde MySQL para reconocer productos nuevos
  useEffect(() => {
    async function cargarTortas() {
      try {
        const resp = await fetch(`${API_BASE}/api/tortas`);
        const data = await resp.json().catch(() => []);
        if (resp.ok && Array.isArray(data) && data.length > 0) {
          setListaTortas(
            data.map((t, idx) => ({
              ...t,
              precio: Number(t.precio),
              imagen: t.imagen || tortasLocales[idx % tortasLocales.length]?.imagen || "",
            }))
          );
        }
      } catch {
        // Mantiene datos locales si falla la red
      }
    }
    cargarTortas();
  }, []);

  const productosCarrito = carrito
    .map((item) => {
      const producto = listaTortas.find((torta) => torta.id === item.id);
      return producto ? { ...producto, cantidad: item.cantidad } : null;
    })
    .filter(Boolean);

  const subtotal = productosCarrito.reduce(
    (total, producto) => total + producto.precio * producto.cantidad,
    0
  );

  const totalProductos = productosCarrito.reduce(
    (total, producto) => total + producto.cantidad,
    0
  );

  // 2. Enviar el pedido a tu backend (/api/pedidos)
  async function confirmarPedido() {
    if (enviando) return;

    const usuarioGuardado = JSON.parse(
      localStorage.getItem("boom-rich-usuario") || "null"
    );

    if (!usuarioGuardado || !usuarioGuardado.id) {
      setMensaje("Debes iniciar sesión para realizar un pedido. Redirigiendo...");
      setTimeout(() => navigate("/iniciar-sesion"), 1200);
      return;
    }

    setEnviando(true);
    setMensaje("");

    const payload = {
      usuario_id: usuarioGuardado.id,
      total: subtotal,
      productos: productosCarrito.map((p) => ({
        producto_id: p.id,
        cantidad: p.cantidad,
        precio_unitario: p.precio,
      })),
    };

    try {
      const resp = await fetch(`${API_BASE}/api/pedidos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await resp.json().catch(() => ({}));

      if (!resp.ok) {
        setMensaje(data.error || "No se pudo registrar el pedido.");
        return;
      }

      vaciarCarrito();
      alert(`¡Pedido #${data.id} registrado con éxito en la pastelería!`);
      navigate("/catalogo");
    } catch {
      setMensaje(`No se pudo conectar con el servidor en ${API_BASE}.`);
    } finally {
      setEnviando(false);
    }
  }

  if (productosCarrito.length === 0) {
    return (
      <main className="carrito-vacio">
        <span className="carrito-vacio-icono">🛍️</span>
        <p className="carrito-etiqueta">TU CARRITO BOOM RICH</p>
        <h1>¡Aún no tienes dulces aquí!</h1>
        <p>
          Explora nuestro catálogo y encuentra algo delicioso
          para compartir.
        </p>
        <Link to="/catalogo" className="carrito-boton">
          Explorar catálogo →
        </Link>
      </main>
    );
  }

  return (
    <main className="carrito-pagina">
      <div className="carrito-encabezado">
        <p className="carrito-etiqueta">✦ UN POQUITO DE DULZURA ✦</p>
        <h1>Tu carrito de compras</h1>
        <p>Revisa tus elecciones antes de continuar.</p>
      </div>

      <div className="carrito-contenido">
        <section className="carrito-lista">
          {productosCarrito.map((producto) => (
            <article className="carrito-producto" key={producto.id}>
              <img src={producto.imagen} alt={producto.nombre} />

              <div className="carrito-producto-info">
                <h2>{producto.nombre}</h2>
                <p>{producto.categoria} · {producto.tamano}</p>
                <span>Bs {producto.precio}</span>

                <div className="carrito-cantidad">
                  <button
                    type="button"
                    onClick={() =>
                      actualizarCantidad(
                        producto.id,
                        producto.cantidad - 1
                      )
                    }
                    disabled={producto.cantidad <= 1}
                    aria-label="Disminuir cantidad"
                  >
                    −
                  </button>

                  <span>{producto.cantidad}</span>

                  <button
                    type="button"
                    onClick={() =>
                      actualizarCantidad(
                        producto.id,
                        producto.cantidad + 1
                      )
                    }
                    aria-label="Aumentar cantidad"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="carrito-producto-final">
                <strong>
                  Bs {producto.precio * producto.cantidad}
                </strong>

                <button
                  type="button"
                  className="carrito-eliminar"
                  onClick={() => eliminarDelCarrito(producto.id)}
                >
                  Quitar
                </button>
              </div>
            </article>
          ))}

          <div className="carrito-acciones">
            <Link to="/catalogo">← Seguir comprando</Link>

            <button type="button" onClick={vaciarCarrito}>
              Vaciar carrito
            </button>
          </div>
        </section>

        <aside className="carrito-resumen">
          <h2>Resumen de compra</h2>

          <div className="resumen-linea">
            <span>Productos</span>
            <span>{totalProductos}</span>
          </div>

          <div className="resumen-linea">
            <span>Subtotal</span>
            <span>Bs {subtotal}</span>
          </div>

          <div className="resumen-total">
            <span>Total estimado</span>
            <strong>Bs {subtotal}</strong>
          </div>

          <p>
            El precio final y la disponibilidad se confirmarán
            con la pastelería.
          </p>

          {mensaje && <p className="cuenta-mensaje">{mensaje}</p>}

          <button
            type="button"
            className="carrito-continuar"
            onClick={confirmarPedido}
            disabled={enviando}
          >
            {enviando ? "Procesando pedido..." : "Continuar con el pedido"}
          </button>
        </aside>
      </div>
    </main>
  );
}

export default Carrito;
