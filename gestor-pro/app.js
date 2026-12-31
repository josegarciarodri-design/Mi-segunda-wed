const K_PRODUCTOS = "gestorpro_productos_v1";
const K_VENTAS = "gestorpro_ventas_v1";
const K_TEMA = "gestorpro_tema_v1";

let productos = [];
let ventas = [];
let carrito = [];

const productosDemo = [
  { id: 1, nombre: "Café criollo 250g", categoria: "Bebidas", precio: 2.5, stock: 15 },
  { id: 2, nombre: "Pan de flauta", categoria: "Panadería", precio: 0.8, stock: 4 },
  { id: 3, nombre: "Refresco lata", categoria: "Bebidas", precio: 1.2, stock: 20 },
  { id: 4, nombre: "Arroz libra", categoria: "Alimentos", precio: 1.0, stock: 30 },
  { id: 5, nombre: "Aceite 1L", categoria: "Alimentos", precio: 4.5, stock: 3 }
];

function iniciar() {
  cargarTema();
  cargarDatos();
  conectarEventos();
  renderTodo();
}

function cargarDatos() {
  const gp = localStorage.getItem(K_PRODUCTOS);
  const gv = localStorage.getItem(K_VENTAS);
  try {
    productos = gp ? JSON.parse(gp) : [...productosDemo];
    ventas = gv ? JSON.parse(gv) : [];
  } catch {
    productos = [...productosDemo];
    ventas = [];
  }
  if (!Array.isArray(productos)) productos = [...productosDemo];
  if (!Array.isArray(ventas)) ventas = [];
  guardarDatos();
}

function guardarDatos() {
  localStorage.setItem(K_PRODUCTOS, JSON.stringify(productos));
  localStorage.setItem(K_VENTAS, JSON.stringify(ventas));
}

function cargarTema() {
  if (localStorage.getItem(K_TEMA) === "oscuro") {
    document.body.classList.add("oscuro");
    document.getElementById("btnTema").textContent = "☀️";
  }
}

function conectarEventos() {
  document.getElementById("btnTema").addEventListener("click", () => {
    document.body.classList.toggle("oscuro");
    const oscuro = document.body.classList.contains("oscuro");
    localStorage.setItem(K_TEMA, oscuro ? "oscuro" : "claro");
    document.getElementById("btnTema").textContent = oscuro ? "☀️" : "🌙";
  });

  document.querySelectorAll(".tab").forEach((t) => {
    t.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((x) => x.classList.remove("activo"));
      document.querySelectorAll(".vista").forEach((v) => v.classList.remove("activa"));
      t.classList.add("activo");
      document.getElementById("vista-" + t.dataset.vista).classList.add("activa");
    });
  });

  document.getElementById("formProducto").addEventListener("submit", guardarProductoForm);
  document.getElementById("btnCancelarProd").addEventListener("click", limpiarFormProducto);
  document.getElementById("buscarPos").addEventListener("input", renderPosProductos);
  document.getElementById("btnCobrar").addEventListener("click", registrarVenta);

  document.getElementById("btnExportarVentas").addEventListener("click", exportarVentasCSV);
  document.getElementById("btnVaciarVentas").addEventListener("click", () => {
    if (confirm("¿Borrar todo el historial de ventas?")) {
      ventas = [];
      guardarDatos();
      renderTodo();
    }
  });
}

function guardarProductoForm(e) {
  e.preventDefault();
  const id = document.getElementById("prodId").value;
  const nombre = document.getElementById("prodNombre").value.trim();
  const categoria = document.getElementById("prodCategoria").value.trim() || "General";
  const precio = Number(document.getElementById("prodPrecio").value);
  const stock = Number(document.getElementById("prodStock").value);

  if (!nombre || isNaN(precio) || precio < 0 || isNaN(stock) || stock < 0) {
    alert("Completa nombre, precio y stock correctamente.");
    return;
  }

  if (id) {
    const idx = productos.findIndex((p) => p.id === Number(id));
    if (idx !== -1) {
      productos[idx] = { ...productos[idx], nombre, categoria, precio, stock };
    }
  } else {
    productos.push({
      id: Date.now(),
      nombre,
      categoria,
      precio,
      stock
    });
  }

  guardarDatos();
  limpiarFormProducto();
  renderTodo();
}

function limpiarFormProducto() {
  document.getElementById("formProducto").reset();
  document.getElementById("prodId").value = "";
}

function editarProducto(id) {
  const p = productos.find((x) => x.id === id);
  if (!p) return;
  document.getElementById("prodId").value = p.id;
  document.getElementById("prodNombre").value = p.nombre;
  document.getElementById("prodCategoria").value = p.categoria;
  document.getElementById("prodPrecio").value = p.precio;
  document.getElementById("prodStock").value = p.stock;
  document.querySelector('.tab[data-vista="inventario"]').click();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function eliminarProducto(id) {
  if (!confirm("¿Eliminar este producto?")) return;
  productos = productos.filter((p) => p.id !== id);
  carrito = carrito.filter((c) => c.productoId !== id);
  guardarDatos();
  renderTodo();
}

function renderTodo() {
  renderDashboard();
  renderInventario();
  renderPosProductos();
  renderCarrito();
  renderVentas();
}

function renderDashboard() {
  const hoy = new Date().toISOString().slice(0, 10);
  let ventasHoy = 0;
  let ingresosTotales = 0;
  const conteo = {};

  ventas.forEach((v) => {
    if (v.fechaISO === hoy) ventasHoy += v.total;
    ingresosTotales += v.total;
    v.items.forEach((it) => {
      conteo[it.nombre] = (conteo[it.nombre] || 0) + it.cantidad;
    });
  });

  const stockBajo = productos.filter((p) => p.stock <= 5);

  document.getElementById("kpiVentasHoy").textContent = "$" + ventasHoy.toFixed(2);
  document.getElementById("kpiProductos").textContent = String(productos.length);
  document.getElementById("kpiStockBajo").textContent = String(stockBajo.length);
  document.getElementById("kpiIngresos").textContent = "$" + ingresosTotales.toFixed(2);

  const alertas = document.getElementById("listaAlertas");
  alertas.innerHTML = "";
  if (stockBajo.length === 0) {
    alertas.innerHTML = `<p class="vacio">Todo el inventario está por encima del mínimo.</p>`;
  } else {
    stockBajo.forEach((p) => {
      const d = document.createElement("div");
      d.className = "alerta-item";
      d.innerHTML = `<span>${escapeHTML(p.nombre)}</span><span class="badge-bajo">Stock: ${p.stock}</span>`;
      alertas.appendChild(d);
    });
  }

  const top = Object.entries(conteo).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const contTop = document.getElementById("topProductos");
  contTop.innerHTML = "";
  if (top.length === 0) {
    contTop.innerHTML = `<p class="vacio">Aún no hay ventas registradas.</p>`;
  } else {
    top.forEach(([nombre, cant]) => {
      const d = document.createElement("div");
      d.className = "top-item";
      d.innerHTML = `<span>${escapeHTML(nombre)}</span><strong>${cant} uds.</strong>`;
      contTop.appendChild(d);
    });
  }
}

function renderInventario() {
  const tbody = document.getElementById("tablaInventario");
  tbody.innerHTML = "";
  if (productos.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="vacio">No hay productos registrados.</td></tr>`;
    return;
  }

  productos.forEach((p) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHTML(p.nombre)}</td>
      <td>${escapeHTML(p.categoria)}</td>
      <td>$${p.precio.toFixed(2)}</td>
      <td>${p.stock}</td>
      <td>
        <button class="btn-mini" data-editar="${p.id}">✏️</button>
        <button class="btn-mini danger" data-eliminar="${p.id}">🗑️</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll("[data-editar]").forEach((b) =>
    b.addEventListener("click", () => editarProducto(Number(b.dataset.editar)))
  );
  tbody.querySelectorAll("[data-eliminar]").forEach((b) =>
    b.addEventListener("click", () => eliminarProducto(Number(b.dataset.eliminar)))
  );
}

function renderPosProductos() {
  const cont = document.getElementById("listaPosProductos");
  const filtro = (document.getElementById("buscarPos").value || "").toLowerCase().trim();
  cont.innerHTML = "";

  const filtrados = productos.filter((p) =>
    (p.nombre + " " + p.categoria).toLowerCase().includes(filtro)
  );

  if (filtrados.length === 0) {
    cont.innerHTML = `<p class="vacio">Sin resultados.</p>`;
    return;
  }

  filtrados.forEach((p) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "pos-card" + (p.stock <= 0 ? " agotado" : "");
    card.innerHTML = `
      <strong>${escapeHTML(p.nombre)}</strong>
      <small>${escapeHTML(p.categoria)} · Stock: ${p.stock}</small>
      <span class="precio">$${p.precio.toFixed(2)}</span>
    `;
    card.addEventListener("click", () => agregarAlCarrito(p.id));
    cont.appendChild(card);
  });
}

function agregarAlCarrito(productoId) {
  const prod = productos.find((p) => p.id === productoId);
  if (!prod || prod.stock <= 0) return;

  const existente = carrito.find((c) => c.productoId === productoId);
  const cantidadActual = existente ? existente.cantidad : 0;
  if (cantidadActual >= prod.stock) {
    alert("No hay más stock disponible de este producto.");
    return;
  }

  if (existente) {
    existente.cantidad++;
  } else {
    carrito.push({
      productoId: prod.id,
      nombre: prod.nombre,
      precio: prod.precio,
      cantidad: 1
    });
  }
  renderCarrito();
}

function renderCarrito() {
  const cont = document.getElementById("carritoItems");
  cont.innerHTML = "";

  if (carrito.length === 0) {
    cont.innerHTML = `<p class="vacio">El carrito está vacío.</p>`;
  } else {
    carrito.forEach((it, idx) => {
      const div = document.createElement("div");
      div.className = "carrito-item";
      div.innerHTML = `
        <span>${escapeHTML(it.nombre)} x${it.cantidad}</span>
        <strong>$${(it.precio * it.cantidad).toFixed(2)}</strong>
      `;
      const btn = document.createElement("button");
      btn.textContent = "✕";
      btn.addEventListener("click", () => {
        carrito.splice(idx, 1);
        renderCarrito();
      });
      div.appendChild(btn);
      cont.appendChild(div);
    });
  }

  const total = carrito.reduce((acc, it) => acc + it.precio * it.cantidad, 0);
  document.getElementById("carritoTotal").textContent = "$" + total.toFixed(2);
}

function registrarVenta() {
  if (carrito.length === 0) {
    alert("Agrega productos al carrito primero.");
    return;
  }

  for (const it of carrito) {
    const p = productos.find((x) => x.id === it.productoId);
    if (!p || p.stock < it.cantidad) {
      alert(`No hay stock suficiente de ${it.nombre}.`);
      return;
    }
  }

  carrito.forEach((it) => {
    const p = productos.find((x) => x.id === it.productoId);
    p.stock -= it.cantidad;
  });

  const total = carrito.reduce((acc, it) => acc + it.precio * it.cantidad, 0);
  const ahora = new Date();
  const venta = {
    id: Date.now(),
    fechaISO: ahora.toISOString().slice(0, 10),
    fechaTexto: ahora.toLocaleString("es-ES"),
    items: carrito.map((it) => ({ ...it })),
    total
  };

  ventas.unshift(venta);
  carrito = [];
  guardarDatos();
  renderTodo();
  alert(`Venta registrada por $${total.toFixed(2)}`);
}

function renderVentas() {
  const cont = document.getElementById("listaVentas");
  cont.innerHTML = "";

  if (ventas.length === 0) {
    cont.innerHTML = `<p class="vacio">Todavía no hay ventas registradas.</p>`;
    return;
  }

  ventas.forEach((v) => {
    const card = document.createElement("div");
    card.className = "venta-card";
    const lista = v.items
      .map((it) => `<li>${escapeHTML(it.nombre)} x${it.cantidad} — $${(it.precio * it.cantidad).toFixed(2)}</li>`)
      .join("");

    card.innerHTML = `
      <div class="venta-card-header">
        <span>Venta #${String(v.id).slice(-5)}</span>
        <strong>$${v.total.toFixed(2)}</strong>
      </div>
      <div>${escapeHTML(v.fechaTexto)}</div>
      <ul>${lista}</ul>
    `;
    cont.appendChild(card);
  });
}

function exportarVentasCSV() {
  if (ventas.length === 0) {
    alert("No hay ventas para exportar.");
    return;
  }

  let csv = "ID,Fecha,Total,Productos\n";
  ventas.forEach((v) => {
    const prods = v.items.map((it) => `${it.nombre} x${it.cantidad}`).join(" | ");
    csv += `${v.id},"${v.fechaTexto}",${v.total.toFixed(2)},"${prods.replace(/"/g, '""')}"\n`;
  });

  csv = "\uFEFF" + csv;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ventas-gestorpro.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHTML(str) {
  return String(str == null ? "" : str).replace(/[&<>"']/g, (s) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[s]));
}

iniciar();
