const ESP32_URL = "http://192.168.137.67";

const INTERVALO_ACTUALIZACION = 3000;
const MAX_PUNTOS_GRAFICA = 20;

// =====================================================
// VARIABLES GENERALES
// =====================================================

let historialTemperatura = [];
let ultimaCantidadEventos = 0;

// =====================================================
// FUNCIONES AUXILIARES
// =====================================================

function mostrarActividad(numero) {
    const seccion = document.getElementById("actividad" + numero);

    if (seccion) {
        seccion.hidden = false;
    }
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
// ACTIVIDAD 1: FECHA, HORA Y SENSORES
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

// =====================================================
// ACTIVIDAD 2: INFORMACIÓN DE CONEXIÓN WIFI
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
// ACTIVIDAD 3: CONTADOR DE VISITANTES
// =====================================================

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

        actualizarTexto("visitas", datos.visitas);
        mostrarActividad(3);

    } catch (error) {
        console.log("Error al registrar visitante:", error);
    }
}

function actualizarVisitas(datos) {

    if (datos.visitas !== undefined) {
        actualizarTexto("visitas", datos.visitas);
        mostrarActividad(3);
    }
}

// =====================================================
// ACTIVIDAD 4: REINICIAR ESP32
// =====================================================

async function reiniciarESP32() {

    const confirmar = confirm(
        "¿Estás segura de que deseas reiniciar el ESP32?"
    );

    if (!confirmar) {
        return;
    }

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
        const respuesta = await fetch(
            ESP32_URL + "/reiniciar",
            {
                method: "POST",
                headers: {
                    "Content-Type": "text/plain"
                },
                cache: "no-store"
            }
        );

        if (!respuesta.ok) {
            throw new Error("Respuesta no válida");
        }

    } catch (error) {
        // Es normal que la conexión se interrumpa
        // cuando el ESP32 se reinicia.

        console.log("Solicitud de reinicio enviada:", error);
    }

    actualizarTexto(
        "conexion",
        "Reiniciando. Espera a que el ESP32 vuelva a conectarse."
    );

    setTimeout(() => {
        if (boton) {
            boton.disabled = false;
            boton.textContent = "Reiniciar ESP32";
        }
    }, 10000);
}

// =====================================================
// ACTIVIDAD 5: GRÁFICA DE TEMPERATURA
// =====================================================

function prepararGrafica() {

    const seccion = document.getElementById("actividad5");

    if (!seccion) {
        return;
    }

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

    if (temperatura === undefined || !Number.isFinite(Number(temperatura))) {
        return;
    }

    historialTemperatura.push(Number(temperatura));

    if (historialTemperatura.length > MAX_PUNTOS_GRAFICA) {
        historialTemperatura.shift();
    }

    prepararGrafica();

    const grafica = document.getElementById("graficaTemperatura");

    if (!grafica) {
        return;
    }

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

    historialTemperatura.forEach((valor, indice) => {

        const barra = document.createElement("div");

        const minimo = Math.min(...historialTemperatura);
        const maximo = Math.max(...historialTemperatura);
        const rango = Math.max(maximo - minimo, 1);

        const altura = 25 + ((valor - minimo) / rango) * 100;

        barra.style.flex = "1";
        barra.style.minWidth = "4px";
        barra.style.height = altura + "px";
        barra.style.background = "#43875a";
        barra.style.borderRadius = "4px 4px 0 0";
        barra.style.position = "relative";

        barra.title = valor.toFixed(1) + " °C";

        valores.appendChild(barra);
    });

    grafica.appendChild(valores);

    const ultimo = document.createElement("p");

    ultimo.textContent =
        "Temperatura actual: " +
        Number(temperatura).toFixed(1) + " °C";

    grafica.appendChild(ultimo);

    mostrarActividad(5);
}

// =====================================================
// ACTIVIDAD 6: REGISTRO DE EVENTOS
// =====================================================

function actualizarEventos(datos) {

    const eventos = datos.eventos;

    if (!Array.isArray(eventos)) {
        return;
    }

    const contenedor = document.getElementById("registroEventos");

    if (!contenedor) {
        return;
    }

    contenedor.innerHTML = "";

    if (eventos.length === 0) {
        contenedor.textContent = "No hay eventos registrados.";
    } else {

        eventos.forEach(evento => {

            const elemento = document.createElement("div");

            elemento.style.padding = "8px";
            elemento.style.marginBottom = "6px";
            elemento.style.borderBottom = "1px solid #ddd";

            if (typeof evento === "string") {
                elemento.textContent = evento;
            } else {
                const hora = evento.hora || "--:--:--";
                const temperatura =
                    evento.temperatura !== undefined
                        ? evento.temperatura + " °C"
                        : "Sin dato";

                const estado = evento.estado_led || "Sin dato";
                const ip = evento.ip || "Sin dato";

                elemento.textContent =
                    hora +
                    " | Temperatura: " + temperatura +
                    " | LED: " + estado +
                    " | IP: " + ip;
            }

            contenedor.appendChild(elemento);
        });
    }

    ultimaCantidadEventos = eventos.length;
    mostrarActividad(6);
}

// =====================================================
// ACTIVIDAD 7: DISEÑO ADAPTABLE
// =====================================================

// La adaptación a celulares y computadoras se realiza
// mediante CSS. No necesita una función JavaScript.

// =====================================================
// ACTIVIDAD 8: DIAGNÓSTICO DEL ESP32
// =====================================================

function actualizarDiagnostico(datos) {

    let hayDatos = false;

    if (datos.memoria !== undefined) {
        actualizarTexto("memoria", datos.memoria);
        hayDatos = true;
    } else if (datos.memoria_libre !== undefined) {
        actualizarTexto("memoria", datos.memoria_libre);
        hayDatos = true;
    }

    if (datos.tiempoActivo !== undefined) {
        actualizarTexto("tiempoActivo", datos.tiempoActivo);
        hayDatos = true;
    } else if (datos.uptime !== undefined) {
        actualizarTexto("tiempoActivo", datos.uptime);
        hayDatos = true;
    }

    if (datos.mac !== undefined) {
        actualizarTexto("mac", datos.mac);
        hayDatos = true;
    }

    if (datos.estadoWifi !== undefined) {
        actualizarTexto("estadoWifi", datos.estadoWifi);
        hayDatos = true;
    } else if (datos.estado_wifi !== undefined) {
        actualizarTexto("estadoWifi", datos.estado_wifi);
        hayDatos = true;
    }

    if (datos.clientes !== undefined) {
        actualizarTexto("clientes", datos.clientes);
        hayDatos = true;
    }

    if (hayDatos) {
        mostrarActividad(8);
    }
}

// =====================================================
// FUNCIÓN PRINCIPAL: ACTUALIZAR TODA LA PÁGINA
// =====================================================

async function actualizarDatos() {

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

        // Estado general de conexión
        actualizarTexto(
            "conexion",
            "ESP32 conectado correctamente"
        );

        // Actividad 1
        actualizarSensores(datos);

        // Actividad 2
        actualizarConexion(datos);

        // Actividad 3
        actualizarVisitas(datos);

        // Actividad 5
        actualizarGrafica(datos.temperatura);

        // Actividad 6
        actualizarEventos(datos);

        // Actividad 8
        actualizarDiagnostico(datos);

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

document.addEventListener("DOMContentLoaded", () => {

    // Actividad 4: botón de reinicio
    const botonReiniciar = document.getElementById("reiniciar");

    if (botonReiniciar) {
        botonReiniciar.addEventListener(
            "click",
            reiniciarESP32
        );
    }

    // Actividad 3: registrar visitante
    registrarVisita();

    // Obtener información inicial
    actualizarDatos();

    // Actualizar información periódicamente
    setInterval(
        actualizarDatos,
        INTERVALO_ACTUALIZACION
    );

});
