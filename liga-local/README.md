# ⚽⚾ Liga Base Mayabeque

Aplicación web interactiva para gestionar una liga deportiva juvenil local (fútbol y béisbol). Permite administrar equipos y plantillas, registrar partidos con alineaciones y goleadores/carreras, calcular tablas de posiciones por deporte, mostrar líderes individuales y exportar los datos a CSV.

Hecha con **HTML, CSS y JavaScript puro**, sin librerías externas, y pensada para funcionar perfectamente desde el móvil.

---

## 🌐 Demo en vivo

👉 **[Ver Liga Base Mayabeque](https://josegarciarodri-design.github.io/liga-local/)**

---

## 📸 Capturas

### Resultados, tablas y líderes
![Resultados y tablas de posiciones](captura-1.png)

### Registro de partidos, alineaciones y plantillas
![Gestión de partidos y plantillas](captura-2.png)

---

## ✨ Funcionalidades

- **Plantillas de equipos editables**: añadir o quitar jugadores, con mínimo de 5 por equipo.
- **Registro de partidos**:
  - Fútbol o béisbol.
  - Equipo local y visitante.
  - Marcador.
  - Sede y fecha.
  - Alineación inicial de 5 jugadores y botón **＋ Añadir jugador**.
  - Selección de autor para cada gol o carrera.
  - En béisbol, opción de marcar **HR** (jonrón).
- **Edición y eliminación de partidos** con recálculo automático de todas las tablas.
- **Tablas de posiciones separadas** por deporte (PJ, PG, PE, PP, PTS).
- **Líderes individuales**:
  - ⚽ Máximos goleadores (fútbol).
  - ⚾ Jonroneros (béisbol).
- **Filtros y búsqueda** por deporte, equipo o sede.
- **Modo claro / oscuro** persistente.
- **Exportación a CSV** de cada tabla (compatible con Excel y tildes correctas).
- **Persistencia local** con `localStorage`.

---

## 🛠️ Tecnologías

- **HTML5** semántico.
- **CSS3**: variables CSS, grid, flexbox, diseño adaptable a móvil y modo oscuro.
- **JavaScript (ES6+)**:
  - Manipulación del DOM.
  - Eventos y formularios dinámicos.
  - CRUD completo en el cliente.
  - Cálculo derivado de tablas y líderes.
  - Exportación de archivos con `Blob` y `URL.createObjectURL`.
- **GitHub Pages** para el despliegue.

---

## 🧠 Cómo está pensado

Los datos se guardan en el navegador (`localStorage`) y las tablas se **recalculan siempre desde los partidos**. Eso evita desincronizaciones: si editas un marcador o eliminas un partido, las posiciones y los líderes se actualizan automáticamente.

Estructura principal:

- `index.html`: interfaz.
- `style.css`: estilos y tema.
- `script.js`: lógica, estado, persistencia y renderizado.

---

## 🚀 Cómo ejecutarlo localmente

No requiere instalación ni servidor:

1. Descarga o clona el repositorio.
2. Abre `liga-local/index.html` en tu navegador.

---

## 👤 Autor

**José García**  
Desarrollador web en formación y redactor deportivo · Mayabeque, Cuba 🇨🇺

- 🌐 Portafolio: [josegarciarodri-design.github.io](https://josegarciarodri-design.github.io/)
- 💬 WhatsApp: [+53 5001 3066](https://wa.me/5350013066)
- 🐙 GitHub: [@josegarciarodri-design](https://github.com/josegarciarodri-design)

---

## 📄 Licencia

Proyecto de demostración con fines de portafolio. Puedes usarlo como referencia para tus propios proyectos.
