const K_PRODUCTOS = "gestorpro_productos_v1";
const K_VENTAS = "gestorpro_ventas_v1";
const K_CLIENTES = "gestorpro_clientes_v2";
const K_CONFIG = "gestorpro_config_v2";
const K_DEUDAS = "gestorpro_deudas_v3";
const K_GASTOS = "gestorpro_gastos_v3";
const K_TEMA = "gestorpro_tema_v1";
const K_USUARIOS = "gestorpro_usuarios_v4";
const K_SESION = "gestorpro_sesion_v4";
const K_TURNOS = "gestorpro_turnos_v4";

let productos = [];
let ventas = [];
let clientes = [];
let deudas = [];
let gastos = [];
let usuarios = [];
let turnos = [];
let sesion = null;
let turnoActual = null;
let carrito = [];
let config = { negocio: "Mi Negocio", telefono: "", moneda: "$" };
let ultimoTicketTexto = "";
let filtroFiados = "pendientes";
let deferredPrompt = null;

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
const usuariosDemo = [
  { id: 1, nombre: "José (Admin)", rol: "admin", pin: "1234" },
  { id: 2, nombre: "Cajero", rol: "cajero", pin: "0000" }
];

function iniciar() {
  cargarTema();
  cargarDatos();
  registrarSW();
  conectarEventosGlobales();
  // Login: si no hay sesión válida, mostrar pantalla
  const sesGuardada = localStorage.getItem(K_SESION);
  if (sesGuardada) {
    try { sesion = JSON.parse(sesGuardada); } catch { sesion = null; }
  }
  if (!sesion || !usuarios.some(u => u.id === sesion.id)) {
    sesion = null;
    mostrarLogin();
  } else {
    entrarAlSistema();
  }
}

function cargarDatos() {
  try {
    productos = JSON.parse(localStorage.getItem(K_PRODUCTOS)) || [...productosDemo];
    ventas = JSON.parse(localStorage.getItem(K_VENTAS)) || [];
    clientes = JSON.parse(localStorage.getItem(K_CLIENTES)) || [...clientesDemo];
    config = JSON.parse(localStorage.getItem(K_CONFIG)) || { negocio: "Mi Negocio", telefono: "", moneda: "$" };
    deudas = JSON.parse(localStorage.getItem(K_DEUDAS)) || [];
    gastos = JSON.parse(localStorage.getItem(K_GASTOS)) || [];
    usuarios = JSON.parse(localStorage.getItem(K_USUARIOS)) || [...usuariosDemo];
    turnos = JSON.parse(localStorage.getItem(K_TURNOS)) || [];
  } catch {
    productos = [...productosDemo]; ventas = []; clientes = [...clientesDemo];
    config = { negocio: "Mi Negocio", telefono: "", moneda: "$" };
    deudas = []; gastos = []; usuarios = [...usuariosDemo]; turnos = [];
  }
  if (!Array.isArray(productos) || productos.length === 0) productos = [...productosDemo];
  if (!Array.isArray(ventas)) ventas = [];
  if (!Array.isArray(clientes) || clientes.length === 0) clientes = [...clientesDemo];
  if (!Array.isArray(deudas)) deudas = [];
  if (!Array.isArray(gastos)) gastos = [];
  if (!Array.isArray(usuarios) || usuarios.length === 0) usuarios = [...usuariosDemo];
  if (!Array.isArray(turnos)) turnos = [];

  // Migrar deudas antiguas
  deudas.forEach(d => {
    if (!d.abonos) {
      d.abonos = d.abonado > 0 ? [{ id: d.id, monto: d.abonado, fechaTexto: d.fechaTexto || "", usuario: "—" }] : [];
    }
    if (!d.origen) d.origen = d.ventaId ? "venta" : "manual";
  });
  // Migrar ventas
  ventas.forEach(v => {
    if (!v.cliente) v.cliente = "Cliente Ocasional";
    if (!v.metodoPago) v.metodoPago = "Efectivo";
    if (typeof v.descuentoMonto !== "number") v.descuentoMonto = 0;
    if (typeof v.subtotal !== "number") v.subtotal = v.total || 0;
    if (typeof v.cobrado !== "boolean") v.cobrado = v.metodoPago !== "Crédito (Fiado)";
  });

  // Turno abierto: último turno sin cierre
  turnoActual = [...turnos].reverse().find(t => !t.cierre) || null;
  guardarDatos();
  sincronizarFormConfig();
}

function guardarDatos() {
  localStorage.setItem(K_PRODUCTOS, JSON.stringify(productos));
  localStorage.setItem(K_VENTAS, JSON.stringify(ventas));
  localStorage.setItem(K_CLIENTES, JSON.stringify(clientes));
  localStorage.setItem(K_CONFIG, JSON.stringify(config));
  localStorage.setItem(K_DEUDAS, JSON.stringify(deudas));
  localStorage.setItem(K_GASTOS, JSON.stringify(gastos));
  localStorage.setItem(K_USUARIOS, JSON.stringify(usuarios));
  localStorage.setItem(K_TURNOS, JSON.stringify(turnos));
}

function cargarTema() {
  if (localStorage.getItem(K_TEMA) === "oscuro") {
    document.body.classList.add("oscuro");
    const b = document.getElementById("btnTema");
    if (b) b.textContent = "☀️";
  }
}

function sincronizarFormConfig() {
  const n = document.getElementById("cfgNegocio");
  if (!n) return;
  n.value = config.negocio;
  document.getElementById("cfgTelefono").value = config.telefono || "";
  document.getElementById("cfgMoneda").value = config.moneda || "$";
  document.getElementById("subtituloNegocio").textContent = config.negocio || "Ventas e Inventario";
}

// ---------- LOGIN ----------
function mostrarLogin() {
  document.getElementById("pantallaLogin").classList.remove("oculto");
  document.getElementById("appPrincipal").classList.add("oculto");
  const sel = document.getElementById("loginUsuario");
  sel.innerHTML = "";
  usuarios.forEach(u => {
    const opt = document.createElement("option");
    opt.value = u.id;
    opt.textContent = `${u.nombre} (${u.rol})`;
    sel.appendChild(opt);
  });
  document.getElementById("loginPin").value = "";
  document.getElementById("loginError").classList.add("oculto");
}

function intentarLogin() {
  const id = Number(document.getElementById("loginUsuario").value);
  const pin = document.getElementById("loginPin").value;
  const usuario = usuarios.find(u => u.id === id);
  if (!usuario || usuario.pin !== pin) {
    document.getElementById("loginError").classList.remove("oculto");
    return;
  }
  sesion = { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol };
  localStorage.setItem(K_SESION, JSON.stringify(sesion));
  document.getElementById("loginError").classList.add("oculto");
  entrarAlSistema();
}

function entrarAlSistema() {
  document.getElementById("pantallaLogin").classList.add("oculto");
  document.getElementById("appPrincipal").classList.remove("oculto");

  document.getElementById("badgeUsuario").textContent = `👤 ${sesion.nombre.split(" ")[0]} (${sesion.rol})`;

  // Restringir visualmente
  document.body.classList.toggle("es-cajero", sesion.rol !== "admin");

  // Si es cajero, ocultar tabs no permitidas y activar POS
  const tabsPermitidas = sesion.rol === "admin"
    ? ["dashboard", "pos", "inventario", "ventas", "fiados", "clientes", "caja", "reportes"]
    : ["pos", "inventario", "ventas", "fiados", "clientes", "caja"];

  document.querySelectorAll(".tab").forEach(t => {
    t.style.display = tabsPermitidas.includes(t.dataset.vista) ? "" : "none";
  });

  // Activar POS por defecto si es cajero
  const vistaInicial = sesion.rol === "admin" ? "dashboard" : "pos";
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("activo"));
  document.querySelectorAll(".vista").forEach(v => v.classList.remove("activa"));
  document.querySelector(`.tab[data-vista="${vistaInicial}"]`).classList.add("activo");
  document.getElementById("vista-" + vistaInicial).classList.add("activa");

  renderTodo();
}

function logout() {
  if (!confirm("¿Cerrar sesión?")) return;
  sesion = null;
  localStorage.removeItem(K_SESION);
  mostrarLogin();
}

// ---------- SW / Instalar ----------
function registrarSW() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    const btn = document.getElementById("btnInstalar");
    if (btn) btn.classList.remove("oculto");
  });
}

// ---------- Eventos globales ----------
function conectarEventosGlobales() {
  document.getElementById("btnLogin").addEventListener("click", intentarLogin);
  document.getElementById("loginPin").addEventListener("keydown", e => {
    if (e.key === "Enter") intentarLogin();
  });
  document.getElementById("btnLogout").addEventListener("click", logout);

  document.getElementById("btnTema").addEventListener("click", () => {
    document.body.classList.toggle("oscuro");
    const oscuro = document.body.classList.contains("oscuro");
    localStorage.setItem(K_TEMA, oscuro ? "oscuro" : "claro");
    document.getElementById("btnTema").textContent = oscuro ? "☀️" : "🌙";
  });

  document.getElementById("btnInstalar").addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    document.getElementById("btnInstalar").classList.add("oculto");
  });

  document.querySelectorAll(".tab").forEach(t => {
    t.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(x => x.classList.remove("activo"));
      document.querySelectorAll(".vista").forEach(v => v.classList.remove("activa"));
      t.classList.add("activo");
      document.getElementById("vista-" + t.dataset.vista).classList.add("activa");
    });
  });

  document.getElementById("formProducto").addEventListener("submit", guardarProductoForm);
  document.getElementById("btnCancelarProd").addEventListener("click", limpiarFormProducto);
  document.getElementById("formCliente").addEventListener("submit", guardarClienteForm);
  document.getElementById("btnCancelarCli").addEventListener("click", limpiarFormCliente);
  document.getElementById("formConfig").addEventListener("submit", guardarConfig);
  document.getElementById("formGasto").addEventListener("submit", guardarGastoForm);

  document.getElementById("buscarPos").addEventListener("input", renderPosProductos);
  document.getElementById("posDescuento").addEventListener("input", renderCarrito);
  document.getElementById("btnCobrar").addEventListener("click", registrarVenta);

  document.getElementById("btnExportarVentas").addEventListener("click", exportarVentasCSV);
  document.getElementById("btnVaciarVentas").addEventListener("click", () => {
    if (!esAdmin()) return;
    if (confirm("¿Borrar todo el historial de ventas?")) {
      ventas = []; guardarDatos(); renderTodo();
    }
  });

  document.getElementById("btnCerrarTicket").addEventListener("click", () => document.getElementById("modalTicket").classList.add("oculto"));
  document.getElementById("btnCopiarTicket").addEventListener("click", copiarTicket);
  document.getElementById("btnImprimirTicket").addEventListener("click", () => window.print());

  document.getElementById("btnFiltroPendientes").addEventListener("click", () => {
    filtroFiados = "pendientes";
    document.getElementById("btnFiltroPendientes").classList.add("activo-filtro");
    document.getElementById("btnFiltroTodos").classList.remove("activo-filtro");
    renderFiados();
  });
  document.getElementById("btnFiltroTodos").addEventListener("click", () => {
    filtroFiados = "todos";
    document.getElementById("btnFiltroTodos").classList.add("activo-filtro");
    document.getElementById("btnFiltroPendientes").classList.remove("activo-filtro");
    renderFiados();
  });

  document.getElementById("btnNuevaDeuda").addEventListener("click", () => {
    document.getElementById("modalDeuda").classList.remove("oculto");
  });
  document.getElementById("btnCancelarDeuda").addEventListener("click", () => {
    document.getElementById("modalDeuda").classList.add("oculto");
    document.getElementById("formDeudaManual").reset();
  });
  document.getElementById("formDeudaManual").addEventListener("submit", guardarDeudaManual);

  document.getElementById("btnBackup").addEventListener("click", exportarBackup);
  document.getElementById("inputBackup").addEventListener("change", importarBackup);

  // Filtro fechas ventas
  document.getElementById("ventasDesde").addEventListener("change", renderVentas);
  document.getElementById("ventasHasta").addEventListener("change", renderVentas);
  document.getElementById("btnLimpiarFechas").addEventListener("click", () => {
    document.getElementById("ventasDesde").value = "";
    document.getElementById("ventasHasta").value = "";
    renderVentas();
  });

  // Caja
  document.getElementById("formAbrirTurno").addEventListener("submit", e => {
    e.preventDefault();
    const fondo = Number(document.getElementById("fondoInicial").value) || 0;
    abrirTurno(fondo);
  });
  document.getElementById("btnCerrarTurno").addEventListener("click", cerrarTurno);
}

function esAdmin() {
  return sesion && sesion.rol === "admin";
}

// ---------- CAJA / TURNOS ----------
function abrirTurno(fondo) {
  if (turnoActual) {
    alert("Ya hay un turno abierto.");
    return;
  }
  turnoActual = {
    id: Date.now(),
    usuario: sesion.nombre,
    aperturaTexto: new Date().toLocaleString("es-ES"),
    montoInicial: fondo,
    cierre: null
  };
  turnos.push(turnoActual);
  guardarDatos();
  renderCaja();
  renderPosProductos();
}

function ventasDelTurno() {
  if (!turnoActual) return [];
  return ventas.filter(v => v.id >= turnoActual.id);
}

function resumenTurnoActual() {
  const vs = ventasDelTurno();
  const porMetodo = {};
  vs.forEach(v => {
    porMetodo[v.metodoPago] = (porMetodo[v.metodoPago] || 0) + v.total;
  });
  const totalVentas = vs.reduce((s, v) => s + v.total, 0);
  const totalCobrado = vs.filter(v => v.cobrado).reduce((s, v) => s + v.total, 0);
  const totalFiado = vs.filter(v => !v.cobrado).reduce((s, v) => s + v.total, 0);
  return { vs, porMetodo, totalVentas, totalCobrado, totalFiado };
}

function cerrarTurno() {
  if (!turnoActual) return;
  const r = resumenTurnoActual();
  const lineas = [];
  lineas.push("===== CIERRE DE TURNO =====");
  lineas.push(`Usuario: ${turnoActual.usuario}`);
  lineas.push(`Apertura: ${turnoActual.aperturaTexto}`);
  lineas.push(`Cierre:   ${new Date().toLocaleString("es-ES")}`);
  lineas.push(`Fondo inicial: ${fmtMoneda(turnoActual.montoInicial)}`);
  lineas.push(`Número de ventas: ${r.vs.length}`);
  lineas.push("--- Por método de pago ---");
  Object.entries(r.porMetodo).forEach(([m, t]) => lineas.push(`${m}: ${fmtMoneda(t)}`));
  lineas.push("--- Totales ---");
  lineas.push(`Ventas totales: ${fmtMoneda(r.totalVentas)}`);
  lineas.push(`Cobrado: ${fmtMoneda(r.totalCobrado)}`);
  lineas.push(`Fiado (pendiente): ${fmtMoneda(r.totalFiado)}`);
  lineas.push(`Efectivo esperado en caja: ${fmtMoneda(turnoActual.montoInicial + (r.porMetodo["Efectivo"] || 0))}`);

  if (!confirm("¿Cerrar el turno?\n\n" + lineas.join("\n"))) return;

  turnoActual.cierre = new Date().toLocaleString("es-ES");
  turnoActual.resumen = {
    totalVentas: r.totalVentas,
    totalCobrado: r.totalCobrado,
    totalFiado: r.totalFiado,
    porMetodo: r.porMetodo,
    numVentas: r.vs.length,
    efectivoEsperado: turnoActual.montoInicial + (r.porMetodo["Efectivo"] || 0)
  };
  guardarDatos();
  turnoActual = null;
  alert("Turno cerrado. Puedes ver el resumen en Historial de turnos cerrados.");
  renderCaja();
  renderTodo();
}

function renderCaja() {
  const abierta = document.getElementById("bloqueCajaAbierta");
  const turno = document.getElementById("bloqueCajaTurno");
  const titulo = document.getElementById("tituloTurno");
  const info = document.getElementById("infoTurno");
  const formAbrir = document.getElementById("formAbrirTurno");
  const avisoPos = document.getElementById("avisoSinTurno");

  if (turnoActual) {
    titulo.textContent = "Turno abierto";
    info.textContent = `Abierto por ${turnoActual.usuario} · ${turnoActual.aperturaTexto} · Fondo inicial: ${fmtMoneda(turnoActual.montoInicial)}`;
    formAbrir.classList.add("oculto");
    turno.classList.remove("oculto");
    if (avisoPos) avisoPos.classList.add("oculto");
  } else {
    titulo.textContent = "Sin turno abierto";
    info.textContent = "Abre un turno para comenzar a vender.";
    formAbrir.classList.remove("oculto");
    turno.classList.add("oculto");
    if (avisoPos) avisoPos.classList.remove("oculto");
  }

  // Resumen turno en curso
  if (turnoActual) {
    const r = resumenTurnoActual();
    const cont = document.getElementById("resumenTurnoAbierto");
    cont.innerHTML = "";
    const items = [
      ["Ventas registradas", String(r.vs.length)],
      ["Total vendido", fmtMoneda(r.totalVentas)],
      ["Cobrado", fmtMoneda(r.totalCobrado)],
      ["Fiado pendiente", fmtMoneda(r.totalFiado)],
      ...Object.entries(r.porMetodo).map(([m, t]) => [`Pago: ${m}`, fmtMoneda(t)]),
      ["Efectivo esperado en caja", fmtMoneda(turnoActual.montoInicial + (r.porMetodo["Efectivo"] || 0))]
    ];
    items.forEach(([k, v]) => {
      const d = document.createElement("div");
      d.className = "top-item";
      d.innerHTML = `<span>${escapeHTML(k)}</span><strong>${escapeHTML(v)}</strong>`;
      cont.appendChild(d);
    });
  }

  // Historial turnos cerrados
  const hist = document.getElementById("listaTurnosCerrados");
  hist.innerHTML = "";
  const cerrados = turnos.filter(t => t.cierre).reverse();
  if (cerrados.length === 0) {
    hist.innerHTML = `<p class="vacio">Aún no hay turnos cerrados.</p>`;
  } else {
    cerrados.slice(0, 20).forEach(t => {
      const rs = t.resumen || {};
      const card = document.createElement("div");
      card.className = "venta-card";
      card.innerHTML = `
        <div class="venta-card-header">
          <span>${escapeHTML(t.usuario)} · ${escapeHTML(t.aperturaTexto)}</span>
          <strong>${fmtMoneda(rs.totalVentas || 0)}</strong>
        </div>
        <div class="venta-meta">Cierre: ${escapeHTML(t.cierre || "")}</div>
        <div class="venta-meta">
          Ventas: ${rs.numVentas || 0} · Cobrado: ${fmtMoneda(rs.totalCobrado || 0)} · Fiado: ${fmtMoneda(rs.totalFiado || 0)}<br>
          Efectivo esperado: ${fmtMoneda(rs.efectivoEsperado || 0)}
        </div>
      `;
      hist.appendChild(card);
    });
  }
}

// ---------- CONFIG ----------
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
  if (!esAdmin()) return;
  const id = document.getElementById("prodId").value;
  const nombre = document.getElementById("prodNombre").value.trim();
  const categoria = document.getElementById("prodCategoria").value.trim() || "General";
  const precio = Number(document.getElementById("prodPrecio").value);
  const stock = Number(document.getElementById("prodStock").value);
  if (!nombre || isNaN(precio) || precio < 0 || isNaN(stock) || stock < 0) {
    alert("Completa nombre, precio y stock.");
    return;
  }
  if (id) {
    const idx = productos.findIndex(p => p.id === Number(id));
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
  if (!esAdmin()) return;
  const p = productos.find(x => x.id === id);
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
  if (!esAdmin()) return;
  if (!confirm("¿Eliminar este producto?")) return;
  productos = productos.filter(p => p.id !== id);
  carrito = carrito.filter(c => c.productoId !== id);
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
    const idx = clientes.findIndex(c => c.id === Number(id));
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
  if (!esAdmin()) return;
  const c = clientes.find(x => x.id === id);
  if (!c) return;
  document.getElementById("cliId").value = c.id;
  document.getElementById("cliNombre").value = c.nombre;
  document.getElementById("cliTelefono").value = c.telefono || "";
  document.getElementById("cliNotas").value = c.notas || "";
  document.querySelector('.tab[data-vista="clientes"]').click();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function eliminarCliente(id) {
  if (!esAdmin()) return;
  if (!confirm("¿Eliminar este cliente?")) return;
  clientes = clientes.filter(c => c.id !== id);
  guardarDatos();
  renderTodo();
}

// ---------- GASTOS ----------
function guardarGastoForm(e) {
  e.preventDefault();
  const descripcion = document.getElementById("gasDesc").value.trim();
  const categoria = document.getElementById("gasCat").value.trim() || "General";
  const monto = Number(document.getElementById("gasMonto").value);
  if (!descripcion || isNaN(monto) || monto <= 0) return;
  const ahora = new Date();
  gastos.unshift({
    id: Date.now(), descripcion, categoria, monto,
    fechaISO: ahora.toISOString().slice(0, 10),
    fechaTexto: ahora.toLocaleString("es-ES")
  });
  guardarDatos();
  document.getElementById("formGasto").reset();
  renderTodo();
}

function eliminarGasto(id) {
  if (!esAdmin()) return;
  if (!confirm("¿Eliminar este gasto?")) return;
  gastos = gastos.filter(g => g.id !== id);
  guardarDatos();
  renderTodo();
}

// ---------- DEUDA MANUAL ----------
function guardarDeudaManual(e) {
  e.preventDefault();
  const cliente = document.getElementById("dmCliente").value.trim();
  const telefono = document.getElementById("dmTelefono").value.trim();
  const monto = Number(document.getElementById("dmMonto").value);
  const motivo = document.getElementById("dmMotivo").value.trim() || "Deuda manual";
  if (!cliente || isNaN(monto) || monto <= 0) {
    alert("Completa cliente y monto válido.");
    return;
  }
  const ahora = new Date();
  deudas.unshift({
    id: Date.now(),
    ventaId: null,
    cliente,
    telefono,
    total: monto,
    abonado: 0,
    abonos: [],
    origen: "manual",
    motivo,
    fechaISO: ahora.toISOString().slice(0, 10),
    fechaTexto: ahora.toLocaleString("es-ES"),
    items: []
  });
  guardarDatos();
  document.getElementById("formDeudaManual").reset();
  document.getElementById("modalDeuda").classList.add("oculto");
  filtroFiados = "pendientes";
  renderTodo();
}

// ---------- RENDER GENERAL ----------
function renderTodo() {
  if (!sesion) return;
  renderDashboard();
  renderInventario();
  renderPosProductos();
  renderSelectClientes();
  renderCarrito();
  renderVentas();
  renderFiados();
  renderClientes();
  renderCaja();
  renderReportes();
}

function calcularTotalesFinancieros() {
  let cobradoVentas = 0;
  let ventasHoy = 0;
  const hoy = new Date().toISOString().slice(0, 10);
  const conteo = {};

  ventas.forEach(v => {
    if (v.fechaISO === hoy) ventasHoy += v.total;
    if (v.cobrado) cobradoVentas += v.total;
    v.items.forEach(it => { conteo[it.nombre] = (conteo[it.nombre] || 0) + it.cantidad; });
  });

  const abonos = deudas.reduce((acc, d) => acc + (d.abonos || []).reduce((s, a) => s + a.monto, 0), 0);
  const porCobrar = deudas.reduce((acc, d) => {
    const ab = (d.abonos || []).reduce((s, a) => s + a.monto, 0);
    return acc + Math.max(0, d.total - ab);
  }, 0);
  const totalGastos = gastos.reduce((acc, g) => acc + g.monto, 0);
  const ingresosCobrados = cobradoVentas + abonos;
  const gananciaNeta = ingresosCobrados - totalGastos;

  return { ventasHoy, cobradoVentas, abonos, ingresosCobrados, porCobrar, totalGastos, gananciaNeta, conteo };
}

function renderDashboard() {
  const f = calcularTotalesFinancieros();
  const stockBajo = productos.filter(p => p.stock <= 5);
  document.getElementById("kpiVentasHoy").textContent = fmtMoneda(f.ventasHoy);
  document.getElementById("kpiIngresos").textContent = fmtMoneda(f.ingresosCobrados);
  document.getElementById("kpiPorCobrar").textContent = fmtMoneda(f.porCobrar);
  document.getElementById("kpiGanancia").textContent = fmtMoneda(f.gananciaNeta);

  const alertas = document.getElementById("listaAlertas");
  alertas.innerHTML = "";
  if (stockBajo.length === 0) {
    alertas.innerHTML = `<p class="vacio">Todo el inventario está por encima del mínimo.</p>`;
  } else {
    stockBajo.forEach(p => {
      const d = document.createElement("div");
      d.className = "alerta-item";
      d.innerHTML = `<span>${escapeHTML(p.nombre)}</span><span class="badge-bajo">Stock: ${p.stock}</span>`;
      alertas.appendChild(d);
    });
  }

  const top = Object.entries(f.conteo).sort((a, b) => b[1] - a[1]).slice(0, 5);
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
  productos.forEach(p => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHTML(p.nombre)}</td>
      <td>${escapeHTML(p.categoria)}</td>
      <td>${fmtMoneda(p.precio)}</td>
      <td>${p.stock}</td>
      <td class="solo-admin">
        <button class="btn-mini" data-editar="${p.id}">✏️</button>
        <button class="btn-mini danger" data-eliminar="${p.id}">🗑️</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
  tbody.querySelectorAll("[data-editar]").forEach(b => b.addEventListener("click", () => editarProducto(Number(b.dataset.editar))));
  tbody.querySelectorAll("[data-eliminar]").forEach(b => b.addEventListener("click", () => eliminarProducto(Number(b.dataset.eliminar))));
}

function renderClientes() {
  const tbody = document.getElementById("tablaClientes");
  tbody.innerHTML = "";
  if (clientes.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="vacio">No hay clientes registrados.</td></tr>`;
    return;
  }
  clientes.forEach(c => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHTML(c.nombre)}</td>
      <td>${escapeHTML(c.telefono || "—")}</td>
      <td>${escapeHTML(c.notas || "—")}</td>
      <td class="solo-admin">
        <button class="btn-mini" data-editar-cli="${c.id}">✏️</button>
        <button class="btn-mini danger" data-eliminar-cli="${c.id}">🗑️</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
  tbody.querySelectorAll("[data-editar-cli]").forEach(b => b.addEventListener("click", () => editarCliente(Number(b.dataset.editarCli))));
  tbody.querySelectorAll("[data-eliminar-cli]").forEach(b => b.addEventListener("click", () => eliminarCliente(Number(b.dataset.eliminarCli))));
}

function renderSelectClientes() {
  const sel = document.getElementById("posCliente");
  if (!sel) return;
  const valorActual = sel.value;
  sel.innerHTML = "";
  clientes.forEach(c => {
    const opt = document.createElement("option");
    opt.value = c.nombre;
    opt.textContent = c.nombre + (c.telefono ? ` (${c.telefono})` : "");
    sel.appendChild(opt);
  });
  if (valorActual && [...sel.options].some(o => o.value === valorActual)) sel.value = valorActual;
}

function renderPosProductos() {
  const cont = document.getElementById("listaPosProductos");
  const filtro = (document.getElementById("buscarPos").value || "").toLowerCase().trim();
  cont.innerHTML = "";
  const filtrados = productos.filter(p => (p.nombre + " " + p.categoria).toLowerCase().includes(filtro));
  if (filtrados.length === 0) {
    cont.innerHTML = `<p class="vacio">Sin resultados.</p>`;
    return;
  }
  filtrados.forEach(p => {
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
  const prod = productos.find(p => p.id === productoId);
  if (!prod || prod.stock <= 0) return;
  const existente = carrito.find(c => c.productoId === productoId);
  const cantidadActual = existente ? existente.cantidad : 0;
  if (cantidadActual >= prod.stock) { alert("No hay más stock."); return; }
  if (existente) existente.cantidad++;
  else carrito.push({ productoId: prod.id, nombre: prod.nombre, precio: prod.precio, cantidad: 1 });
  renderCarrito();
}

function cambiarCantidadCarrito(productoId, delta) {
  const item = carrito.find(c => c.productoId === productoId);
  const prod = productos.find(p => p.id === productoId);
  if (!item || !prod) return;
  const nueva = item.cantidad + delta;
  if (nueva <= 0) carrito = carrito.filter(c => c.productoId !== productoId);
  else if (nueva > prod.stock) { alert("No hay más stock."); return; }
  else item.cantidad = nueva;
  renderCarrito();
}

function renderCarrito() {
  const cont = document.getElementById("carritoItems");
  cont.innerHTML = "";
  if (carrito.length === 0) {
    cont.innerHTML = `<p class="vacio">El carrito está vacío.</p>`;
  } else {
    carrito.forEach(it => {
      const div = document.createElement("div");
      div.className = "carrito-item";
      div.innerHTML = `
        <div class="carrito-item-info">
          <strong>${escapeHTML(it.nombre)}</strong><br>
          <span>${fmtMoneda(it.precio)} x ${it.cantidad} = <strong>${fmtMoneda(it.precio * it.cantidad)}</strong></span>
        </div>
        <div class="carrito-item-controles">
          <button type="button" class="btn-qty" data-menos="${it.productoId}">−</button>
          <span>${it.cantidad}</span>
          <button type="button" class="btn-qty" data-mas="${it.productoId}">+</button>
          <button type="button" class="btn-del" data-del="${it.productoId}">✕</button>
        </div>
      `;
      cont.appendChild(div);
    });
  }
  cont.querySelectorAll("[data-menos]").forEach(b => b.addEventListener("click", () => cambiarCantidadCarrito(Number(b.dataset.menos), -1)));
  cont.querySelectorAll("[data-mas]").forEach(b => b.addEventListener("click", () => cambiarCantidadCarrito(Number(b.dataset.mas), 1)));
  cont.querySelectorAll("[data-del]").forEach(b => b.addEventListener("click", () => {
    carrito = carrito.filter(c => c.productoId !== Number(b.dataset.del));
    renderCarrito();
  }));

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
  if (!turnoActual) {
    alert("No hay turno abierto. Ve a Caja para iniciar uno.");
    return;
  }
  if (carrito.length === 0) { alert("Agrega productos al carrito primero."); return; }
  for (const it of carrito) {
    const p = productos.find(x => x.id === it.productoId);
    if (!p || p.stock < it.cantidad) { alert(`No hay stock suficiente de ${it.nombre}.`); return; }
  }
  const subtotal = carrito.reduce((acc, it) => acc + it.precio * it.cantidad, 0);
  let descPct = Number(document.getElementById("posDescuento").value);
  if (isNaN(descPct) || descPct < 0) descPct = 0;
  if (descPct > 100) descPct = 100;
  const descMonto = subtotal * (descPct / 100);
  const total = subtotal - descMonto;

  carrito.forEach(it => {
    const p = productos.find(x => x.id === it.productoId);
    p.stock -= it.cantidad;
  });

  const ahora = new Date();
  const metodoPago = document.getElementById("posMetodo").value;
  const clienteNombre = document.getElementById("posCliente").value || "Cliente Ocasional";
  const esFiado = metodoPago === "Crédito (Fiado)";

  const venta = {
    id: Date.now(),
    fechaISO: ahora.toISOString().slice(0, 10),
    fechaTexto: ahora.toLocaleString("es-ES"),
    cliente: clienteNombre,
    metodoPago,
    descuentoPct: descPct,
    descuentoMonto: descMonto,
    subtotal, total,
    cobrado: !esFiado,
    atendio: sesion.nombre,
    items: carrito.map(it => ({ ...it }))
  };
  ventas.unshift(venta);

  if (esFiado) {
    const cli = clientes.find(c => c.nombre === clienteNombre);
    deudas.unshift({
      id: Date.now() + 7,
      ventaId: venta.id,
      cliente: clienteNombre,
      telefono: cli ? cli.telefono : "",
      total,
      abonado: 0,
      abonos: [],
      origen: "venta",
      fechaISO: venta.fechaISO,
      fechaTexto: venta.fechaTexto,
      items: venta.items
    });
  }

  carrito = [];
  document.getElementById("posDescuento").value = 0;
  guardarDatos();
  renderTodo();
  abrirTicket(venta);
}

function renderVentas() {
  const cont = document.getElementById("listaVentas");
  cont.innerHTML = "";
  const desde = document.getElementById("ventasDesde").value;
  const hasta = document.getElementById("ventasHasta").value;

  let lista = ventas;
  if (desde) lista = lista.filter(v => v.fechaISO >= desde);
  if (hasta) lista = lista.filter(v => v.fechaISO <= hasta);

  if (lista.length === 0) {
    cont.innerHTML = `<p class="vacio">No hay ventas en este rango.</p>`;
    return;
  }

  lista.forEach(v => {
    const card = document.createElement("div");
    card.className = "venta-card";
    const items = v.items.map(it => `<li>${escapeHTML(it.nombre)} x${it.cantidad} — ${fmtMoneda(it.precio * it.cantidad)}</li>`).join("");
    const estado = v.cobrado ? `<span class="badge-pagado">Cobrado</span>` : `<span class="badge-pendiente">Fiado</span>`;
    card.innerHTML = `
      <div class="venta-card-header">
        <span>Venta #${String(v.id).slice(-5)} ${estado}</span>
        <strong>${fmtMoneda(v.total)}</strong>
      </div>
      <div class="venta-meta">
        ${escapeHTML(v.fechaTexto)} · Cliente: <strong>${escapeHTML(v.cliente)}</strong> · Pago: ${escapeHTML(v.metodoPago)}${v.atendio ? ` · Atendió: ${escapeHTML(v.atendio)}` : ""}
      </div>
      <ul>${items}</ul>
      <div style="margin-top:8px">
        <button class="btn-mini" data-ticket="${v.id}">🧾 Ver recibo</button>
      </div>
    `;
    cont.appendChild(card);
  });

  cont.querySelectorAll("[data-ticket]").forEach(b => b.addEventListener("click", () => {
    const v = ventas.find(x => x.id === Number(b.dataset.ticket));
    if (v) abrirTicket(v);
  }));
}

function renderFiados() {
  const cont = document.getElementById("listaFiados");
  cont.innerHTML = "";
  const lista = filtroFiados === "pendientes"
    ? deudas.filter(d => (d.total - (d.abonos || []).reduce((s, a) => s + a.monto, 0)) > 0)
    : deudas;

  if (lista.length === 0) {
    cont.innerHTML = `<p class="vacio">No hay cuentas por cobrar en esta vista.</p>`;
    return;
  }

  lista.forEach(d => {
    const abonado = (d.abonos || []).reduce((s, a) => s + a.monto, 0);
    const saldo = Math.max(0, d.total - abonado);
    const pagado = saldo <= 0;
    const esManual = d.origen === "manual";
    const card = document.createElement("div");
    card.className = "venta-card";
    const badgeOrigen = esManual ? `<span class="badge-manual">Manual</span>` : "";
    card.innerHTML = `
      <div class="venta-card-header">
        <span>${escapeHTML(d.cliente)} ${pagado ? '<span class="badge-pagado">Pagado</span>' : '<span class="badge-pendiente">Pendiente</span>'} ${badgeOrigen}</span>
        <strong>${fmtMoneda(saldo)}</strong>
      </div>
      <div class="venta-meta">
        ${escapeHTML(d.fechaTexto)} · Total: ${fmtMoneda(d.total)} · Abonado: ${fmtMoneda(abonado)}
        ${d.telefono ? ` · Tel: ${escapeHTML(d.telefono)}` : ""}
        ${esManual && d.motivo ? ` · Motivo: ${escapeHTML(d.motivo)}` : ""}
      </div>
      ${!pagado ? `
        <div style="margin-top:8px; display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <input type="number" min="0.01" step="0.01" max="${saldo}" placeholder="Abono" id="abono-${d.id}" style="padding:6px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);max-width:120px">
          <button class="btn-mini" data-abonar="${d.id}">💵 Registrar abono</button>
        </div>
      ` : ""}
    `;
    cont.appendChild(card);
  });

  cont.querySelectorAll("[data-abonar]").forEach(b => {
    b.addEventListener("click", () => {
      const id = Number(b.dataset.abonar);
      const d = deudas.find(x => x.id === id);
      if (!d) return;
      const input = document.getElementById("abono-" + id);
      const monto = Number(input.value);
      const abonado = (d.abonos || []).reduce((s, a) => s + a.monto, 0);
      const saldo = d.total - abonado;
      if (isNaN(monto) || monto <= 0) { alert("Monto inválido."); return; }
      if (monto > saldo) { alert("El abono no puede ser mayor al saldo."); return; }
      d.abonos.push({ id: Date.now(), monto, fechaTexto: new Date().toLocaleString("es-ES"), usuario: sesion ? sesion.nombre : "—" });
      d.abonado = (d.abonado || 0) + monto;
      guardarDatos();
      renderTodo();
      alert("Abono registrado: " + fmtMoneda(monto));
    });
  });
}

// ---------- TICKET ----------
function generarTextoRecibo(v) {
  const lineas = [];
  const sep = "--------------------------------";
  lineas.push(config.negocio.toUpperCase());
  if (config.telefono) lineas.push(config.telefono);
  lineas.push(sep);
  lineas.push(`Recibo #${String(v.id).slice(-6)}`);
  lineas.push(`Fecha: ${v.fechaTexto}`);
  lineas.push(`Cliente: ${v.cliente}`);
  lineas.push(`Pago: ${v.metodoPago}${v.cobrado === false ? " (PENDIENTE)" : ""}`);
  if (v.atendio) lineas.push(`Atendió: ${v.atendio}`);
  lineas.push(sep);
  v.items.forEach(it => {
    lineas.push(it.nombre);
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
  document.getElementById("ticketImprimible").textContent = ultimoTicketTexto;
  document.getElementById("modalTicket").classList.remove("oculto");
}

function copiarTicket() {
  if (!ultimoTicketTexto) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(ultimoTicketTexto).then(() => alert("Recibo copiado."));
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
  const f = calcularTotalesFinancieros();
  document.getElementById("repTotalVentas").textContent = String(ventas.length);
  document.getElementById("repIngresos").textContent = fmtMoneda(f.ingresosCobrados);
  document.getElementById("repGastos").textContent = fmtMoneda(f.totalGastos);
  document.getElementById("repGanancia").textContent = fmtMoneda(f.gananciaNeta);

  const contGastos = document.getElementById("listaGastos");
  contGastos.innerHTML = "";
  if (gastos.length === 0) {
    contGastos.innerHTML = `<p class="vacio">No hay gastos registrados.</p>`;
  } else {
    gastos.slice(0, 10).forEach(g => {
      const d = document.createElement("div");
      d.className = "top-item";
      d.innerHTML = `
        <span>${escapeHTML(g.descripcion)} <small style="color:var(--muted)">(${escapeHTML(g.categoria)})</small></span>
        <span>
          <strong>${fmtMoneda(g.monto)}</strong>
          <button class="btn-mini danger" data-del-gasto="${g.id}">✕</button>
        </span>
      `;
      contGastos.appendChild(d);
    });
    contGastos.querySelectorAll("[data-del-gasto]").forEach(b => b.addEventListener("click", () => eliminarGasto(Number(b.dataset.delGasto))));
  }

  const dias = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const etiqueta = d.toLocaleDateString("es-ES", { weekday: "short", day: "numeric" });
    dias.push({ iso, etiqueta, total: 0 });
  }
  ventas.forEach(v => {
    const d = dias.find(x => x.iso === v.fechaISO);
    if (d) d.total += v.total;
  });
  const max = Math.max(...dias.map(d => d.total), 1);
  const contGrafico = document.getElementById("graficoDias");
  contGrafico.innerHTML = "";
  dias.forEach(d => {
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

  const porCat = {};
  const mapaProd = new Map(productos.map(p => [p.nombre, p.categoria]));
  ventas.forEach(v => {
    v.items.forEach(it => {
      const cat = mapaProd.get(it.nombre) || "General";
      porCat[cat] = (porCat[cat] || 0) + it.precio * it.cantidad;
    });
  });
  const cats = Object.entries(porCat).sort((a, b) => b[1] - a[1]);
  const contCat = document.getElementById("listaCategorias");
  contCat.innerHTML = "";
  if (cats.length === 0) {
    contCat.innerHTML = `<p class="vacio">Aún no hay ventas.</p>`;
  } else {
    cats.forEach(([cat, monto]) => {
      const d = document.createElement("div");
      d.className = "top-item";
      d.innerHTML = `<span>${escapeHTML(cat)}</span><strong>${fmtMoneda(monto)}</strong>`;
      contCat.appendChild(d);
    });
  }
}

// ---------- EXPORTAR / BACKUP ----------
function exportarVentasCSV() {
  if (ventas.length === 0) { alert("No hay ventas para exportar."); return; }
  let csv = "ID,Fecha,Cliente,MetodoPago,Estado,Atendio,Subtotal,Descuento,Total,Productos\n";
  ventas.forEach(v => {
    const prods = v.items.map(it => `${it.nombre} x${it.cantidad}`).join(" | ");
    const estado = v.cobrado ? "Cobrado" : "Fiado/Pendiente";
    csv += `${v.id},"${v.fechaTexto}","${v.cliente}","${v.metodoPago}","${estado}","${v.atendio || ""}",${(v.subtotal || v.total).toFixed(2)},${(v.descuentoMonto || 0).toFixed(2)},${v.total.toFixed(2)},"${prods.replace(/"/g, '""')}"\n`;
  });
  descargarArchivo("\uFEFF" + csv, "ventas-gestorpro.csv", "text/csv;charset=utf-8;");
}

function exportarBackup() {
  const data = { productos, ventas, clientes, config, deudas, gastos, usuarios, turnos };
  descargarArchivo(JSON.stringify(data, null, 2), "gestorpro-backup.json", "application/json");
}

function importarBackup(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!confirm("¿Reemplazar los datos actuales con los del backup?")) return;
      productos = Array.isArray(data.productos) ? data.productos : productos;
      ventas = Array.isArray(data.ventas) ? data.ventas : ventas;
      clientes = Array.isArray(data.clientes) ? data.clientes : clientes;
      config = data.config && typeof data.config === "object" ? data.config : config;
      deudas = Array.isArray(data.deudas) ? data.deudas : deudas;
      gastos = Array.isArray(data.gastos) ? data.gastos : gastos;
      usuarios = Array.isArray(data.usuarios) && data.usuarios.length ? data.usuarios : usuarios;
      turnos = Array.isArray(data.turnos) ? data.turnos : turnos;
      deudas.forEach(d => { if (!d.abonos) d.abonos = []; });
      turnoActual = [...turnos].reverse().find(t => !t.cierre) || null;
      guardarDatos();
      sincronizarFormConfig();
      renderTodo();
      alert("Backup restaurado.");
    } catch {
      alert("Archivo inválido.");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
}

function descargarArchivo(contenido, nombre, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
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
  return String(str == null ? "" : str).replace(/[&<>"']/g, s => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[s]));
}

iniciar();
