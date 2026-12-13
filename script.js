const ESP32_URL = "http://192.168.137.67";
const INTERVALO_ACTUALIZACION = 3000;
const MAX_PUNTOS_GRAFICA = 20;

let historialTemperatura = [];
let actualizando = false;
let conexionAnterior = false;
let reinicioEnCurso = false;
let generacionConexion = 0;

// =============================================
// CONTROL DE LEDS
// PREPARADO PARA 3 LEDS
// =============================================

let estadoLed1 = false;
let controlandoLed1 = false;

// =====================================
// FUNCIONES AUXILIARES
// =====================================

function mostrarActividad(numero) {

    const seccion = document.getElementById(
        "actividad" + numero
    );

    if (seccion) {
        seccion.hidden = false;
    }
}

function actualizarTexto(id, valor) {

    const elemento = document.getElementById(id);

    if (
        elemento &&
        valor !== undefined &&
        valor !== null
    ) {
        elemento.textContent = valor;
    }
}

function obtenerIdentificador() {

    let identificador = localStorage.getItem(
        "visitante_esp32"
    );

    if (!identificador) {

        identificador =
            window.crypto && crypto.randomUUID
                ? crypto.randomUUID()
                : "visitante-" + Date.now() + "-" +
                  Math.random().toString(36).substring(2);

        localStorage.setItem(
            "visitante_esp32",
            identificador
        );
    }

    return identificador;
}

// =============================================
// CONTROL DEL LED 1
// =============================================

function actualizarEstadoLed1(encendido) {

    estadoLed1 = Boolean(encendido);

    const indicador = document.getElementById(
        "indicadorLed1"
    );

    const estado = document.getElementById(
        "estadoLed1"
    );

    const boton = document.getElementById(
        "botonLed1"
    );

    if (!indicador || !estado || !boton) {
        return;
    }

    if (estadoLed1) {

        indicador.className = "led encendido";
        estado.textContent = "Encendido";
        boton.textContent = "Apagar LED";

    } else {

        indicador.className = "led apagado";
        estado.textContent = "Apagado";
        boton.textContent = "Encender LED";
    }
}

async function controlarLed1() {

    if (controlandoLed1) {
        return;
    }

    controlandoLed1 = true;

    const boton = document.getElementById(
        "botonLed1"
    );

    if (boton) {
        boton.disabled = true;
    }

    try {

        const accion = estadoLed1 ? "off" : "on";

        const respuesta = await fetch(
            ESP32_URL + "/led/1/" + accion,
            {
                method: "GET",
                cache: "no-store"
            }
        );

        if (!respuesta.ok) {
            throw new Error("No se pudo controlar el LED");
        }

        const datos = await respuesta.json();

        actualizarEstadoLed1(datos.led1);

    } catch (error) {

        console.log("Error al controlar LED:", error);

        actualizarTexto(
            "conexion",
            "No se pudo cambiar el estado del LED"
        );

    } finally {

        controlandoLed1 = false;

        if (boton) {
            boton.disabled = false;
        }
    }
}

function prepararControlLed1() {

    const boton = document.getElementById(
        "botonLed1"
    );

    if (!boton) {
        console.error("No se encontró el botón del LED 1");
        return;
    }

    if (boton.dataset.configurado !== "true") {

        boton.addEventListener(
            "click",
            controlarLed1
        );

        boton.dataset.configurado = "true";
    }
}

// =============================================
// ACTIVIDAD 1: SENSORES, FECHA Y HORA
// =============================================

function actualizarSensores(datos) {

    if (datos.temperatura !== undefined) {

        actualizarTexto(
            "temperatura",
            Number(datos.temperatura).toFixed(1) + " °C"
        );
    }

    if (datos.humedad !== undefined) {

        actualizarTexto(
            "humedad",
            Number(datos.humedad).toFixed(1) + " %"
        );
    }

    if (datos.presion !== undefined) {

        actualizarTexto(
            "presion",
            Number(datos.presion).toFixed(1) + " hPa"
        );
    }

    if (datos.fecha && datos.hora) {

        actualizarTexto("fecha", datos.fecha);
        actualizarTexto("hora", datos.hora);

        actualizarTexto(
            "actualizacion",
            "Última actualización: " +
            datos.fecha + " " + datos.hora
        );

    } else {

        actualizarTexto("fecha", "--/--/----");
        actualizarTexto("hora", "--:--:--");

        actualizarTexto(
            "actualizacion",
            "Fecha y hora no sincronizadas"
        );
    }
}

// =============================================
// ACTUALIZAR ESTADO DE LOS LEDS DESDE LA API
// =============================================

function actualizarLeds(datos) {

    if (!datos.leds) {
        return;
    }

    if (datos.leds.led1 !== undefined) {
        actualizarEstadoLed1(datos.leds.led1);
    }
}

// =============================================
// ACTIVIDAD 2: INFORMACIÓN WIFI
// =============================================

function actualizarConexion(datos) {

    if (
        datos.ip !== undefined &&
        datos.ssid !== undefined &&
        datos.rssi !== undefined
    ) {

        actualizarTexto("ip", datos.ip);
        actualizarTexto("ssid", datos.ssid);
        actualizarTexto("rssi", datos.rssi + " dBm");

        mostrarActividad(2);
    }
}

// =============================================
// ACTIVIDAD 3: CONTADOR DE VISITANTES
// =============================================

function actualizarVisitas(datos) {

    if (datos.visitas !== undefined) {
        actualizarTexto("visitas", datos.visitas);
    }

    mostrarActividad(3);
}

async function registrarVisita() {

    try {

        const identificador = obtenerIdentificador();

        const respuesta = await fetch(
            ESP32_URL + "/visita",
            {
                method: "POST",

                headers: {
                    "Content-Type": "text/plain"
                },

                body: JSON.stringify({
                    id: identificador
                }),

                cache: "no-store"
            }
        );

        if (!respuesta.ok) {
            throw new Error("No se pudo registrar la visita");
        }

        const datos = await respuesta.json();

        actualizarVisitas(datos);

        return true;

    } catch (error) {

        console.log("Error al registrar visita:", error);
        return false;
    }
}

// =============================================
// ACTIVIDAD 4: REINICIAR ESP32
// =============================================

async function reiniciarESP32() {

    const confirmar = confirm(
        "¿Estás segura de que deseas reiniciar el ESP32?"
    );

    if (!confirmar) {
        return;
    }

    const boton = document.getElementById(
        "reiniciar"
    );

    if (boton) {

        boton.disabled = true;
        boton.textContent = "Reiniciando...";
    }

    actualizarTexto(
        "conexion",
        "El ESP32 se está reiniciando..."
    );

    // Invalidar cualquier consulta que hubiera comenzado antes del reinicio.
    generacionConexion += 1;
    conexionAnterior = false;

    // Pausar las consultas mientras se solicita el reinicio.
    reinicioEnCurso = true;

    try {

        await fetch(
            ESP32_URL + "/reiniciar",
            {
                method: "POST",

                headers: {
                    "Content-Type": "text/plain"
                },

                cache: "no-store"
            }
        );

    } catch (error) {

        console.log(
            "Conexión interrumpida durante el reinicio:",
            error
        );
    }

    // La próxima respuesta de /api se considerará una reconexión.
    // En ese momento se volverá a registrar este navegador.
    conexionAnterior = false;
    reinicioEnCurso = false;

    actualizarTexto(
        "conexion",
        "Reinicio solicitado. Esperando conexión..."
    );

    setTimeout(() => {

        if (boton) {

            boton.disabled = false;
            boton.textContent = "Reiniciar ESP32";
        }

    }, 10000);
}

function prepararBotonReinicio() {

    const seccion = document.getElementById(
        "actividad4"
    );

    if (!seccion) {

        console.error("No se encontró la sección actividad4");
        return;
    }

    const boton = document.getElementById(
        "reiniciar"
    );

    if (!boton) {

        console.error("No se encontró el botón reiniciar");
        return;
    }

    mostrarActividad(4);

    if (boton.dataset.configurado !== "true") {

        boton.addEventListener(
            "click",
            reiniciarESP32
        );

        boton.dataset.configurado = "true";
    }
}

// =============================================
// ACTIVIDAD 5: INDICADOR Y GRÁFICA DE TEMPERATURA
// =============================================

function actualizarGrafica(temperatura) {

    const valor = Number(temperatura);

    if (!Number.isFinite(valor)) {
        return;
    }

    historialTemperatura.push(valor);

    if (historialTemperatura.length > MAX_PUNTOS_GRAFICA) {
        historialTemperatura.shift();
    }

    const seccion = document.getElementById(
        "actividad5"
    );

    const indicador = document.getElementById(
        "barraTemperatura"
    );

    if (!seccion || !indicador) {
        return;
    }

    indicador.textContent = valor.toFixed(1) + " °C";

    let grafica = document.getElementById(
        "graficaTemperatura"
    );

    if (!grafica) {

        grafica = document.createElement("div");

        grafica.id = "graficaTemperatura";

        grafica.style.display = "flex";
        grafica.style.alignItems = "flex-end";
        grafica.style.gap = "5px";
        grafica.style.height = "130px";
        grafica.style.padding = "10px";
        grafica.style.marginTop = "15px";
        grafica.style.borderBottom = "1px solid #999";

        seccion.appendChild(grafica);
    }

    grafica.innerHTML = "";

    const minimo = Math.min(...historialTemperatura);
    const maximo = Math.max(...historialTemperatura);

    const rango = Math.max(maximo - minimo, 1);

    historialTemperatura.forEach(valorHistorial => {

        const barra = document.createElement("div");

        const altura =
            25 + ((valorHistorial - minimo) / rango) * 90;

        barra.style.flex = "1";
        barra.style.minWidth = "4px";
        barra.style.height = altura + "px";
        barra.style.background = "#43875a";
        barra.style.borderRadius = "4px 4px 0 0";

        barra.title = valorHistorial.toFixed(1) + " °C";

        grafica.appendChild(barra);
    });

    mostrarActividad(5);
}

// =============================================
// ACTIVIDAD 6: REGISTRO DE EVENTOS
// =============================================

function actualizarEventos(datos) {

    if (!Array.isArray(datos.eventos)) {
        return;
    }

    const contenedor = document.getElementById(
        "registroEventos"
    );

    if (!contenedor) {
        return;
    }

    contenedor.innerHTML = "";

    if (datos.eventos.length === 0) {

        const elemento = document.createElement("li");

        elemento.textContent = "Sin eventos registrados";

        contenedor.appendChild(elemento);

    } else {

        datos.eventos.forEach(evento => {

            const elemento = document.createElement("li");

            if (typeof evento === "string") {

                elemento.textContent = evento;

            } else {

                elemento.textContent =
                    (evento.hora || "--:--:--") +
                    " | Temperatura: " +
                    (evento.temperatura ?? "Sin dato") +
                    " °C | LED: " +
                    (evento.estado_led || "Sin dato") +
                    " | IP: " +
                    (evento.ip || "Sin dato");
            }

            contenedor.appendChild(elemento);
        });
    }

    mostrarActividad(6);
}

// =============================================
// ACTIVIDAD 7: DISEÑO ADAPTABLE
// =============================================

// Esta actividad se controla mediante style.css.
// No requiere funciones adicionales de JavaScript.

// =============================================
// ACTIVIDAD 8: DIAGNÓSTICO DEL ESP32
// =============================================

function actualizarDiagnostico(datos) {

    const campos = {

        memoria: ["memoria", "memoria_libre"],

        tiempoActivo: ["tiempoActivo", "uptime"],

        mac: ["mac"],

        estadoWifi: ["estadoWifi", "estado_wifi"],

        clientes: ["clientes"]
    };

    let hayDatos = false;

    for (const [id, nombres] of Object.entries(campos)) {

        for (const nombre of nombres) {

            if (datos[nombre] !== undefined) {

                actualizarTexto(id, datos[nombre]);

                hayDatos = true;

                break;
            }
        }
    }

    if (hayDatos) {
        mostrarActividad(8);
    }
}

// =============================================
// ACTUALIZACIÓN GENERAL DEL MONITOR
// =============================================

async function actualizarDatos() {

    if (actualizando || reinicioEnCurso) {
        return;
    }

    actualizando = true;
    const generacionActual = generacionConexion;

    try {

        const respuesta = await fetch(
            ESP32_URL + "/api",
            {
                cache: "no-store"
            }
        );

        if (!respuesta.ok) {
            throw new Error("Error al recibir datos del ESP32");
        }

        const datos = await respuesta.json();

        actualizarTexto(
            "conexion",
            "ESP32 conectado correctamente"
        );

        // ACTIVIDAD 1
        actualizarSensores(datos);

        // CONTROL DE LEDS
        actualizarLeds(datos);

        // ACTIVIDAD 2
        actualizarConexion(datos);

        // ACTIVIDAD 3
        actualizarVisitas(datos);

        // ACTIVIDAD 5
        if (datos.temperatura !== undefined) {
            actualizarGrafica(datos.temperatura);
        }

        // ACTIVIDAD 6
        actualizarEventos(datos);

        // ACTIVIDAD 8
        actualizarDiagnostico(datos);

        // Registrar el navegador al conectarse por primera vez o
        // después de que el ESP32 haya reiniciado.
        if (
            generacionActual === generacionConexion &&
            !reinicioEnCurso &&
            !conexionAnterior
        ) {

            const visitaRegistrada = await registrarVisita();

            if (
                visitaRegistrada &&
                generacionActual === generacionConexion
            ) {
                conexionAnterior = true;
            }
        }

    } catch (error) {

        // Una consulta fallida indica que el ESP32 puede estar reiniciándose.
        if (generacionActual === generacionConexion) {
            conexionAnterior = false;
        }

        actualizarTexto(
            "conexion",
            "No se pudo conectar con el ESP32"
        );

        console.log("Error de actualización:", error);

    } finally {

        actualizando = false;
    }
}

// =============================================
// INICIALIZACIÓN
// =============================================

function iniciarMonitor() {

    // Preparar control del LED 1
    prepararControlLed1();

    // Mostrar contador y botón desde el inicio
    mostrarActividad(3);

    prepararBotonReinicio();

    // La visita se registra después de la primera respuesta correcta de /api.
    // También se volverá a registrar automáticamente tras una reconexión.

    // Primera lectura
    actualizarDatos();

    // Actualización periódica
    setInterval(
        actualizarDatos,
        INTERVALO_ACTUALIZACION
    );
}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        iniciarMonitor
    );

} else {

    iniciarMonitor();
}
