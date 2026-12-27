/* =====================================================
   DATOS DEL NEGOCIO: lo único que hace falta tocar
   ===================================================== */

// COMPLETAR: número de WhatsApp con 549 adelante, sin espacios ni signos.
// Ejemplo: "5491122334455". Con el número cargado, el mensaje llega escrito.
// Mientras esté vacío, la web copia el mensaje y abre el enlace de su Instagram.
const WHATSAPP_NUMERO = "";
const WHATSAPP_ENLACE = "https://wa.link/noywuv";

const PIEZAS = ["Anillos", "Aros", "Cadenas y dijes", "Pulseras", "Alianzas", "Relojes"];
const MOMENTOS = ["Compromiso", "Casamiento", "Aniversario", "15 años", "Cumpleaños", "Recibida", "Un regalo para mí"];

/* =====================================================
   De acá para abajo es el funcionamiento de la web
   ===================================================== */
const buscar = (selector, desde = document) => desde.querySelector(selector);
const buscarTodos = (selector, desde = document) => [...desde.querySelectorAll(selector)];
const menosMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Avisa a Google Analytics cuando esté instalado. Si no está, no hace nada.
function medir(accion, datos = {}) {
  if (typeof window.gtag === "function") window.gtag("event", accion, datos);
}

/* ---------- La piedra de ámbar ----------
   ambar-luz.webp tiene 12 fotos de la misma piedra con la luz en
   distintos lugares. Mezclándolas, la luz parece moverse adentro. */
const CUADROS = 12, COLUMNAS = 4, LADO = 720;
const laminaLuz = new Image();

class Ambar {
  constructor(caja) {
    this.caja = caja;
    this.lienzo = buscar("canvas", caja);
    this.pincel = this.lienzo.getContext("2d");
    this.agujas = {};
    ["hora", "minuto", "segundo"].forEach((n) => (this.agujas[n] = buscar("." + n, caja)));
    this.luz = this.luzMeta = 1;
    this.ultimaLuz = null;
    this.visible = false;
    new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) despertar();
    }).observe(caja);
  }

  pintarLuz(posicion) {
    if (!laminaLuz.complete || !laminaLuz.naturalWidth) return;
    const p = ((posicion % CUADROS) + CUADROS) % CUADROS;
    if (this.ultimaLuz !== null && Math.abs(p - this.ultimaLuz) < 0.004) return;
    this.ultimaLuz = p;
    const a = Math.floor(p), mezcla = p - a;
    this.cuadro(a, 1);
    if (mezcla > 0.004) this.cuadro((a + 1) % CUADROS, mezcla);
    this.caja.classList.add("lista");
  }

  cuadro(i, opacidad) {
    this.pincel.globalAlpha = opacidad;
    this.pincel.drawImage(laminaLuz, (i % COLUMNAS) * LADO, Math.floor(i / COLUMNAS) * LADO, LADO, LADO, 0, 0, LADO, LADO);
  }

  girar(nombre, grados) {
    if (this.agujas[nombre]) this.agujas[nombre].style.transform = `rotate(${grados.toFixed(2)}deg)`;
  }

  marcar(minutosDelDia) {
    this.girar("hora", minutosDelDia / 2);
    this.girar("minuto", minutosDelDia * 6);
  }
}

const piedraPortada = new Ambar(buscar('[data-ambar="portada"]'));
const piedraInstante = new Ambar(buscar('[data-ambar="instante"]'));
const piedras = [piedraPortada, piedraInstante];

/* ---------- Hora real de Argentina ---------- */
const relojArgentina = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Argentina/Buenos_Aires", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
function horaArgentina() {
  const [h, m, s] = relojArgentina.format(new Date()).split(":").map(Number);
  return { minutos: h * 60 + m + s / 60, segundos: s + (menosMovimiento ? 0 : (Date.now() % 1000) / 1000) };
}

/* ---------- Movimiento ---------- */
const portada = buscar(".portada"), escena = buscar(".escena");
let puntero = 0, enMarcha = false, vuelta = 0;

addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse") puntero = (e.clientX / innerWidth - 0.5) * 3 + (e.clientY / innerHeight - 0.5) * 1.5;
}, { passive: true });

function alDesplazar() {
  if (menosMovimiento) return;
  const avance = Math.min(1, Math.max(0, scrollY / portada.offsetHeight));
  escena.style.setProperty("--avance", avance.toFixed(4));
  piedraPortada.avance = avance;
}
addEventListener("scroll", alDesplazar, { passive: true });
addEventListener("resize", alDesplazar);

function cuadroDeAnimacion(tiempo) {
  if (!piedras.some((p) => p.visible) || document.hidden) { enMarcha = false; return; }
  const ahora = horaArgentina();

  if (piedraPortada.visible) {
    piedraPortada.marcar(ahora.minutos);
    piedraPortada.girar("segundo", ahora.segundos * 6);
    if (!menosMovimiento) piedraPortada.luzMeta = 1 + tiempo / 5200 + puntero + (piedraPortada.avance || 0) * 7;
  }
  if (piedraInstante.visible) {
    vuelta = vuelta < 0.05 ? 0 : vuelta * 0.955;
    const minutos = ahora.minutos - vuelta;
    piedraInstante.marcar(minutos);
    // La luz entra desde donde apunta la aguja de la hora
    piedraInstante.luzMeta = 3 - minutos / 60;
  }
  piedras.forEach((p) => {
    if (!p.visible) return;
    p.luz += menosMovimiento ? p.luzMeta - p.luz : (p.luzMeta - p.luz) * 0.07;
    p.pintarLuz(p.luz);
  });

  if (menosMovimiento) setTimeout(() => requestAnimationFrame(cuadroDeAnimacion), 1000);
  else requestAnimationFrame(cuadroDeAnimacion);
}
function despertar() {
  if (enMarcha) return;
  enMarcha = true;
  requestAnimationFrame(cuadroDeAnimacion);
}
document.addEventListener("visibilitychange", despertar);
laminaLuz.src = "assets/ambar-luz.webp";

/* ---------- La vidriera se enciende al bajar ---------- */
if (!menosMovimiento && "IntersectionObserver" in window) {
  document.documentElement.classList.add("anima");
  const encender = new IntersectionObserver((entradas) => entradas.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("encendida"); encender.unobserve(e.target); }
  }), { threshold: 0.25 });
  buscarTodos(".pieza").forEach((p) => encender.observe(p));
}

/* ---------- Consulta ---------- */
const consulta = { piezas: new Set(), momento: "", fecha: "" };
const campoFecha = buscar("#fecha"), grabado = buscar(".grabado");
const botonEnviar = buscar("#enviar"), ayuda = buscar("#ayuda"), errorPiezas = buscar("#error-piezas");
const barra = buscar(".barra"), cuenta = buscar(".cuenta"), seccionInstante = buscar("#visita");

function crearFichas(destino, opciones, alTocar) {
  opciones.forEach((opcion) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "ficha"; b.textContent = opcion; b.dataset.valor = opcion;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => { alTocar(opcion); actualizar(); });
    buscar(destino).append(b);
  });
}
function alternarPieza(pieza) {
  if (consulta.piezas.has(pieza)) consulta.piezas.delete(pieza);
  else { consulta.piezas.add(pieza); medir("elegir_pieza", { pieza }); }
}
crearFichas("#fichas-piezas", PIEZAS, alternarPieza);
crearFichas("#fichas-momentos", MOMENTOS, (m) => (consulta.momento = consulta.momento === m ? "" : m));
buscarTodos(".pieza").forEach((b) => b.addEventListener("click", () => { alternarPieza(b.dataset.pieza); actualizar(); }));

campoFecha.addEventListener("input", () => { consulta.fecha = campoFecha.value;
  if (fechaValida() && !menosMovimiento) vuelta = 720; // las agujas dan la vuelta hasta ese día
  actualizar();
});
campoFecha.min = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());

const piezasElegidas = () => PIEZAS.filter((p) => consulta.piezas.has(p));
const fechaValida = () => consulta.fecha && consulta.fecha >= campoFecha.min;

function diaElegido() {
  const [a, m, d] = consulta.fecha.split("-").map(Number);
  return new Date(a, m - 1, d).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" }).replace(",", "");
}

function escribirMensaje() {
  const lineas = ["¡Hola, Ambar! Vi la web y quiero hacer una consulta."];
  lineas.push("Busco: " + (piezasElegidas().join(", ") || "(elegí una pieza)"));
  if (consulta.momento) lineas.push("Es para: " + consulta.momento.toLowerCase().replace("un regalo para mí", "mí"));
  if (fechaValida()) lineas.push("Pienso pasar el " + diaElegido());
  lineas.push("¿Qué modelos y precios tienen?");
  return lineas.join("\n");
}

function actualizar() {
  const elegidas = piezasElegidas(), hay = elegidas.length > 0;
  buscarTodos(".pieza").forEach((b) => {
    const si = consulta.piezas.has(b.dataset.pieza);
    b.setAttribute("aria-pressed", si);
    buscar(".pieza-estado", b).textContent = si ? "Sumado" : "Sumar";
  });
  buscarTodos("#fichas-piezas .ficha").forEach((b) => b.setAttribute("aria-pressed", consulta.piezas.has(b.dataset.valor)));
  buscarTodos("#fichas-momentos .ficha").forEach((b) => b.setAttribute("aria-pressed", consulta.momento === b.dataset.valor));

  cuenta.hidden = !hay; cuenta.textContent = elegidas.length;
  buscar(".barra-texto").textContent = elegidas.join(", ");
  mostrarBarra();
  if (hay) errorPiezas.hidden = true;

  grabado.textContent = fechaValida() ? `Nos vemos el ${diaElegido()}.` : "¿Qué día pasás por el local?";
  if (consulta.fecha && !fechaValida()) avisar("Esa fecha ya pasó: elegí una a partir de hoy.");
  else avisar(WHATSAPP_NUMERO ? "Se abre WhatsApp con el mensaje escrito. Lo revisás y lo mandás vos." : "Copiamos el mensaje y abrimos WhatsApp para que lo pegues.", false);

  const texto = escribirMensaje();
  buscar("#mensaje").textContent = texto;
  botonEnviar.href = WHATSAPP_NUMERO ? `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(texto)}` : WHATSAPP_ENLACE;
}
function avisar(texto, destacado = true) {
  ayuda.textContent = texto;
  ayuda.classList.toggle("aviso", destacado);
}

function copiar(texto) {
  const caja = document.createElement("textarea");
  caja.value = texto; caja.style.cssText = "position:fixed;opacity:0";
  document.body.append(caja); caja.select();
  let listo = false;
  try { listo = document.execCommand("copy"); } catch (e) { /* se intenta de la otra forma */ }
  caja.remove();
  if (!listo && navigator.clipboard) navigator.clipboard.writeText(texto).catch(() => {});
  return listo || Boolean(navigator.clipboard);
}

botonEnviar.addEventListener("click", (e) => {
  if (!consulta.piezas.size) {
    e.preventDefault();
    errorPiezas.hidden = false;
    buscar("#fichas-piezas .ficha").focus({ preventScroll: true });
    buscar("#grupo-piezas").scrollIntoView({ block: "center" });
    return;
  }
  medir("consulta_whatsapp", { piezas: piezasElegidas().join(", ") });
  if (!WHATSAPP_NUMERO) {
    avisar(copiar(escribirMensaje())
      ? "Mensaje copiado. En WhatsApp, mantené apretado el cuadro de texto y tocá Pegar."
      : "No pudimos copiarlo. Seleccioná el texto de arriba y copialo a mano.");
  }
});

/* La barra de abajo se esconde cuando ya estás en la consulta */
let enConsulta = false;
new IntersectionObserver(([e]) => { enConsulta = e.isIntersecting; mostrarBarra(); }, { rootMargin: "-20% 0px" }).observe(seccionInstante);
function mostrarBarra() { barra.hidden = enConsulta || !consulta.piezas.size; }

/* ---------- Intro: entrar al local ----------
   Se encienden las vidrieras, la cámara avanza hasta el reloj de la
   pared y ese reloj se convierte en el ámbar de la portada. */
const intro = buscar(".intro"), introFoto = buscar(".intro-foto"), introAmbar = buscar(".intro-ambar");
const FOTO = { ancho: 687, alto: 828, relojX: 305.5, relojY: 351.6, relojLado: 27 }; // dónde está el reloj en la foto
let introActiva = 0;

function cerrarIntro(rapido) {
  introActiva++;
  try { sessionStorage.setItem("ambar-intro", "1"); } catch (e) { /* sin memoria: se vuelve a mostrar */ }
  const terminar = () => { document.documentElement.classList.remove("con-intro"); intro.getAnimations().forEach((a) => a.cancel()); };
  intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: rapido ? 250 : 450, fill: "forwards" }).onfinish = terminar;
}

function correrIntro() {
  const turno = ++introActiva;
  document.documentElement.classList.add("con-intro");
  scrollTo({ top: 0, behavior: "instant" });
  alDesplazar();

  const vertical = innerWidth / innerHeight < 0.95;
  const escala = vertical ? Math.max(innerWidth / FOTO.ancho, innerHeight / FOTO.alto) : (innerHeight / FOTO.alto) * 1.12;
  const ancho = FOTO.ancho * escala, alto = FOTO.alto * escala;
  const izq = (innerWidth - ancho) / 2, arriba = (innerHeight - alto) * 0.4;
  const desde = { x: izq + FOTO.relojX * escala, y: arriba + FOTO.relojY * escala };
  const caja = piedraPortada.caja.getBoundingClientRect();
  const hasta = { x: caja.left + caja.width / 2, y: caja.top + caja.height / 2 };
  const acercar = (caja.width * 0.5) / (FOTO.relojLado * escala);

  introFoto.classList.toggle("ancha", ancho < innerWidth);
  introFoto.style.cssText = `width:${ancho}px;height:${alto}px;left:${izq}px;top:${arriba}px;transform-origin:${FOTO.relojX * escala}px ${FOTO.relojY * escala}px`;
  introAmbar.style.cssText = `width:${caja.width}px;height:${caja.width}px;left:${-caja.width / 2}px;top:${-caja.width / 2}px`;

  // Luces: titilan un instante y quedan encendidas
  const encender = (nombre, espera, largo = 420) => buscar("." + nombre, introFoto).animate(
    [{ opacity: 0 }, { opacity: 0.75, offset: 0.12 }, { opacity: 0.1, offset: 0.28 }, { opacity: 1, offset: 0.55 }, { opacity: 1 }],
    { duration: largo, delay: espera, fill: "both" });
  encender("izquierda", 250); encender("derecha", 650); encender("fondo", 1050);
  buscar(".todo", introFoto).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 1350, fill: "both" });

  const INICIO = 2000, DURACION = 2400;
  let comienzo = null;
  const entre = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  (function avanzar(ahora) {
    if (turno !== introActiva) return;
    if (ahora !== undefined) {
      comienzo ??= ahora;
      const t = entre(ahora - comienzo, INICIO, INICIO + DURACION);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const zoom = Math.pow(acercar, e);
      const x = desde.x + (hasta.x - desde.x) * e, y = desde.y + (hasta.y - desde.y) * e;
      introFoto.style.transform = `translate(${x - desde.x}px, ${y - desde.y}px) scale(${zoom})`;
      introFoto.style.opacity = 1 - entre(e, 0.5, 0.9);
      introAmbar.style.transform = `translate(${x}px, ${y}px) scale(${zoom / acercar})`;
      introAmbar.style.opacity = entre(e, 0.22, 0.55);
      if (t >= 1) { cerrarIntro(); return; }
    }
    requestAnimationFrame(avanzar);
  })();
}

buscar(".intro-saltar").addEventListener("click", () => cerrarIntro(true));
addEventListener("keydown", (e) => { if (e.key === "Escape" && document.documentElement.classList.contains("con-intro")) cerrarIntro(true); });
buscar("#volver-a-entrar").addEventListener("click", correrIntro);
if (document.documentElement.classList.contains("con-intro")) {
  // Espera la foto; si tarda más de 3 segundos, muestra la web directamente
  const foto = new Image();
  let resuelto = false;
  const seguir = (bien) => { if (resuelto) return; resuelto = true; bien ? correrIntro() : cerrarIntro(true); };
  foto.onload = () => seguir(true); foto.onerror = () => seguir(false);
  setTimeout(() => seguir(false), 3000);
  foto.src = buscar(".local-foto img").src;
}

buscarTodos("[data-medir]").forEach((a) => a.addEventListener("click", () => medir(a.dataset.medir)));
if (WHATSAPP_NUMERO) buscarTodos(".link-whatsapp").forEach((a) => (a.href = `https://wa.me/${WHATSAPP_NUMERO}`));
buscar(".local-mapa a").addEventListener("click", () => medir("como_llegar"));

actualizar();
alDesplazar();
