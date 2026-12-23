const CLAVE_PARTIDOS = "ligaBaseMayabeque_partidos";
const CLAVE_TEMA = "ligaBaseMayabeque_tema";

// Partidos iniciales de ejemplo (si no hay datos guardados)
const partidosEjemplo = [
  {
    id: 1,
    deporte: "futbol",
    local: "Nueva Paz FC",
    visitante: "Los Palos Juvenil",
    marcadorLocal: 2,
    marcadorVisitante: 1,
    sede: "Estadio Municipal de Nueva Paz",
    fecha: "12 oct"
  },
  {
    id: 2,
    deporte: "beisbol",
    local: "Piratas de Los Palos",
    visitante: "Halcones de Nueva Paz",
    marcadorLocal: 5,
    marcadorVisitante: 3,
    sede: "Diamante de Los Palos",
    fecha: "13 oct"
  },
  {
    id: 3,
    deporte: "futbol",
    local: "Alianza Madruga",
    visitante: "Nueva Paz FC",
    marcadorLocal: 0,
    marcadorVisitante: 0,
    sede: "Campo de Madruga",
    fecha: "19 oct"
  },
  {
    id: 4,
    deporte: "beisbol",
    local: "Halcones de Nueva Paz",
    visitante: "Vegueros de Güines",
    marcadorLocal: 7,
    marcadorVisitante: 4,
    sede: "Diamante de Nueva Paz",
    fecha: "20 oct"
  }
];

let partidos = [];
let filtroDeporte = "todos";
let textoBusqueda = "";

// Cargar datos al iniciar
function iniciar() {
  cargarTema();
  cargarPartidos();
  conectarEventos();
  renderizar();
}

function cargarPartidos() {
  const guardados = localStorage.getItem(CLAVE_PARTIDOS);
  if (guardados) {
    try {
      partidos = JSON.parse(guardados);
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

function conectarEventos() {
  // Cambiar tema
  document.getElementById("btnTema").addEventListener("click", () => {
    document.body.classList.toggle("oscuro");
    const esOscuro = document.body.classList.contains("oscuro");
    localStorage.setItem(CLAVE_TEMA, esOscuro ? "oscuro" : "claro");
    document.getElementById("btnTema").innerText = esOscuro ? "☀️" : "🌙";
  });

  // Filtros por deporte
  document.querySelectorAll(".filtro").forEach((boton) => {
    boton.addEventListener("click", () => {
      document.querySelectorAll(".filtro").forEach((b) => b.classList.remove("activo"));
      boton.classList.add("activo");
      filtroDeporte = boton.dataset.deporte;
      renderizarPartidos();
    });
  });

  // Buscador
  document.getElementById("buscador").addEventListener("input", (e) => {
    textoBusqueda = e.target.value.toLowerCase().trim();
    renderizarPartidos();
  });

  // Formulario nuevo partido
  document.getElementById("formPartido").addEventListener("submit", (e) => {
    e.preventDefault();
    const nuevo = {
      id: Date.now(),
      deporte: document.getElementById("deporte").value,
      local: document.getElementById("local").value.trim(),
      visitante: document.getElementById("visitante").value.trim(),
      marcadorLocal: Number(document.getElementById("marcadorLocal").value),
      marcadorVisitante: Number(document.getElementById("marcadorVisitante").value),
      sede: document.getElementById("sede").value.trim(),
      fecha: "Hoy"
    };

    partidos.unshift(nuevo);
    guardarPartidos();
    renderizar();
    e.target.reset();
    document.getElementById("marcadorLocal").value = 0;
    document.getElementById("marcadorVisitante").value = 0;
  });

  // Borrar datos
  document.getElementById("btnReset").addEventListener("click", () => {
    if (confirm("¿Seguro que quieres borrar los partidos guardados y volver a los ejemplos?")) {
      localStorage.removeItem(CLAVE_PARTIDOS);
      partidos = [...partidosEjemplo];
      guardarPartidos();
      renderizar();
    }
  });
}

function renderizar() {
  renderizarPartidos();
  renderizarTabla();
  renderizarEstadisticas();
}

function renderizarPartidos() {
  const contenedor = document.getElementById("listaPartidos");
  const vacio = document.getElementById("sinResultados");
  contenedor.innerHTML = "";

  const filtrados = partidos.filter((p) => {
    const coincideDeporte = filtroDeporte === "todos" || p.deporte === filtroDeporte;
    const texto = `${p.local} ${p.visitante} ${p.sede}`.toLowerCase();
    const coincideTexto = texto.includes(textoBusqueda);
    return coincideDeporte && coincideTexto;
  });

  if (filtrados.length === 0) {
    vacio.classList.remove("oculto");
  } else {
    vacio.classList.add("oculto");
  }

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
    `;
    contenedor.appendChild(card);
  });
}

function renderizarTabla() {
  const cuerpo = document.getElementById("cuerpoTabla");
  cuerpo.innerHTML = "";

  const equipos = {};

  const asegurarEquipo = (nombre) => {
    if (!equipos[nombre]) {
      equipos[nombre] = { nombre, pj: 0, pg: 0, pe: 0, pp: 0, pts: 0 };
    }
  };

  // Solo calculamos la tabla del deporte filtrado o de todos mezclados
  const filtrados = partidos.filter(
    (p) => filtroDeporte === "todos" || p.deporte === filtroDeporte
  );

  filtrados.forEach((p) => {
    asegurarEquipo(p.local);
    asegurarEquipo(p.visitante);

    const l = equipos[p.local];
    const v = equipos[p.visitante];

    l.pj++;
    v.pj++;

    if (p.marcadorLocal > p.marcadorVisitante) {
      l.pg++;
      v.pp++;
      l.pts += 3;
    } else if (p.marcadorLocal < p.marcadorVisitante) {
      v.pg++;
      l.pp++;
      v.pts += 3;
    } else {
      l.pe++;
      v.pe++;
      l.pts += 1;
      v.pts += 1;
    }
  });

  const ordenados = Object.values(equipos).sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    return b.pg - a.pg;
  });

  ordenados.forEach((eq, index) => {
    const fila = document.createElement("tr");
    fila.innerHTML = `
      <td>${index + 1}</td>
      <td>${eq.nombre}</td>
      <td>${eq.pj}</td>
      <td>${eq.pg}</td>
      <td>${eq.pe}</td>
      <td>${eq.pp}</td>
      <td><strong>${eq.pts}</strong></td>
    `;
    cuerpo.appendChild(fila);
  });

  if (ordenados.length === 0) {
    cuerpo.innerHTML = `<tr><td colspan="7" class="vacio">Registra un partido para ver la tabla.</td></tr>`;
  }
}

function renderizarEstadisticas() {
  document.getElementById("statPartidos").innerText = partidos.length;

  const equiposUnicos = new Set();
  let totalPuntos = 0;
  partidos.forEach((p) => {
    equiposUnicos.add(p.local);
    equiposUnicos.add(p.visitante);
    totalPuntos += p.marcadorLocal + p.marcadorVisitante;
  });

  document.getElementById("statEquipos").innerText = equiposUnicos.size;
  document.getElementById("statPuntos").innerText = totalPuntos;
}

iniciar();
