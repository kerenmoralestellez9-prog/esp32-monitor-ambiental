const ESP32_URL = "http://192.168.137.67";
const INTERVALO_ACTUALIZACION = 3000;
const MAX_PUNTOS_GRAFICA = 20;

let historialTemperatura = [];


// FUNCIONES AUXILIARES


function mostrarActividad(numero) {
    const seccion = document.getElementById("actividad" + numero);
    if (seccion) seccion.hidden = false;
}

function actualizarTexto(id, valor) {
    const elemento = document.getElementById(id);

    if (elemento && valor !== undefined && valor !== null) {
        elemento.textContent = valor;
    }
}

function obtenerIdentificador() {
    let identificador = localStorage.getItem("visitante_esp32");

    if (!identificador) {
        identificador = (
            window.crypto && crypto.randomUUID
                ? crypto.randomUUID()
                : "visitante-" + Date.now() + "-" +
                  Math.random().toString(36).substring(2)
        );

        localStorage.setItem("visitante_esp32", identificador);
    }

    return identificador;
}

// =====================================================
// ACTIVIDAD 1
// =====================================================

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
            "Última actualización: " + datos.fecha + " " + datos.hora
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

// =====================================================
// ACTIVIDAD 2
// =====================================================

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

// =====================================================
// ACTIVIDAD 3
// =====================================================

async function registrarVisita() {

    try {
        const identificador = obtenerIdentificador();

        const respuesta = await fetch(ESP32_URL + "/visita", {
            method: "POST",
            headers: {
                "Content-Type": "text/plain"
            },
            body: JSON.stringify({ id: identificador }),
            cache: "no-store"
        });

        if (!respuesta.ok) {
            throw new Error("No se pudo registrar la visita");
        }

        const datos = await respuesta.json();

        actualizarTexto("visitas", datos.visitas);
        mostrarActividad(3);

    } catch (error) {
        console.log("Error al registrar visita:", error);
    }
}

// =====================================================
// ACTIVIDAD 4
// =====================================================

function crearBotonReinicio() {

    // Buscar la sección de la actividad 4.
    let seccion = document.getElementById("actividad4");

    // Si no existe, crearla automáticamente.
    if (!seccion) {
        seccion = document.createElement("section");
        seccion.id = "actividad4";
        document.body.appendChild(seccion);
    }

    seccion.hidden = false;

    // Crear un título si no existe.
    if (!seccion.querySelector("h2")) {
        const titulo = document.createElement("h2");
        titulo.textContent = "Actividad 4: Reinicio del ESP32";
        seccion.appendChild(titulo);
    }

    // Evitar crear botones duplicados.
    let boton = document.getElementById("reiniciar");

    if (!boton) {
        boton = document.createElement("button");
        boton.id = "reiniciar";
        boton.type = "button";
        boton.textContent = "Reiniciar ESP32";

        boton.style.backgroundColor = "#287a48";
        boton.style.color = "#ffffff";
        boton.style.border = "none";
        boton.style.padding = "13px 22px";
        boton.style.borderRadius = "8px";
        boton.style.fontSize = "16px";
        boton.style.fontWeight = "bold";
        boton.style.cursor = "pointer";
        boton.style.margin = "12px 0";

        seccion.appendChild(boton);
    }

    boton.addEventListener("click", reiniciarESP32);
}

async function reiniciarESP32() {

    const confirmar = confirm(
        "¿Estás segura de que deseas reiniciar el ESP32?"
    );

    if (!confirmar) return;

    const boton = document.getElementById("reiniciar");

    if (boton) {
        boton.disabled = true;
        boton.textContent = "Reiniciando...";
    }

    actualizarTexto(
        "conexion",
        "El ESP32 se está reiniciando..."
    );

    try {
        await fetch(ESP32_URL + "/reiniciar", {
            method: "POST",
            headers: {
                "Content-Type": "text/plain"
            },
            cache: "no-store"
        });

    } catch (error) {
        // La conexión puede interrumpirse al reiniciar.
        console.log("Conexión interrumpida durante el reinicio:", error);
    }

    actualizarTexto(
        "conexion",
        "Reinicio solicitado. Esperando al ESP32..."
    );

    setTimeout(() => {
        if (boton) {
            boton.disabled = false;
            boton.textContent = "Reiniciar ESP32";
        }
    }, 10000);
}

// =====================================================
// ACTIVIDAD 5
// =====================================================

function prepararGrafica() {

    const seccion = document.getElementById("actividad5");
    if (!seccion) return;

    let grafica = document.getElementById("graficaTemperatura");

    if (!grafica) {
        grafica = document.createElement("div");
        grafica.id = "graficaTemperatura";
        grafica.style.width = "100%";
        grafica.style.marginTop = "15px";
        seccion.appendChild(grafica);
    }
}

function actualizarGrafica(temperatura) {

    if (
        temperatura === undefined ||
        !Number.isFinite(Number(temperatura))
    ) return;

    historialTemperatura.push(Number(temperatura));

    if (historialTemperatura.length > MAX_PUNTOS_GRAFICA) {
        historialTemperatura.shift();
    }

    prepararGrafica();

    const grafica = document.getElementById("graficaTemperatura");
    if (!grafica) return;

    grafica.innerHTML = "";

    const titulo = document.createElement("p");
    titulo.textContent = "Historial de temperatura";
    grafica.appendChild(titulo);

    const valores = document.createElement("div");

    valores.style.display = "flex";
    valores.style.alignItems = "flex-end";
    valores.style.gap = "5px";
    valores.style.height = "150px";
    valores.style.padding = "10px";
    valores.style.borderBottom = "1px solid #999";

    const minimo = Math.min(...historialTemperatura);
    const maximo = Math.max(...historialTemperatura);
    const rango = Math.max(maximo - minimo, 1);

    historialTemperatura.forEach(valor => {

        const barra = document.createElement("div");
        const altura = 25 + ((valor - minimo) / rango) * 100;

        barra.style.flex = "1";
        barra.style.minWidth = "4px";
        barra.style.height = altura + "px";
        barra.style.background = "#43875a";
        barra.style.borderRadius = "4px 4px 0 0";
        barra.title = valor.toFixed(1) + " °C";

        valores.appendChild(barra);
    });

    grafica.appendChild(valores);

    const ultimo = document.createElement("p");
    ultimo.textContent =
        "Temperatura actual: " + Number(temperatura).toFixed(1) + " °C";

    grafica.appendChild(ultimo);

    mostrarActividad(5);
}

// =====================================================
// ACTIVIDAD 6
// =====================================================

function actualizarEventos(datos) {

    if (!Array.isArray(datos.eventos)) return;

    const contenedor = document.getElementById("registroEventos");
    if (!contenedor) return;

    contenedor.innerHTML = "";

    if (datos.eventos.length === 0) {
        contenedor.textContent = "No hay eventos registrados.";
    } else {

        datos.eventos.forEach(evento => {

            const elemento = document.createElement("div");

            elemento.style.padding = "8px";
            elemento.style.marginBottom = "6px";
            elemento.style.borderBottom = "1px solid #ddd";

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


// =====================================================
// ACTIVIDAD 8
// =====================================================

function actualizarDiagnostico(datos) {

    let hayDatos = false;

    const campos = {
        memoria: ["memoria", "memoria_libre"],
        tiempoActivo: ["tiempoActivo", "uptime"],
        mac: ["mac"],
        estadoWifi: ["estadoWifi", "estado_wifi"],
        clientes: ["clientes"]
    };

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

// =====================================================
// FUNCIÓN PRINCIPAL: ACTUALIZAR LA PÁGINA
// =====================================================

async function actualizarDatos() {

    try {

        const respuesta = await fetch(
            ESP32_URL + "/api",
            { cache: "no-store" }
        );

        if (!respuesta.ok) {
            throw new Error("Error al recibir datos del ESP32");
        }

        const datos = await respuesta.json();

        actualizarTexto(
            "conexion",
            "ESP32 conectado correctamente"
        );

        // Actividades 1, 2, 3, 5, 6 y 8.
        actualizarSensores(datos);
        actualizarConexion(datos);
        actualizarTexto("visitas", datos.visitas);
        actualizarGrafica(datos.temperatura);
        actualizarEventos(datos);
        actualizarDiagnostico(datos);

        if (datos.visitas !== undefined) {
            mostrarActividad(3);
        }

    } catch (error) {

        actualizarTexto(
            "conexion",
            "No se pudo conectar con el ESP32"
        );

        console.log("Error de actualización:", error);
    }
}

// =====================================================
// INICIALIZACIÓN GENERAL
// =====================================================

function iniciarMonitor() {

    // Crear y mostrar el botón de la actividad 4.
    crearBotonReinicio();

    // Registrar visitante.
    registrarVisita();

    // Primera lectura de sensores.
    actualizarDatos();

    // Actualizaciones periódicas.
    setInterval(
        actualizarDatos,
        INTERVALO_ACTUALIZACION
    );
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciarMonitor);
} else {
    iniciarMonitor();
}
