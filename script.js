const ESP32_URL = "http://192.168.137.67";

// =================================
// IDENTIFICAR AL VISITANTE
// =================================

function obtenerIdentificador() {

    let identificador = localStorage.getItem("visitante_esp32");

    if (!identificador) {

        identificador = crypto.randomUUID();

        localStorage.setItem(
            "visitante_esp32",
            identificador
        );
    }

    return identificador;
}

// =================================
// REGISTRAR VISITA
// =================================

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

        console.log("Error al registrar visita:", error);
    }
}

// =================================
// FUNCIONES AUXILIARES
// =================================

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

    if (elemento && valor !== undefined && valor !== null) {
        elemento.textContent = valor;
    }
}

// =================================
// ACTUALIZAR DATOS DEL ESP32
// =================================

async function actualizarDatos() {

    try {

        const respuesta = await fetch(
            ESP32_URL + "/api",
            {
                cache: "no-store"
            }
        );

        if (!respuesta.ok) {
            throw new Error("Error al recibir datos");
        }

        const datos = await respuesta.json();

        // VARIABLES AMBIENTALES

        actualizarTexto(
            "temperatura",
            Number(datos.temperatura).toFixed(1) + " °C"
        );

        actualizarTexto(
            "humedad",
            Number(datos.humedad).toFixed(1) + " %"
        );

        actualizarTexto(
            "presion",
            Number(datos.presion).toFixed(1) + " hPa"
        );

        // FECHA Y HORA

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

        // ESTADO DE CONEXIÓN

        actualizarTexto(
            "conexion",
            "ESP32 conectado correctamente"
        );

        // ACTIVIDAD 2: INFORMACIÓN DE RED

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

        // ACTIVIDAD 3: CONTADOR DE VISITANTES

        if (datos.visitas !== undefined) {

            actualizarTexto("visitas", datos.visitas);

            mostrarActividad(3);
        }

    } catch (error) {

        actualizarTexto(
            "conexion",
            "No se pudo conectar con el ESP32"
        );

        console.log("Error:", error);
    }
}

// =================================
// INICIAR SISTEMA
// =================================

// Registrar una visita al abrir la página
registrarVisita();

// Primera lectura de sensores
actualizarDatos();

// Actualizar sensores cada 3 segundos
setInterval(actualizarDatos, 3000);
