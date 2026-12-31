const K_PRODUCTOS = "gestorpro_productos_v1";
const K_VENTAS = "gestorpro_ventas_v1";
const K_CLIENTES = "gestorpro_clientes_v2";
const K_CONFIG = "gestorpro_config_v2";
const K_TEMA = "gestorpro_tema_v1";

let productos = [];
let ventas = [];
let clientes = [];
let carrito = [];
let config = { negocio: "Mi Negocio", telefono: "", moneda: "$" };
let ultimoTicketTexto = "";

const productosDemo = [
  { id: 1, nombre: "Café criollo 250g", categoria: "Bebidas", precio: 2.5, stock: 15 },
  { id: 2, nombre: "Pan de flauta", categoria: "Panadería", precio: 0.8, stock: 4 },
  { id: 3, nombre: "Refresco lata", categoria: "Bebidas", precio: 1.2, stock: 20 },
  { id: 4, nombre: "Arroz libra", categoria: "Alimentos", precio: 1.0, stock: 30 },
  { id: 5, nombre: "Aceite 1L", categoria: "Alimentos", precio: 4.5, stock: 3 }
];

const clientesDemo = [
  { id: 1, nombre: "Cliente Ocasional", telefono: "", notas: "Venta general" },
  { id: 2, nombre: "Bodega La Esquina", telefono: "+53 5555 1234", notas: "Mayorista" }
];

function iniciar() {
  cargarTema();
  cargarDatos();
  conectarEventos();
  renderTodo();
}

function cargarDatos() {
  try {
    productos = JSON.parse(localStorage.getItem(K_PRODUCTOS)) || [...productosDemo];
    ventas = JSON.parse(localStorage.getItem(K_VENTAS)) || [];
    clientes = JSON.parse(localStorage.getItem(K_CLIENTES)) || [...clientesDemo];
    config = JSON.parse(localStorage.getItem(K_CONFIG)) || { negocio: "Mi Negocio", telefono: "", moneda: "$" };
  } catch {
    productos = [...productosDemo];
    ventas = [];
    clientes = [...clientesDemo];
    config = { negocio: "Mi Negocio", telefono: "", moneda: "$" };
  }

  if (!Array.isArray(productos) || productos.length === 0) productos = [...productosDemo];
  if (!Array.isArray(ventas)) ventas = [];
  if (!Array.isArray(clientes) || clientes.length === 0) clientes = [...clientesDemo];

  // Normalizar ventas antiguas
  ventas.forEach((v) => {
    if (!v.cliente) v.cliente = "Cliente Ocasional";
    if (!v.metodoPago) v.metodoPago = "Efectivo";
    if (typeof v.descuentoMonto !== "number") v.descuentoMonto = 0;
    if (typeof v.subtotal !== "number") v.subtotal = v.total || 0;
  });

  guardarDatos();
  sincronizarFormConfig();
}

function guardarDatos() {
  localStorage.setItem(K_PRODUCTOS, JSON.stringify(productos));
  localStorage.setItem(K_VENTAS, JSON.stringify(ventas));
  localStorage.setItem(K_CLIENTES, JSON.stringify(clientes));
  localStorage.setItem(K_CONFIG, JSON.stringify(config));
}

function cargarTema() {
  if (localStorage.getItem(K_TEMA) === "oscuro") {
    document.body.classList.add("oscuro");
    document.getElementById("btnTema").textContent = "☀️";
  }
}

function sincronizarFormConfig() {
  document.getElementById("cfgNegocio").value = config.negocio;
  document.getElementById("cfgTelefono").value = config.telefono || "";
  document.getElementById("cfgMoneda").value = config.moneda || "$";
  document.getElementById("subtituloNegocio").textContent = config.negocio || "Ventas e Inventario";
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
  document.getElementById("formCliente").addEventListener("submit", guardarClienteForm);
  document.getElementById("btnCancelarCli").addEventListener("click", limpiarFormCliente);
  document.getElementById("formConfig").addEventListener("submit", guardarConfig);

  document.getElementById("buscarPos").addEventListener("input", renderPosProductos);
  document.getElementById("posDescuento").addEventListener("input", renderCarrito);
  document.getElementById("btnCobrar").addEventListener("click", registrarVenta);

  document.getElementById("btnExportarVentas").addEventListener("click", exportarVentasCSV);
  document.getElementById("btnVaciarVentas").addEventListener("click", () => {
    if (confirm("¿Borrar todo el historial de ventas?")) {
      ventas = [];
      guardarDatos();
      renderTodo();
    }
  });

  document.getElementById("btnCerrarTicket").addEventListener("click", cerrarModalTicket);
  document.getElementById("btnCopiarTicket").addEventListener("click", copiarTicket);
  document.getElementById("btnImprimirTicket").addEventListener("click", () => window.print());
}

function guardarConfig(e) {
  e.preventDefault();
  config.negocio = document.getElementById("cfgNegocio").value.trim() || "Mi Negocio";
  config.telefono = document.getElementById("cfgTelefono").value.trim();
  config.moneda = document.getElementById("cfgMoneda").value.trim() || "$";
  guardarDatos();
  sincronizarFormConfig();
  renderTodo();
  alert("Configuración guardada.");
}

// ---------- PRODUCTOS ----------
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
    if (idx !== -1) productos[idx] = { ...productos[idx], nombre, categoria, precio, stock };
  } else {
    productos.push({ id: Date.now(), nombre, categoria, precio, stock });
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

// ---------- CLIENTES ----------
function guardarClienteForm(e) {
  e.preventDefault();
  const id = document.getElementById("cliId").value;
  const nombre = document.getElementById("cliNombre").value.trim();
  const telefono = document.getElementById("cliTelefono").value.trim();
  const notas = document.getElementById("cliNotas").value.trim();

  if (!nombre) return;

  if (id) {
    const idx = clientes.findIndex((c) => c.id === Number(id));
    if (idx !== -1) clientes[idx] = { ...clientes[idx], nombre, telefono, notas };
  } else {
    clientes.push({ id: Date.now(), nombre, telefono, notas });
  }

  guardarDatos();
  limpiarFormCliente();
  renderTodo();
}

function limpiarFormCliente() {
  document.getElementById("formCliente").reset();
  document.getElementById("cliId").value = "";
}

function editarCliente(id) {
  const c = clientes.find((x) => x.id === id);
  if (!c) return;
  document.getElementById("cliId").value = c.id;
  document.getElementById("cliNombre").value = c.nombre;
  document.getElementById("cliTelefono").value = c.telefono || "";
  document.getElementById("cliNotas").value = c.notas || "";
  document.querySelector('.tab[data-vista="clientes"]').click();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function eliminarCliente(id) {
  if (!confirm("¿Eliminar este cliente?")) return;
  clientes = clientes.filter((c) => c.id !== id);
  guardarDatos();
  renderTodo();
}

// ---------- RENDER GENERAL ----------
function renderTodo() {
  renderDashboard();
  renderInventario();
  renderPosProductos();
  renderSelectClientes();
  renderCarrito();
  renderVentas();
  renderClientes();
  renderReportes();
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

  const ticketProm = ventas.length ? ingresosTotales / ventas.length : 0;
  const stockBajo = productos.filter((p) => p.stock <= 5);

  document.getElementById("kpiVentasHoy").textContent = fmtMoneda(ventasHoy);
  document.getElementById("kpiIngresos").textContent = fmtMoneda(ingresosTotales);
  document.getElementById("kpiTicket").textContent = fmtMoneda(ticketProm);
  document.getElementById("kpiStockBajo").textContent = String(stockBajo.length);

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
      <td>${fmtMoneda(p.precio)}</td>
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

function renderClientes() {
  const tbody = document.getElementById("tablaClientes");
  tbody.innerHTML = "";
  if (clientes.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="vacio">No hay clientes registrados.</td></tr>`;
    return;
  }
  clientes.forEach((c) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHTML(c.nombre)}</td>
      <td>${escapeHTML(c.telefono || "—")}</td>
      <td>${escapeHTML(c.notas || "—")}</td>
      <td>
        <button class="btn-mini" data-editar-cli="${c.id}">✏️</button>
        <button class="btn-mini danger" data-eliminar-cli="${c.id}">🗑️</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
  tbody.querySelectorAll("[data-editar-cli]").forEach((b) =>
    b.addEventListener("click", () => editarCliente(Number(b.dataset.editarCli)))
  );
  tbody.querySelectorAll("[data-eliminar-cli]").forEach((b) =>
    b.addEventListener("click", () => eliminarCliente(Number(b.dataset.eliminarCli)))
  );
}

function renderSelectClientes() {
  const sel = document.getElementById("posCliente");
  const valorActual = sel.value;
  sel.innerHTML = "";
  clientes.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c.nombre;
    opt.textContent = c.nombre + (c.telefono ? ` (${c.telefono})` : "");
    sel.appendChild(opt);
  });
  if (valorActual && [...sel.options].some((o) => o.value === valorActual)) {
    sel.value = valorActual;
  }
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
      <span class="precio">${fmtMoneda(p.precio)}</span>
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

  if (existente) existente.cantidad++;
  else carrito.push({ productoId: prod.id, nombre: prod.nombre, precio: prod.precio, cantidad: 1 });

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
        <strong>${fmtMoneda(it.precio * it.cantidad)}</strong>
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

  const subtotal = carrito.reduce((acc, it) => acc + it.precio * it.cantidad, 0);
  let descPct = Number(document.getElementById("posDescuento").value);
  if (isNaN(descPct) || descPct < 0) descPct = 0;
  if (descPct > 100) descPct = 100;
  const descMonto = subtotal * (descPct / 100);
  const total = subtotal - descMonto;

  document.getElementById("carritoSubtotal").textContent = fmtMoneda(subtotal);
  document.getElementById("carritoDescuento").textContent = "-" + fmtMoneda(descMonto);
  document.getElementById("carritoTotal").textContent = fmtMoneda(total);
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

  const subtotal = carrito.reduce((acc, it) => acc + it.precio * it.cantidad, 0);
  let descPct = Number(document.getElementById("posDescuento").value);
  if (isNaN(descPct) || descPct < 0) descPct = 0;
  if (descPct > 100) descPct = 100;
  const descMonto = subtotal * (descPct / 100);
  const total = subtotal - descMonto;

  carrito.forEach((it) => {
    const p = productos.find((x) => x.id === it.productoId);
    p.stock -= it.cantidad;
  });

  const ahora = new Date();
  const venta = {
    id: Date.now(),
    fechaISO: ahora.toISOString().slice(0, 10),
    fechaTexto: ahora.toLocaleString("es-ES"),
    cliente: document.getElementById("posCliente").value || "Cliente Ocasional",
    metodoPago: document.getElementById("posMetodo").value,
    descuentoPct: descPct,
    descuentoMonto: descMonto,
    subtotal,
    total,
    items: carrito.map((it) => ({ ...it }))
  };

  ventas.unshift(venta);
  carrito = [];
  document.getElementById("posDescuento").value = 0;
  guardarDatos();
  renderTodo();
  abrirTicket(venta);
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
      .map((it) => `<li>${escapeHTML(it.nombre)} x${it.cantidad} — ${fmtMoneda(it.precio * it.cantidad)}</li>`)
      .join("");

    card.innerHTML = `
      <div class="venta-card-header">
        <span>Venta #${String(v.id).slice(-5)}</span>
        <strong>${fmtMoneda(v.total)}</strong>
      </div>
      <div class="venta-meta">
        ${escapeHTML(v.fechaTexto)} · Cliente: <strong>${escapeHTML(v.cliente)}</strong> · Pago: ${escapeHTML(v.metodoPago)}
      </div>
      <ul>${lista}</ul>
      <div style="margin-top:8px">
        <button class="btn-mini" data-ticket="${v.id}">🧾 Ver recibo</button>
      </div>
    `;
    cont.appendChild(card);
  });

  cont.querySelectorAll("[data-ticket]").forEach((b) =>
    b.addEventListener("click", () => {
      const v = ventas.find((x) => x.id === Number(b.dataset.ticket));
      if (v) abrirTicket(v);
    })
  );
}

// ---------- TICKET MODAL ----------
function generarTextoRecibo(v) {
  const lineas = [];
  const sep = "--------------------------------";
  lineas.push(config.negocio.toUpperCase());
  if (config.telefono) lineas.push(config.telefono);
  lineas.push(sep);
  lineas.push(`Recibo #${String(v.id).slice(-6)}`);
  lineas.push(`Fecha: ${v.fechaTexto}`);
  lineas.push(`Cliente: ${v.cliente}`);
  lineas.push(`Pago: ${v.metodoPago}`);
  lineas.push(sep);
  v.items.forEach((it) => {
    lineas.push(`${it.nombre}`);
    lineas.push(`  ${it.cantidad} x ${fmtMoneda(it.precio)} = ${fmtMoneda(it.precio * it.cantidad)}`);
  });
  lineas.push(sep);
  lineas.push(`Subtotal: ${fmtMoneda(v.subtotal || v.total)}`);
  if (v.descuentoMonto > 0) {
    lineas.push(`Descuento (${v.descuentoPct || 0}%): -${fmtMoneda(v.descuentoMonto)}`);
  }
  lineas.push(`TOTAL: ${fmtMoneda(v.total)}`);
  lineas.push(sep);
  lineas.push("¡Gracias por su compra!");
  return lineas.join("\n");
}

function abrirTicket(venta) {
  ultimoTicketTexto = generarTextoRecibo(venta);
  const cont = document.getElementById("ticketImprimible");
  cont.textContent = ultimoTicketTexto;
  document.getElementById("modalTicket").classList.remove("oculto");
}

function cerrarModalTicket() {
  document.getElementById("modalTicket").classList.add("oculto");
}

function copiarTicket() {
  if (!ultimoTicketTexto) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(ultimoTicketTexto).then(() => alert("Recibo copiado al portapapeles."));
  } else {
    const ta = document.createElement("textarea");
    ta.value = ultimoTicketTexto;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    alert("Recibo copiado.");
  }
}

// ---------- REPORTES ----------
function renderReportes() {
  const totalVentas = ventas.length;
  const ingresos = ventas.reduce((acc, v) => acc + v.total, 0);
  const ticketProm = totalVentas ? ingresos / totalVentas : 0;
  const unidades = ventas.reduce(
    (acc, v) => acc + v.items.reduce((s, it) => s + it.cantidad, 0),
    0
  );

  document.getElementById("repTotalVentas").textContent = String(totalVentas);
  document.getElementById("repIngresos").textContent = fmtMoneda(ingresos);
  document.getElementById("repTicket").textContent = fmtMoneda(ticketProm);
  document.getElementById("repUnidades").textContent = String(unidades);

  // Gráfico últimos 7 días
  const dias = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const etiqueta = d.toLocaleDateString("es-ES", { weekday: "short", day: "numeric" });
    dias.push({ iso, etiqueta, total: 0 });
  }

  ventas.forEach((v) => {
    const d = dias.find((x) => x.iso === v.fechaISO);
    if (d) d.total += v.total;
  });

  const max = Math.max(...dias.map((d) => d.total), 1);
  const contGrafico = document.getElementById("graficoDias");
  contGrafico.innerHTML = "";

  dias.forEach((d) => {
    const col = document.createElement("div");
    col.className = "barra-col";
    const pct = Math.round((d.total / max) * 100);
    col.innerHTML = `
      <span class="barra-valor">${d.total > 0 ? fmtMoneda(d.total) : ""}</span>
      <div class="barra" style="height:${Math.max(pct, 4)}%"></div>
      <span>${d.etiqueta}</span>
    `;
    contGrafico.appendChild(col);
  });

  // Ventas por categoría
  const porCat = {};
  const mapaProd = new Map(productos.map((p) => [p.nombre, p.categoria]));
  ventas.forEach((v) => {
    v.items.forEach((it) => {
      const cat = mapaProd.get(it.nombre) || "General";
      porCat[cat] = (porCat[cat] || 0) + it.precio * it.cantidad;
    });
  });

  const cats = Object.entries(porCat).sort((a, b) => b[1] - a[1]);
  const contCat = document.getElementById("listaCategorias");
  contCat.innerHTML = "";
  if (cats.length === 0) {
    contCat.innerHTML = `<p class="vacio">Aún no hay ventas para calcular categorías.</p>`;
  } else {
    cats.forEach(([cat, monto]) => {
      const d = document.createElement("div");
      d.className = "top-item";
      d.innerHTML = `<span>${escapeHTML(cat)}</span><strong>${fmtMoneda(monto)}</strong>`;
      contCat.appendChild(d);
    });
  }
}

// ---------- EXPORTAR CSV ----------
function exportarVentasCSV() {
  if (ventas.length === 0) {
    alert("No hay ventas para exportar.");
    return;
  }

  let csv = "ID,Fecha,Cliente,MetodoPago,Subtotal,Descuento,Total,Productos\n";
  ventas.forEach((v) => {
    const prods = v.items.map((it) => `${it.nombre} x${it.cantidad}`).join(" | ");
    csv += `${v.id},"${v.fechaTexto}","${v.cliente}","${v.metodoPago}",${(v.subtotal || v.total).toFixed(2)},${(v.descuentoMonto || 0).toFixed(2)},${v.total.toFixed(2)},"${prods.replace(/"/g, '""')}"\n`;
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

// ---------- UTILIDADES ----------
function fmtMoneda(n) {
  const sym = config.moneda || "$";
  return sym + Number(n || 0).toFixed(2);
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
