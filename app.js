const STORAGE_KEY = "tablero_solicitudes_soporte_v1";
const VALID_PRIORITIES = ["Baja", "Media", "Alta"];
const VALID_FILTERS = ["Todas", "Pendientes", "Resueltas"];

const INITIAL_REQUESTS = [
  {
    id: "sol-101",
    titulo: "No llega el correo de restablecimiento de contraseña",
    prioridad: "Alta",
    estado: "Pendiente"
  },
  {
    id: "sol-102",
    titulo: "Actualizar permisos de lectura en carpeta compartida",
    prioridad: "Media",
    estado: "Pendiente"
  },
  {
    id: "sol-103",
    titulo: "Configurar firma institucional en correo corporativo",
    prioridad: "Baja",
    estado: "Resuelta"
  }
];

let solicitudes = [];
let filtroActual = "Todas";

const formEl = document.getElementById("solicitud-form");
const tituloInput = document.getElementById("titulo-input");
const prioridadSelect = document.getElementById("prioridad-select");
const errorEl = document.getElementById("form-error");
const filtroSelect = document.getElementById("filtro-estado");
const listaEl = document.getElementById("solicitudes-lista");
const contadorPendientesEl = document.getElementById("contador-pendientes");
const contadorResueltasEl = document.getElementById("contador-resueltas");
const estadoRegionEl = document.getElementById("estado-region");

function generarIdUnico() {
  const randomPart = Math.random().toString(36).slice(2, 7);
  return `sol-${Date.now()}-${randomPart}`;
}

function guardarEnStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(solicitudes));
  } catch (err) {
    // Si localStorage no está disponible, se mantiene el estado en memoria
  }
}

function cargarDesdeStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      solicitudes = INITIAL_REQUESTS.map((item) => ({ ...item }));
      guardarEnStorage();
      return;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      solicitudes = parsed.filter(
        (item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.titulo === "string" &&
          VALID_PRIORITIES.includes(item.prioridad) &&
          (item.estado === "Pendiente" || item.estado === "Resuelta")
      );
      return;
    }
  } catch (err) {
    // Fallback a datos iniciales si el JSON está corrupto
  }
  solicitudes = INITIAL_REQUESTS.map((item) => ({ ...item }));
}

function mostrarError(mensaje) {
  errorEl.textContent = mensaje;
  errorEl.hidden = false;
  estadoRegionEl.textContent = `Error en el formulario: ${mensaje}`;
}

function limpiarError() {
  errorEl.textContent = "";
  errorEl.hidden = true;
}

function validarSolicitud(tituloRaw, prioridad) {
  const tituloLimpio = typeof tituloRaw === "string" ? tituloRaw.trim() : "";
  if (tituloLimpio.length < 5 || tituloLimpio.length > 60) {
    return {
      ok: false,
      error: "El título debe tener entre 5 y 60 caracteres sin contar espacios externos."
    };
  }
  if (!VALID_PRIORITIES.includes(prioridad)) {
    return {
      ok: false,
      error: "Selecciona una prioridad válida: Baja, Media o Alta."
    };
  }
  return {
    ok: true,
    titulo: tituloLimpio,
    prioridad
  };
}

function obtenerSolicitudesFiltradas() {
  if (filtroActual === "Pendientes") {
    return solicitudes.filter((s) => s.estado === "Pendiente");
  }
  if (filtroActual === "Resueltas") {
    return solicitudes.filter((s) => s.estado === "Resuelta");
  }
  return solicitudes;
}

function actualizarContadores() {
  let pendientes = 0;
  let resueltas = 0;
  for (const s of solicitudes) {
    if (s.estado === "Pendiente") {
      pendientes += 1;
    } else if (s.estado === "Resuelta") {
      resueltas += 1;
    }
  }
  contadorPendientesEl.textContent = String(pendientes);
  contadorResueltasEl.textContent = String(resueltas);
}

function alternarEstado(id) {
  const objetivo = solicitudes.find((s) => s.id === id);
  if (!objetivo) return;

  objetivo.estado = objetivo.estado === "Pendiente" ? "Resuelta" : "Pendiente";
  guardarEnStorage();
  renderizar(
    `Solicitud "${objetivo.titulo}" marcada como ${objetivo.estado}. Filtro activo: ${filtroActual}.`
  );
}

function crearTarjeta(solicitud) {
  const article = document.createElement("article");
  article.className = "card";

  const tituloHeading = document.createElement("h3");
  tituloHeading.className = "card-title";
  tituloHeading.textContent = solicitud.titulo;

  const metaDiv = document.createElement("div");
  metaDiv.className = "card-meta";

  const prioridadSpan = document.createElement("span");
  prioridadSpan.className = `badge prioridad-${solicitud.prioridad.toLowerCase()}`;
  prioridadSpan.textContent = `Prioridad: ${solicitud.prioridad}`;

  const estadoSpan = document.createElement("span");
  const esPendiente = solicitud.estado === "Pendiente";
  estadoSpan.className = `badge ${esPendiente ? "estado-pendiente" : "estado-resuelta"}`;
  estadoSpan.textContent = `Estado: ${solicitud.estado}`;

  metaDiv.appendChild(prioridadSpan);
  metaDiv.appendChild(estadoSpan);

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "btn btn-toggle";
  toggleBtn.textContent = esPendiente ? "Marcar como Resuelta" : "Marcar como Pendiente";
  toggleBtn.setAttribute("aria-pressed", String(!esPendiente));
  toggleBtn.addEventListener("click", () => alternarEstado(solicitud.id));

  article.appendChild(tituloHeading);
  article.appendChild(metaDiv);
  article.appendChild(toggleBtn);

  return article;
}

function renderizar(mensajeAnuncio) {
  actualizarContadores();

  const filtradas = obtenerSolicitudesFiltradas();
  listaEl.replaceChildren();

  if (filtradas.length === 0) {
    const vacioP = document.createElement("p");
    vacioP.className = "empty-state";
    vacioP.textContent = `El filtro "${filtroActual}" no tiene resultados.`;
    listaEl.appendChild(vacioP);
  } else {
    const fragment = document.createDocumentFragment();
    for (const item of filtradas) {
      fragment.appendChild(crearTarjeta(item));
    }
    listaEl.appendChild(fragment);
  }

  if (mensajeAnuncio) {
    estadoRegionEl.textContent = mensajeAnuncio;
  }
}

formEl.addEventListener("submit", (event) => {
  event.preventDefault();

  const validacion = validarSolicitud(tituloInput.value, prioridadSelect.value);
  if (!validacion.ok) {
    mostrarError(validacion.error);
    return;
  }

  limpiarError();

  const nuevaSolicitud = {
    id: generarIdUnico(),
    titulo: validacion.titulo,
    prioridad: validacion.prioridad,
    estado: "Pendiente"
  };

  solicitudes.unshift(nuevaSolicitud);
  guardarEnStorage();

  formEl.reset();
  tituloInput.focus();

  renderizar(
    `Solicitud "${nuevaSolicitud.titulo}" registrada como Pendiente. Filtro activo: ${filtroActual}.`
  );
});

filtroSelect.addEventListener("change", (event) => {
  const seleccionado = event.target.value;
  filtroActual = VALID_FILTERS.includes(seleccionado) ? seleccionado : "Todas";
  renderizar(`Mostrando solicitudes con filtro: ${filtroActual}.`);
});

cargarDesdeStorage();
renderizar("Tablero de solicitudes cargado.");