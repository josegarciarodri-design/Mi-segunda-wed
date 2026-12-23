const CLAVE_PARTIDOS = "ligaBaseMayabeque_partidos_v2";
const CLAVE_PLANTILLAS = "ligaBaseMayabeque_plantillas_v2";
const CLAVE_TEMA = "ligaBaseMayabeque_tema";

const NOMBRES_BASE = [
  "Carlos Pérez", "Luis Martínez", "Miguel Díaz", "Andrés Torres", "Rafael González",
  "Yuniel Castro", "Dariel Rodríguez", "Yoel Sánchez", "Kevin Ramírez", "Adrián López",
  "Alberto Cruz", "Ernesto Vega", "Javier Morales", "Yasmani Ruiz", "Orlando Pérez",
  "Fidel Hernández", "Daniel Ortiz", "Pablo Gómez", "Sergio Jiménez", "Armando Reyes",
  "Tony Valdés", "Marcos Linares", "Rubén Castañeda", "Alexis Morejón", "Yoandri Mesa",
  "Lázaro Pino", "Reinier Soto", "Yordanis Acosta", "Frank Medina", "Osmany Herrera",
  "Ariel Bello", "Jorge Luis Mesa", "Yusniel Prado", "Eduardo Camejo", "Rolando Fonseca",
  "Wilfredo Noda", "Alexander Suárez", "Osvaldo Rivas", "René Quintana", "Julio César Ávila",
  "David Rodríguez", "Iván Domínguez", "Samuel Pérez", "Mateo Díaz", "Bruno Castillo",
  "Héctor Salazar", "Emilio Navarro", "Gustavo Paredes"
];

const EQUIPOS_EJEMPLO = [
  "Nueva Paz FC",
  "Los Palos Juvenil",
  "Piratas de Los Palos",
  "Halcones de Nueva Paz",
  "Alianza Madruga",
  "Vegueros de Güines"
];

let plantillas = {};
let partidos = [];
let filtroDeporte = "todos";
let textoBusqueda = "";
let editandoId = null;

const estado = {
  lineaLocal: [],
  lineaVisitante: [],
  goleLocal: [],
  goleVisitante: []
};

// ---------- Utilidades ----------
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function escapeHTML(str) {
  return String(str == null ? "" : str).replace(/[&<>"']/g, (s) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[s]));
}

function csvCampo(valor) {
  return `"${String(valor == null ? "" : valor).replace(/"/g, '""')}"`;
}

// ---------- Plantillas ----------
function nombresUsados() {
  const usados = new Set();
  Object.values(plantillas).forEach((arr) => arr.forEach((n) => usados.add(n)));
  return usados;
}

function generarNombresUnicos(equipo, cantidad) {
  const usados = nombresUsados();
  const disponibles = NOMBRES_BASE.filter((n) => !usados.has(n));
  const pool = disponibles.slice();
  let extra = 1;
  while (pool.length < cantidad) {
    const candidato = `Jugador ${equipo} ${extra++}`;
    if (!usados.has(candidato) && !pool.includes(candidato)) pool.push(candidato);
  }
  const start = hashString(equipo) % pool.length;
  const elegidos = [];
  for (let i = 0; i < cantidad; i++) {
    let idx = (start + i * 3) % pool.length;
    let vueltas = 0;
    while (elegidos.includes(pool[idx]) && vueltas < pool.length) {
      idx = (idx + 1) % pool.length;
      vueltas++;
    }
    elegidos.push(pool[idx]);
  }
  return elegidos;
}

function generarNombreIndividual(equipo) {
  const usados = nombresUsados();
  const libre = NOMBRES_BASE.find((n) => !usados.has(n));
  if (libre) return libre;
  let i = 1;
  while (usados.has(`Jugador ${equipo} ${i}`)) i++;
  return `Jugador ${equipo} ${i}`;
}

function asegurarPlantilla(equipo) {
  const nombre = (equipo || "").trim();
  if (!nombre) return null;
  if (!plantillas[nombre] || plantillas[nombre].length === 0) {
    plantillas[nombre] = generarNombresUnicos(nombre, 5);
    guardarPlantillas();
  }
  return plantillas[nombre];
}

function guardarPlantillas() {
  localStorage.setItem(CLAVE_PLANTILLAS, JSON.stringify(plantillas));
}

function guardarPartidos() {
  localStorage.setItem(CLAVE_PARTIDOS, JSON.stringify(partidos));
}

// ---------- Datos de ejemplo ----------
function crearDatosEjemplo() {
  plantillas = {};
  EQUIPOS_EJEMPLO.forEach((e) => asegurarPlantilla(e));

  const ejemplos = [
    { id: 1, deporte: "futbol", local: "Nueva Paz FC", visitante: "Los Palos Juvenil", mL: 2, mV: 1, sede: "Estadio Municipal de Nueva Paz", fecha: "12 oct" },
    { id: 2, deporte: "beisbol", local: "Piratas de Los Palos", visitante: "Halcones de Nueva Paz", mL: 5, mV: 3, sede: "Diamante de Los Palos", fecha: "13 oct" },
    { id: 3, deporte: "futbol", local: "Alianza Madruga", visitante: "Nueva Paz FC", mL: 0, mV: 0, sede: "Campo de Madruga", fecha: "19 oct" },
    { id: 4, deporte: "beisbol", local: "Halcones de Nueva Paz", visitante: "Vegueros de Güines", mL: 7, mV: 4, sede: "Diamante de Nueva Paz", fecha: "20 oct" }
  ];

  partidos = ejemplos.map((e) => construirPartido(e));
  guardarPartidos();
  guardarPlantillas();
}

function construirPartido(spec) {
  asegurarPlantilla(spec.local);
  asegurarPlantilla(spec.visitante);
  const lineupL = plantillas[spec.local].slice(0, 5);
  const lineupV = plantillas[spec.visitante].slice(0, 5);

  const goleL = [];
  for (let i = 0; i < spec.mL; i++) {
    goleL.push({
      jugador: lineupL[i % lineupL.length],
      hr: spec.deporte === "beisbol" && (i === 0 || i === 2)
    });
  }

  const goleV = [];
  for (let i = 0; i < spec.mV; i++) {
    goleV.push({
      jugador: lineupV[i % lineupV.length],
      hr: spec.deporte === "beisbol" && (i === 0 || i === 2)
    });
  }

  return {
    id: spec.id,
    deporte: spec.deporte,
    local: spec.local,
    visitante: spec.visitante,
    marcadorLocal: spec.mL,
    marcadorVisitante: spec.mV,
    sede: spec.sede,
    fecha: spec.fecha,
    jugadoresLocal: lineupL,
    jugadoresVisitante: lineupV,
    goleadoresLocal: goleL,
    goleadoresVisitante: goleV
  };
}

function migrarPartido(p) {
  asegurarPlantilla(p.local);
  asegurarPlantilla(p.visitante);

  if (!Array.isArray(p.jugadoresLocal) || p.jugadoresLocal.length < 5) {
    p.jugadoresLocal = plantillas[p.local].slice(0, 5);
  }
  if (!Array.isArray(p.jugadoresVisitante) || p.jugadoresVisitante.length < 5) {
    p.jugadoresVisitante = plantillas[p.visitante].slice(0, 5);
  }

  const normalizar = (arr) => (Array.isArray(arr) ? arr : []).map((g) => {
    if (typeof g === "string") return { jugador: g, hr: false };
    return { jugador: (g && g.jugador) || "", hr: !!(g && g.hr) };
  });

  p.goleadoresLocal = normalizar(p.goleadoresLocal);
  p.goleadoresVisitante = normalizar(p.goleadoresVisitante);

  while (p.goleadoresLocal.length < p.marcadorLocal) {
    p.goleadoresLocal.push({ jugador: p.jugadoresLocal[0], hr: false });
  }
  if (p.goleadoresLocal.length > p.marcadorLocal) p.goleadoresLocal.length = p.marcadorLocal;

  while (p.goleadoresVisitante.length < p.marcadorVisitante) {
    p.goleadoresVisitante.push({ jugador: p.jugadoresVisitante[0], hr: false });
  }
  if (p.goleadoresVisitante.length > p.marcadorVisitante) p.goleadoresVisitante.length = p.marcadorVisitante;
}

function cargarDatos() {
  const gp = localStorage.getItem(CLAVE_PLANTILLAS);
  const gpa = localStorage.getItem(CLAVE_PARTIDOS);

  if (gp && gpa) {
    try {
      plantillas = JSON.parse(gp);
      partidos = JSON.parse(gpa);
      if (!plantillas || typeof plantillas !== "object" || Array.isArray(plantillas)) throw new Error("plantillas");
      if (!Array.isArray(partidos)) throw new Error("partidos");
    } catch (e) {
      crearDatosEjemplo();
    }
  } else {
    crearDatosEjemplo();
  }

  partidos.forEach((p) => {
    asegurarPlantilla(p.local);
    asegurarPlantilla(p.visitante);
    migrarPartido(p);
  });

  guardarPlantillas();
  guardarPartidos();
}

// ---------- Tema ----------
function cargarTema() {
  const tema = localStorage.getItem(CLAVE_TEMA);
  if (tema === "oscuro") {
    document.body.classList.add("oscuro");
    document.getElementById("btnTema").innerText = "☀️";
  }
}

// ---------- Formulario: helpers ----------
function getEquipo(lado) {
  return document.getElementById(lado === "local" ? "local" : "visitante").value.trim();
}

function getMarcador(lado) {
  const valor = Number(document.getElementById(lado === "local" ? "marcadorLocal" : "marcadorVisitante").value);
  return isNaN(valor) || valor < 0 ? 0 : valor;
}

function getLineupRef(lado) {
  return lado === "local" ? estado.lineaLocal : estado.lineaVisitante;
}

function getGoleRef(lado) {
  return lado === "local" ? estado.goleLocal : estado.goleVisitante;
}

function actualizarDatalistEquipos() {
  const dl = document.getElementById("listaEquipos");
  if (!dl) return;
  dl.innerHTML = "";
  Object.keys(plantillas)
    .sort((a, b) => a.localeCompare(b))
    .forEach((nombre) => {
      const opt = document.createElement("option");
      opt.value = nombre;
      dl.appendChild(opt);
    });
}

// ---------- Render formulario ----------
function renderLineup(lado) {
  const esLocal = lado === "local";
  const cont = document.getElementById(esLocal ? "lineupLocal" : "lineupVisitante");
  const aviso = document.getElementById(esLocal ? "avisoLocal" : "avisoVisitante");
  const contador = document.getElementById(esLocal ? "contadorLineupLocal" : "contadorLineupVisitante");
  const equipo = getEquipo(lado);
  const lineup = getLineupRef(lado);

  cont.innerHTML = "";

  if (!equipo) {
    aviso.style.display = "block";
    aviso.textContent = "Escribe el nombre del equipo para cargar sus jugadores.";
    contador.textContent = "0";
    return;
  }

  aviso.style.display = "none";
  contador.textContent = String(lineup.length);

  const plantilla = plantillas[equipo] || [];

  lineup.forEach((jugador, i) => {
    const fila = document.createElement("div");
    fila.className = "lineup-fila";

    const select = document.createElement("select");
    const opciones = [];
    plantilla.forEach((n) => { if (!opciones.includes(n)) opciones.push(n); });
    lineup.forEach((n) => { if (n && !opciones.includes(n)) opciones.push(n); });
    if (jugador && !opciones.includes(jugador)) opciones.push(jugador);

    opciones.forEach((n) => {
      const opt = document.createElement("option");
      opt.value = n;
      opt.textContent = n;
      if (n === jugador) opt.selected = true;
      select.appendChild(opt);
    });

    select.addEventListener("change", () => {
      const nuevo = select.value;
      const repetido = lineup.some((n, idx) => idx !== i && n === nuevo);
      if (repetido) {
        alert("Ese jugador ya está en la alineación.");
        select.value = lineup[i];
        return;
      }
      lineup[i] = nuevo;
      renderGoleadores(lado);
    });

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-mini eliminar";
    btn.textContent = "✕";
    btn.title = "Quitar de la alineación";
    btn.addEventListener("click", () => {
      if (lineup.length <= 5) {
        alert("La alineación debe tener al menos 5 jugadores.");
        return;
      }
      lineup.splice(i, 1);
      renderLineup(lado);
      renderGoleadores(lado);
    });

    fila.appendChild(select);
    fila.appendChild(btn);
    cont.appendChild(fila);
  });
}

function renderGoleadores(lado) {
  const esLocal = lado === "local";
  const cont = document.getElementById(esLocal ? "goleadoresLocal" : "goleadoresVisitante");
  const aviso = document.getElementById(esLocal ? "avisoGolesLocal" : "avisoGolesVisitante");
  const deporte = document.getElementById("deporte").value;
  const unidad = deporte === "futbol" ? "Gol" : "Carrera";
  const marcador = getMarcador(lado);
  const lineup = getLineupRef(lado);
  const lista = getGoleRef(lado);

  cont.innerHTML = "";

  if (marcador === 0) {
    aviso.style.display = "block";
    aviso.textContent = `Sin ${unidad.toLowerCase()}s para este equipo.`;
    lista.length = 0;
    actualizarTitulosGoles();
    return;
  }

  if (lineup.length === 0) {
    aviso.style.display = "block";
    aviso.textContent = "Define primero la alineación del equipo.";
    lista.length = 0;
    actualizarTitulosGoles();
    return;
  }

  aviso.style.display = "none";

  while (lista.length < marcador) {
    lista.push({ jugador: lineup[0], hr: false });
  }
  if (lista.length > marcador) lista.length = marcador;

  lista.forEach((item, i) => {
    if (!lineup.includes(item.jugador)) item.jugador = lineup[0];

    const fila = document.createElement("div");
    fila.className = "gol-fila";

    const lab = document.createElement("span");
    lab.className = "gol-numero";
    lab.textContent = `${unidad} ${i + 1}`;
    fila.appendChild(lab);

    const select = document.createElement("select");
    const opciones = [...new Set(lineup)];
    opciones.forEach((n) => {
      const opt = document.createElement("option");
      opt.value = n;
      opt.textContent = n;
      if (n === item.jugador) opt.selected = true;
      select.appendChild(opt);
    });
    select.addEventListener("change", () => { item.jugador = select.value; });
    fila.appendChild(select);

    if (deporte === "beisbol") {
      const hrLabel = document.createElement("label");
      hrLabel.className = "hr-check";
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.checked = !!item.hr;
      chk.addEventListener("change", () => { item.hr = chk.checked; });
      hrLabel.appendChild(chk);
      hrLabel.appendChild(document.createTextNode(" HR"));
      fila.appendChild(hrLabel);
    } else {
      item.hr = false;
    }

    cont.appendChild(fila);
  });

  actualizarTitulosGoles();
}

function actualizarTitulosGoles() {
  const deporte = document.getElementById("deporte").value;
  const unidad = deporte === "futbol" ? "Goles" : "Carreras";
  const icono = deporte === "futbol" ? "⚽" : "⚾";
  const local = getEquipo("local") || "Local";
  const visitante = getEquipo("visitante") || "Visitante";
  const tl = document.getElementById("tituloGolesLocal");
  const tv = document.getElementById("tituloGolesVisitante");
  if (tl) tl.textContent = `${icono} ${unidad} de ${local}`;
  if (tv) tv.textContent = `${icono} ${unidad} de ${visitante}`;
}

function onEquipoCambiado(lado) {
  const equipo = getEquipo(lado);

  if (!equipo) {
    if (lado === "local") { estado.lineaLocal = []; estado.goleLocal = []; }
    else { estado.lineaVisitante = []; estado.goleVisitante = []; }
    renderLineup(lado);
    renderGoleadores(lado);
    actualizarTitulosGoles();
    return;
  }

  asegurarPlantilla(equipo);
  const lineup = plantillas[equipo].slice(0, 5);

  if (lado === "local") estado.lineaLocal = lineup;
  else estado.lineaVisitante = lineup;

  const marcador = getMarcador(lado);
  const lista = [];
  for (let i = 0; i < marcador; i++) {
    lista.push({ jugador: lineup[i % lineup.length], hr: false });
  }

  if (lado === "local") estado.goleLocal = lista;
  else estado.goleVisitante = lista;

  renderLineup(lado);
  renderGoleadores(lado);
  renderPlantillas();
  actualizarDatalistEquipos();
  actualizarTitulosGoles();
}

function agregarJugadorLineup(lado) {
  const equipo = getEquipo(lado);
  if (!equipo) {
    alert("Escribe primero el nombre del equipo.");
    return;
  }
  asegurarPlantilla(equipo);
  const lineup = getLineupRef(lado);
  if (lineup.length === 0) {
    alert("Primero carga la alineación del equipo.");
    return;
  }

  const usados = new Set(lineup);
  const libre = plantillas[equipo].find((n) => !usados.has(n));

  if (libre) {
    lineup.push(libre);
  } else {
    const nuevo = generarNombreIndividual(equipo);
    plantillas[equipo].push(nuevo);
    guardarPlantillas();
    lineup.push(nuevo);
    renderPlantillas();
    actualizarDatalistEquipos();
  }

  renderLineup(lado);
  renderGoleadores(lado);
}

// ---------- Plantillas render ----------
function refrescarFormularioSiEquipo(equipo) {
  if (getEquipo("local") === equipo) {
    renderLineup("local");
    renderGoleadores("local");
  }
  if (getEquipo("visitante") === equipo) {
    renderLineup("visitante");
    renderGoleadores("visitante");
  }
}

function renderPlantillas() {
  const cont = document.getElementById("listaPlantillas");
  if (!cont) return;
  cont.innerHTML = "";

  const equipos = Object.keys(plantillas).sort((a, b) => a.localeCompare(b));

  if (equipos.length === 0) {
    cont.innerHTML = `<p class="vacio">Aún no hay equipos. Crea uno o registra un partido.</p>`;
    return;
  }

  equipos.forEach((equipo) => {
    const jugadores = plantillas[equipo];
    const card = document.createElement("div");
    card.className = "plantilla-card";

    const cab = document.createElement("div");
    cab.className = "plantilla-cabecera";
    const h4 = document.createElement("h4");
    h4.textContent = equipo;
    const contador = document.createElement("span");
    contador.className = "plantilla-contador";
    contador.textContent = `${jugadores.length} jugadores`;
    cab.appendChild(h4);
    cab.appendChild(contador);
    card.appendChild(cab);

    const chips = document.createElement("div");
    chips.className = "chips";

    jugadores.forEach((jugador, idx) => {
      const chip = document.createElement("span");
      chip.className = "chip";

      const txt = document.createElement("span");
      txt.textContent = jugador;

      const x = document.createElement("button");
      x.type = "button";
      x.className = "chip-x";
      x.textContent = "×";
      x.title = "Quitar jugador";
      x.addEventListener("click", () => {
        if (plantillas[equipo].length <= 5) {
          alert("Cada equipo debe tener al menos 5 jugadores.");
          return;
        }
        plantillas[equipo].splice(idx, 1);
        guardarPlantillas();
        renderPlantillas();
        refrescarFormularioSiEquipo(equipo);
        actualizarDatalistEquipos();
      });

      chip.appendChild(txt);
      chip.appendChild(x);
      chips.appendChild(chip);
    });

    card.appendChild(chips);

    const addRow = document.createElement("div");
    addRow.className = "plantilla-add";

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Nuevo jugador";
    input.maxLength = 30;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-mini";
    btn.textContent = "Añadir";

    const agregar = () => {
      const nombre = input.value.trim();
      if (!nombre) return;
      if (plantillas[equipo].includes(nombre)) {
        alert("Ese jugador ya está en el equipo.");
        return;
      }
      plantillas[equipo].push(nombre);
      guardarPlantillas();
      input.value = "";
      renderPlantillas();
      refrescarFormularioSiEquipo(equipo);
    };

    btn.addEventListener("click", agregar);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        agregar();
      }
    });

    addRow.appendChild(input);
    addRow.appendChild(btn);
    card.appendChild(addRow);

    cont.appendChild(card);
  });
}

// ---------- Inicio ----------
function iniciar() {
  cargarTema();
  cargarDatos();
  conectarEventos();
  renderPlantillas();
  actualizarDatalistEquipos();
  actualizarEstadoFormulario();
  renderizar();
  renderLineup("local");
  renderLineup("visitante");
  renderGoleadores("local");
  renderGoleadores("visitante");
  actualizarTitulosGoles();
}

// ---------- Eventos ----------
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
    if (confirm("¿Seguro que quieres borrar los partidos y plantillas guardadas y volver a los ejemplos?")) {
      localStorage.removeItem(CLAVE_PARTIDOS);
      localStorage.removeItem(CLAVE_PLANTILLAS);
      crearDatosEjemplo();
      editandoId = null;
      limpiarFormulario();
      actualizarEstadoFormulario();
      renderPlantillas();
      actualizarDatalistEquipos();
      renderizar();
    }
  });

  document.getElementById("local").addEventListener("change", () => onEquipoCambiado("local"));
  document.getElementById("visitante").addEventListener("change", () => onEquipoCambiado("visitante"));

  document.getElementById("marcadorLocal").addEventListener("input", () => renderGoleadores("local"));
  document.getElementById("marcadorVisitante").addEventListener("input", () => renderGoleadores("visitante"));

  document.getElementById("deporte").addEventListener("change", () => {
    renderGoleadores("local");
    renderGoleadores("visitante");
    actualizarTitulosGoles();
  });

  document.getElementById("btnAddLocal").addEventListener("click", () => agregarJugadorLineup("local"));
  document.getElementById("btnAddVisitante").addEventListener("click", () => agregarJugadorLineup("visitante"));

  document.getElementById("btnNuevoEquipo").addEventListener("click", () => {
    const input = document.getElementById("nuevoEquipoInput");
    const nombre = input.value.trim();
    if (!nombre) {
      alert("Escribe el nombre del equipo.");
      return;
    }
    if (plantillas[nombre]) {
      alert("Ese equipo ya existe.");
      return;
    }
    asegurarPlantilla(nombre);
    input.value = "";
    renderPlantillas();
    actualizarDatalistEquipos();
  });
}

// ---------- Formulario submit / edición ----------
function manejarSubmit(e) {
  e.preventDefault();

  const deporte = document.getElementById("deporte").value;
  const local = getEquipo("local");
  const visitante = getEquipo("visitante");
  const mL = getMarcador("local");
  const mV = getMarcador("visitante");
  const sede = document.getElementById("sede").value.trim();

  if (!local || !visitante) {
    alert("Escribe los nombres de ambos equipos.");
    return;
  }
  if (local.toLowerCase() === visitante.toLowerCase()) {
    alert("El equipo local y el visitante no pueden tener el mismo nombre.");
    return;
  }
  if (estado.lineaLocal.length < 5 || estado.lineaVisitante.length < 5) {
    alert("Cada equipo necesita al menos 5 jugadores en la alineación.");
    return;
  }

  if (estado.goleLocal.length !== mL) renderGoleadores("local");
  if (estado.goleVisitante.length !== mV) renderGoleadores("visitante");

  if (estado.goleLocal.some((g) => !g.jugador) || estado.goleVisitante.some((g) => !g.jugador)) {
    alert("Selecciona quién marca cada gol o carrera.");
    return;
  }

  const datos = {
    deporte,
    local,
    visitante,
    marcadorLocal: mL,
    marcadorVisitante: mV,
    sede,
    jugadoresLocal: [...estado.lineaLocal],
    jugadoresVisitante: [...estado.lineaVisitante],
    goleadoresLocal: estado.goleLocal.map((g) => ({
      jugador: g.jugador,
      hr: deporte === "beisbol" ? !!g.hr : false
    })),
    goleadoresVisitante: estado.goleVisitante.map((g) => ({
      jugador: g.jugador,
      hr: deporte === "beisbol" ? !!g.hr : false
    }))
  };

  asegurarPlantilla(local);
  asegurarPlantilla(visitante);
  guardarPlantillas();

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

  limpiarFormulario();
  actualizarEstadoFormulario();
  renderPlantillas();
  actualizarDatalistEquipos();
  renderizar();
}

function limpiarFormulario() {
  const form = document.getElementById("formPartido");
  form.reset();
  document.getElementById("marcadorLocal").value = 0;
  document.getElementById("marcadorVisitante").value = 0;

  estado.lineaLocal = [];
  estado.lineaVisitante = [];
  estado.goleLocal = [];
  estado.goleVisitante = [];

  renderLineup("local");
  renderLineup("visitante");
  renderGoleadores("local");
  renderGoleadores("visitante");
  actualizarTitulosGoles();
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

  asegurarPlantilla(p.local);
  asegurarPlantilla(p.visitante);
  (p.jugadoresLocal || []).forEach((n) => {
    if (n && !plantillas[p.local].includes(n)) plantillas[p.local].push(n);
  });
  (p.jugadoresVisitante || []).forEach((n) => {
    if (n && !plantillas[p.visitante].includes(n)) plantillas[p.visitante].push(n);
  });
  guardarPlantillas();

  document.getElementById("deporte").value = p.deporte;
  document.getElementById("local").value = p.local;
  document.getElementById("visitante").value = p.visitante;
  document.getElementById("marcadorLocal").value = p.marcadorLocal;
  document.getElementById("marcadorVisitante").value = p.marcadorVisitante;
  document.getElementById("sede").value = p.sede;

  estado.lineaLocal = [...(p.jugadoresLocal || [])];
  estado.lineaVisitante = [...(p.jugadoresVisitante || [])];
  estado.goleLocal = (p.goleadoresLocal || []).map((g) => ({ jugador: g.jugador || g, hr: !!g.hr }));
  estado.goleVisitante = (p.goleadoresVisitante || []).map((g) => ({ jugador: g.jugador || g, hr: !!g.hr }));

  actualizarEstadoFormulario();
  renderLineup("local");
  renderLineup("visitante");
  renderGoleadores("local");
  renderGoleadores("visitante");
  actualizarTitulosGoles();
  renderPlantillas();
  actualizarDatalistEquipos();

  document.getElementById("formPartido").scrollIntoView({ behavior: "smooth", block: "start" });
}

function eliminarPartido(id) {
  if (!confirm("¿Eliminar este partido? Esta acción no se puede deshacer.")) return;
  partidos = partidos.filter((p) => p.id !== id);
  guardarPartidos();
  if (editandoId === id) cancelarEdicion();
  renderizar();
}

// ---------- Render principal ----------
function renderizar() {
  renderizarPartidos();
  renderizarTablasPosiciones();
  renderizarLideres();
  renderizarEstadisticas();
}

function listaGoleadoresHTML(p) {
  const l = (p.goleadoresLocal || [])
    .map((g) => escapeHTML(g.jugador) + (g.hr ? " (HR)" : ""))
    .join(", ");
  const v = (p.goleadoresVisitante || [])
    .map((g) => escapeHTML(g.jugador) + (g.hr ? " (HR)" : ""))
    .join(", ");

  if (!l && !v) return "";

  const icono = p.deporte === "futbol" ? "⚽" : "⚾";
  const etiqueta = p.deporte === "futbol" ? "Goles" : "Carreras";

  return `<div class="partido-goleadores">
    ${l ? `<div>${icono} ${etiqueta} ${escapeHTML(p.local)}: ${l}</div>` : ""}
    ${v ? `<div>${icono} ${etiqueta} ${escapeHTML(p.visitante)}: ${v}</div>` : ""}
  </div>`;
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
        <span>${escapeHTML(p.fecha || "")}</span>
      </div>
      <div class="partido-marcador">
        <span class="equipo-nombre">${escapeHTML(p.local)}</span>
        <span class="goles">${p.marcadorLocal} - ${p.marcadorVisitante}</span>
        <span class="equipo-nombre der">${escapeHTML(p.visitante)}</span>
      </div>
      <div class="partido-sede">📍 ${escapeHTML(p.sede)}</div>
      ${listaGoleadoresHTML(p)}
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

    l.pj++;
    v.pj++;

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
      <td>${escapeHTML(eq.nombre)}</td>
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

  partidos.filter((p) => p.deporte === "futbol").forEach((p) => {
    const agregar = (g, equipo) => {
      if (!g || !g.jugador) return;
      const key = `${g.jugador}__${equipo}`;
      if (!stats[key]) stats[key] = { nombre: g.jugador, equipo, goles: 0 };
      stats[key].goles++;
    };
    (p.goleadoresLocal || []).forEach((g) => agregar(g, p.local));
    (p.goleadoresVisitante || []).forEach((g) => agregar(g, p.visitante));
  });

  return Object.values(stats)
    .sort((a, b) => b.goles - a.goles || a.nombre.localeCompare(b.nombre))
    .slice(0, 10);
}

function calcularJonroneros() {
  const stats = {};

  partidos.filter((p) => p.deporte === "beisbol").forEach((p) => {
    const agregar = (g, equipo) => {
      if (!g || !g.jugador || !g.hr) return;
      const key = `${g.jugador}__${equipo}`;
      if (!stats[key]) stats[key] = { nombre: g.jugador, equipo, jonrones: 0 };
      stats[key].jonrones++;
    };
    (p.goleadoresLocal || []).forEach((g) => agregar(g, p.local));
    (p.goleadoresVisitante || []).forEach((g) => agregar(g, p.visitante));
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
    cg.innerHTML = `<tr><td colspan="4" class="vacio">Registra un partido de fútbol con goleadores.</td></tr>`;
  } else {
    goleadores.forEach((j, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${i + 1}</td>
        <td>${escapeHTML(j.nombre)}</td>
        <td>${escapeHTML(j.equipo)}</td>
        <td><strong>${j.goles}</strong></td>
      `;
      cg.appendChild(tr);
    });
  }

  const cj = document.getElementById("cuerpoJonroneros");
  cj.innerHTML = "";
  if (jonroneros.length === 0) {
    cj.innerHTML = `<tr><td colspan="4" class="vacio">Registra un partido de béisbol y marca los HR.</td></tr>`;
  } else {
    jonroneros.forEach((j, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${i + 1}</td>
        <td>${escapeHTML(j.nombre)}</td>
        <td>${escapeHTML(j.equipo)}</td>
        <td><strong>${j.jonrones}</strong></td>
      `;
      cj.appendChild(tr);
    });
  }
}

function renderizarEstadisticas() {
  document.getElementById("statPartidos").innerText = String(partidos.length);

  const equiposUnicos = new Set();
  let total = 0;
  partidos.forEach((p) => {
    equiposUnicos.add(p.local);
    equiposUnicos.add(p.visitante);
    total += p.marcadorLocal + p.marcadorVisitante;
  });

  document.getElementById("statEquipos").innerText = String(equiposUnicos.size);
  document.getElementById("statPuntos").innerText = String(total);
}

// ---------- Exportar CSV ----------
function exportarTabla(tipo) {
  let csv = "";
  let nombreArchivo = "datos.csv";

  if (tipo === "futbol" || tipo === "beisbol") {
    const tabla = calcularTablaPosiciones(tipo);
    csv = "Pos,Equipo,PJ,PG,PE,PP,PTS\n";
    tabla.forEach((eq, i) => {
      csv += `${i + 1},${csvCampo(eq.nombre)},${eq.pj},${eq.pg},${eq.pe},${eq.pp},${eq.pts}\n`;
    });
    nombreArchivo = `tabla-posiciones-${tipo}.csv`;
  } else if (tipo === "goleadores") {
    const goleadores = calcularGoleadores();
    csv = "Pos,Jugador,Equipo,Goles\n";
    goleadores.forEach((j, i) => {
      csv += `${i + 1},${csvCampo(j.nombre)},${csvCampo(j.equipo)},${j.goles}\n`;
    });
    nombreArchivo = "maximos-goleadores.csv";
  } else if (tipo === "jonroneros") {
    const jonroneros = calcularJonroneros();
    csv = "Pos,Jugador,Equipo,Jonrones\n";
    jonroneros.forEach((j, i) => {
      csv += `${i + 1},${csvCampo(j.nombre)},${csvCampo(j.equipo)},${j.jonrones}\n`;
    });
    nombreArchivo = "lideres-jonrones.csv";
  }

  csv = "\uFEFF" + csv;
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
