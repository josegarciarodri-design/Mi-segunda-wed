alert("script.js cargado correctamente");

let clics = 0;

function modoOscuro() {
  document.body.classList.toggle("oscuro");
}

function sumarClic() {
  clics = clics + 1;
  document.getElementById("contador").innerText = "Clics: " + clics;
}
