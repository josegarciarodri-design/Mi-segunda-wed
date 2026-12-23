const CLAVE_PARTIDOS = "ligaBaseMayabeque_partidos";
const CLAVE_TEMA = "ligaBaseMayabeque_tema";

const partidosEjemplo = [
  { id: 1, deporte: "futbol", local: "Nueva Paz FC", visitante: "Los Palos Juvenil",
    marcadorLocal: 2, marcadorVisitante: 1, sede: "Estadio Municipal de Nueva Paz", fecha: "12 oct" },
  { id: 2, deporte: "beisbol", local: "Piratas de Los Palos", visitante: "Halcones de Nueva Paz",
    marcadorLocal: 5, marcadorVisitante: 3, sede: "Diamante de Los Palos", fecha: "13 oct" },
  { id: 3, deporte: "futbol", local: "Alianza Madruga", visitante: "Nueva Paz FC",
    marcadorLocal: 0, marcadorVisitante: 0, sede: "Campo de Madruga", fecha: "19 oct" },
  { id: 4, deporte: "beisbol", local: "Halcones de Nueva Paz", visitante: "Vegueros de Güines",
    marcadorLocal: 7, marcadorVisitante: 4, sede: "Diamante de Nueva Paz", fecha: "20 oct" }
];

let partidos = [];
let filtroDeporte = "todos";
let textoBusqueda = "";
let editandoId = null;

// ---- Jugadores deterministas por equipo ----
const nombresJugadores = [
  "Carlos Pérez", "Luis Martínez", "Miguel Díaz", "Andrés Torres",
  "Rafael González", "Yuniel Castro", "Dariel Rodríguez", "Yoel Sánchez",
  "Kevin Ramírez", "Adrián López", "Alberto Cruz", "Ernesto Vega",
  "Javier Morales", "Yasmani Ruiz", "Orlando Pérez", "Fidel Hernández",
  "Daniel Ortiz", "Pablo Gómez", "Sergio Jiménez", "Armando Reyes",
  "Tony Valdés", "Marcos Linares", "Rubén Castañeda", "Alexis Morejón"
];

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function getJugadoresEquipo(equipo) {
  const base = hashString(equipo);
  const jugadores = [];
  for (let i = 0; i < 4; i++) {
    const idx = (base + i * 5) % nombresJugadores.length;
    jugadores.push(nombresJugadores[idx]);
  }
  return jugadores;
}

function seedRandom(seed) {
  const x = Math.sin(seed * 9999) * 10000;
  return x - Math.floor(x);
}

function elegirJugador(equipo, seed) {
  const jugadores = getJugadoresEquipo(equipo);
  const idx = Math.floor(seedRandom(seed) * jugadores.length);
  return jugadores[idx];
}

// ---- Persistencia ----
function iniciar() {
  cargarTema();
  cargarPartidos();
  conectarEventos();
  actualizarEstadoFormulario();
  renderizar();
}

function cargarPartidos() {
  const guardados = localStorage.getItem(CLAVE_PARTIDOS);
  if (guardados) {
    try {
      partidos = JSON.parse(guardados);
      if (!Array.isArray(partidos)) partidos = [...partidosEjemplo];
    } catch (e) {
      partidos = [...partidosEjemplo];
    }
  } else {
    partidos = [...partidosEjemplo];
    guardarPartidos();
  }
}

function guardarPartidos() {
  localStorage.setItem(CLAVE_PARTIDOS, JSON.stringify(partidos));
}

function cargarTema() {
  const tema = localStorage.getItem(CLAVE_TEMA);
  if (tema === "oscuro") {
    document.body.classList.add("oscuro");
    document.getElementById("btnTema").innerText = "☀️";
  }
}

// ---- Eventos ----
function conectarEventos() {
  document.getElementById("btnTema").addEventListener("click", () => {
    document.body.classList.toggle("oscuro");
    const esOscuro = document.body.classList.contains("oscuro");
    localStorage.setItem(CLAVE_TEMA, esOscuro ? "oscuro" : "claro");
    document.getElementById("btnTema").innerText = esOscuro ? "☀️" : "🌙";
  });

  document.querySelectorAll(".filtro").forEach((boton) => {
    boton.addEventListener("click", () => {
      document.querySelectorAll(".filtro").forEach((b) => b.classList.remove("activo"));
      boton.classList.add("activo");
      filtroDeporte = boton.dataset.deporte;
      renderizarPartidos();
    });
  });

  document.getElementById("buscador").addEventListener("input", (e) => {
    textoBusqueda = e.target.value.toLowerCase().trim();
    renderizarPartidos();
  });

  document.getElementById("formPartido").addEventListener("submit", manejarSubmit);
  document.getElementById("btnCancelar").addEventListener("click", cancelarEdicion);

  document.getElementById("btnReset").addEventListener("click", () => {
    if (confirm("¿Seguro que quieres borrar los partidos guardados y volver a los ejemplos?")) {
      localStorage.removeItem(CLAVE_PARTIDOS);
      partidos = [...partidosEjemplo];
      guardarPartidos();
      cancelarEdicion();
      renderizar();
    }
  });
}

function manejarSubmit(e) {
  e.preventDefault();

  const datos = {
    deporte: document.getElementById("deporte").value,
    local: document.getElementById("local").value.trim(),
    visitante: document.getElementById("visitante").value.trim(),
    marcadorLocal: Number(document.getElementById("marcadorLocal").value),
    marcadorVisitante: Number(document.getElementById("marcadorVisitante").value),
    sede: document.getElementById("sede").value.trim()
  };

  if (datos.local.toLowerCase() === datos.visitante.toLowerCase()) {
    alert("El equipo local y el visitante no pueden tener el mismo nombre.");
    return;
  }

  if (editandoId !== null) {
    const idx = partidos.findIndex((p) => p.id === editandoId);
    if (idx !== -1) {
      partidos[idx] = { ...partidos[idx], ...datos };
    }
    editandoId = null;
  } else {
    partidos.unshift({
      id: Date.now(),
      fecha: "Hoy",
      ...datos
    });
  }

  guardarPartidos();

  // Si el filtro actual no incluye el deporte editado, lo reseteamos a "todos"
  if (filtroDeporte !== "todos" && filtroDeporte !== datos.deporte) {
    filtroDeporte = "todos";
    document.querySelectorAll(".filtro").forEach((b) => b.classList.remove("activo"));
    document.querySelector('.filtro[data-deporte="todos"]').classList.add("activo");
  }

  limpiarFormulario();
  actualizarEstadoFormulario();
  renderizar();
}

function limpiarFormulario() {
  document.getElementById("formPartido").reset();
  document.getElementById("marcadorLocal").value = 0;
  document.getElementById("marcadorVisitante").value = 0;
}

function cancelarEdicion() {
  editandoId = null;
  limpiarFormulario();
  actualizarEstadoFormulario();
}

function actualizarEstadoFormulario() {
  const form = document.getElementById("formPartido");
  const btnSubmit = form.querySelector(".btn-primario");
  const indicador = document.getElementById("indicadorEdicion");
  const tituloForm = document.getElementById("tituloForm");

  if (editandoId !== null) {
    form.classList.add("editando");
    btnSubmit.textContent = "Actualizar partido";
    indicador.classList.remove("oculto");
    tituloForm.textContent = "✏️ Editar partido";
  } else {
    form.classList.remove("editando");
    btnSubmit.textContent = "Guardar partido";
    indicador.classList.add("oculto");
    tituloForm.textContent = "➕ Registrar nuevo partido";
  }
}

function editarPartido(id) {
  const p = partidos.find((x) => x.id === id);
  if (!p) return;
  editandoId = id;

  document.getElementById("deporte").value = p.deporte;
  document.getElementById("local").value = p.local;
  document.getElementById("visitante").value = p.visitante;
  document.getElementById("marcadorLocal").value = p.marcadorLocal;
  document.getElementById("marcadorVisitante").value = p.marcadorVisitante;
  document.getElementById("sede").value = p.sede;

  actualizarEstadoFormulario();
  document.getElementById("formPartido").scrollIntoView({ behavior: "smooth", block: "start" });
}

function eliminarPartido(id) {
  if (!confirm("¿Eliminar este partido? Esta acción no se puede deshacer.")) return;
  partidos = partidos.filter((p) => p.id !== id);
  guardarPartidos();
  if (editandoId === id) {
    cancelarEdicion();
  }
  renderizar();
}

// ---- Render ----
function renderizar() {
  renderizarPartidos();
  renderizarTablasPosiciones();
  renderizarLideres();
  renderizarEstadisticas();
}

function renderizarPartidos() {
  const contenedor = document.getElementById("listaPartidos");
  const vacio = document.getElementById("sinResultados");
  contenedor.innerHTML = "";

  const filtrados = partidos.filter((p) => {
    const coincideDeporte = filtroDeporte === "todos" || p.deporte === filtroDeporte;
    const texto = `${p.local} ${p.visitante} ${p.sede}`.toLowerCase();
    return coincideDeporte && texto.includes(textoBusqueda);
  });

  vacio.classList.toggle("oculto", filtrados.length > 0);

  filtrados.forEach((p) => {
    const icono = p.deporte === "futbol" ? "⚽" : "⚾";
    const card = document.createElement("article");
    card.className = "partido-card";
    card.innerHTML = `
      <div class="partido-top">
        <span>${icono} ${p.deporte.toUpperCase()}</span>
        <span>${p.fecha}</span>
      </div>
      <div class="partido-marcador">
        <span class="equipo-nombre">${p.local}</span>
        <span class="goles">${p.marcadorLocal} - ${p.marcadorVisitante}</span>
        <span class="equipo-nombre der">${p.visitante}</span>
      </div>
      <div class="partido-sede">📍 ${p.sede}</div>
      <div class="partido-acciones">
        <button class="btn-mini editar" data-accion="editar" data-id="${p.id}">✏️ Editar</button>
        <button class="btn-mini eliminar" data-accion="eliminar" data-id="${p.id}">🗑️ Eliminar</button>
      </div>
    `;
    contenedor.appendChild(card);
  });

  contenedor.querySelectorAll('[data-accion="editar"]').forEach((b) => {
    b.addEventListener("click", () => editarPartido(Number(b.dataset.id)));
  });
  contenedor.querySelectorAll('[data-accion="eliminar"]').forEach((b) => {
    b.addEventListener("click", () => eliminarPartido(Number(b.dataset.id)));
  });
}

function calcularTablaPosiciones(deporte) {
  const equipos = {};
  const asegurar = (nombre) => {
    if (!equipos[nombre]) {
      equipos[nombre] = { nombre, pj: 0, pg: 0, pe: 0, pp: 0, pts: 0 };
    }
  };

  partidos.filter((p) => p.deporte === deporte).forEach((p) => {
    asegurar(p.local);
    asegurar(p.visitante);
    const l = equipos[p.local];
    const v = equipos[p.visitante];
    l.pj++; v.pj++;
    if (p.marcadorLocal > p.marcadorVisitante) {
      l.pg++; v.pp++; l.pts += 3;
    } else if (p.marcadorLocal < p.marcadorVisitante) {
      v.pg++; l.pp++; v.pts += 3;
    } else {
      l.pe++; v.pe++; l.pts += 1; v.pts += 1;
    }
  });

  return Object.values(equipos).sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.pg !== a.pg) return b.pg - a.pg;
    return a.nombre.localeCompare(b.nombre);
  });
}

function pintarTablaPosiciones(tbodyId, deporte) {
  const cuerpo = document.getElementById(tbodyId);
  cuerpo.innerHTML = "";
  const ordenados = calcularTablaPosiciones(deporte);

  if (ordenados.length === 0) {
    cuerpo.innerHTML = `<tr><td colspan="7" class="vacio">Aún no hay partidos de ${deporte}.</td></tr>`;
    return;
  }

  ordenados.forEach((eq, i) => {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${i + 1}</td>
      <td>${eq.nombre}</td>
      <td>${eq.pj}</td>
      <td>${eq.pg}</td>
      <td>${eq.pe}</td>
      <td>${eq.pp}</td>
      <td><strong>${eq.pts}</strong></td>
    `;
    cuerpo.appendChild(fila);
  });
}

function renderizarTablasPosiciones() {
  pintarTablaPosiciones("cuerpoTablaFutbol", "futbol");
  pintarTablaPosiciones("cuerpoTablaBeisbol", "beisbol");
}

function calcularGoleadores() {
  const stats = {};
  const sumar = (nombre, equipo) => {
    const key = `${nombre}__${equipo}`;
    if (!stats[key]) stats[key] = { nombre, equipo, goles: 0 };
    stats[key].goles++;
  };

  partidos.filter((p) => p.deporte === "futbol").forEach((p) => {
    for (let i = 0; i < p.marcadorLocal; i++) {
      sumar(elegirJugador(p.local, p.id * 1000 + i), p.local);
    }
    for (let i = 0; i < p.marcadorVisitante; i++) {
      sumar(elegirJugador(p.visitante, p.id * 1000 + 500 + i), p.visitante);
    }
  });

  return Object.values(stats)
    .sort((a, b) => b.goles - a.goles || a.nombre.localeCompare(b.nombre))
    .slice(0, 10);
}

function calcularJonroneros() {
  const stats = {};
  const sumar = (nombre, equipo) => {
    const key = `${nombre}__${equipo}`;
    if (!stats[key]) stats[key] = { nombre, equipo, jonrones: 0 };
    stats[key].jonrones++;
  };

  partidos.filter((p) => p.deporte === "beisbol").forEach((p) => {
    if (p.marcadorLocal > 0) {
      sumar(elegirJugador(p.local, p.id * 1000 + 900), p.local);
      for (let i = 1; i < p.marcadorLocal; i++) {
        if (seedRandom(p.id * 1000 + 1000 + i) > 0.7) {
          sumar(elegirJugador(p.local, p.id * 1000 + 1500 + i), p.local);
        }
      }
    }
    if (p.marcadorVisitante > 0) {
      sumar(elegirJugador(p.visitante, p.id * 1000 + 950), p.visitante);
      for (let i = 1; i < p.marcadorVisitante; i++) {
        if (seedRandom(p.id * 1000 + 1050 + i) > 0.7) {
          sumar(elegirJugador(p.visitante, p.id * 1000 + 1550 + i), p.visitante);
        }
      }
    }
  });

  return Object.values(stats)
    .sort((a, b) => b.jonrones - a.jonrones || a.nombre.localeCompare(b.nombre))
    .slice(0, 10);
}

function renderizarLideres() {
  const goleadores = calcularGoleadores();
  const jonroneros = calcularJonroneros();

  const cg = document.getElementById("cuerpoGoleadores");
  cg.innerHTML = "";
  if (goleadores.length === 0) {
    cg.innerHTML = `<tr><td colspan="4" class="vacio">Registra un partido de fútbol.</td></tr>`;
  } else {
    goleadores.forEach((j, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${i + 1}</td><td>${j.nombre}</td><td>${j.equipo}</td><td><strong>${j.goles}</strong></td>`;
      cg.appendChild(tr);
    });
  }

  const cj = document.getElementById("cuerpoJonroneros");
  cj.innerHTML = "";
  if (jonroneros.length === 0) {
    cj.innerHTML = `<tr><td colspan="4" class="vacio">Registra un partido de béisbol.</td></tr>`;
  } else {
    jonroneros.forEach((j, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${i + 1}</td><td>${j.nombre}</td><td>${j.equipo}</td><td><strong>${j.jonrones}</strong></td>`;
      cj.appendChild(tr);
    });
  }
}

function renderizarEstadisticas() {
  document.getElementById("statPartidos").innerText = partidos.length;
  const equiposUnicos = new Set();
  let total = 0;
  partidos.forEach((p) => {
    equiposUnicos.add(p.local);
    equiposUnicos.add(p.visitante);
    total += p.marcadorLocal + p.marcadorVisitante;
  });
  document.getElementById("statEquipos").innerText = equiposUnicos.size;
  document.getElementById("statPuntos").innerText = total;
}

// ---- Exportar CSV ----
function exportarTabla(tipo) {
  let csv = "";
  let nombreArchivo = "datos.csv";

  if (tipo === "futbol" || tipo === "beisbol") {
    const tabla = calcularTablaPosiciones(tipo);
    csv = "Pos,Equipo,PJ,PG,PE,PP,PTS\n";
    tabla.forEach((eq, i) => {
      csv += `${i + 1},"${eq.nombre}",${eq.pj},${eq.pg},${eq.pe},${eq.pp},${eq.pts}\n`;
    });
    nombreArchivo = `tabla-posiciones-${tipo}.csv`;
  } else if (tipo === "goleadores") {
    const goleadores = calcularGoleadores();
    csv = "Pos,Jugador,Equipo,Goles\n";
    goleadores.forEach((j, i) => {
      csv += `${i + 1},"${j.nombre}","${j.equipo}",${j.goles}\n`;
    });
    nombreArchivo = "maximos-goleadores.csv";
  } else if (tipo === "jonroneros") {
    const jonroneros = calcularJonroneros();
    csv = "Pos,Jugador,Equipo,Jonrones\n";
    jonroneros.forEach((j, i) => {
      csv += `${i + 1},"${j.nombre}","${j.equipo}",${j.jonrones}\n`;
    });
    nombreArchivo = "lideres-jonrones.csv";
  }

  csv = "\uFEFF" + csv; // BOM para que Excel reconozca tildes
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

iniciar();
