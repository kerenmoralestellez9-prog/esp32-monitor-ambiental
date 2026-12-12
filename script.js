const ESP32_URL = "http://192.168.137.67/api";

// =================================
// FUNCIONES AUXILIARES
// =================================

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

// =================================
// ACTUALIZAR DATOS DEL ESP32
// =================================

async function actualizarDatos() {

    try {

        const respuesta = await fetch(ESP32_URL, {
            cache: "no-store"
        });

        if (!respuesta.ok) {
            throw new Error("Error al recibir datos");
        }

        const datos = await respuesta.json();

        // ACTIVIDAD 1: VARIABLES AMBIENTALES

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

        // =================================
        // ACTIVIDAD 2: INFORMACIÓN DE RED
        // =================================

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

        // =================================
        // ACTIVIDAD 3: CONTADOR DE VISITAS
        // =================================

        if (datos.visitas !== undefined) {

            actualizarTexto("visitas", datos.visitas);

            mostrarActividad(3);
        }

        // =================================
        // ACTIVIDAD 4: REINICIO DEL ESP32
        // =================================

        if (datos.reinicio_disponible === true) {

            mostrarActividad(4);
        }

        // =================================
        // ACTIVIDAD 5: INDICADOR DE TEMPERATURA
        // =================================

        if (datos.temperatura !== undefined) {

            const temperatura = Number(datos.temperatura);

            if (Number.isFinite(temperatura)) {

                const porcentaje = Math.max(
                    0,
                    Math.min(100, temperatura * 2)
                );

                actualizarTexto(
                    "barraTemperatura",
                    "Temperatura: " +
                    temperatura.toFixed(1) +
                    " °C | Nivel: " +
                    porcentaje.toFixed(0) +
                    "%"
                );

                mostrarActividad(5);
            }
        }

        // =================================
        // ACTIVIDAD 6: REGISTRO DE EVENTOS
        // =================================

        if (Array.isArray(datos.eventos)) {

            const lista = document.getElementById(
                "registroEventos"
            );

            if (lista) {

                lista.replaceChildren();

                if (datos.eventos.length === 0) {

                    const elemento = document.createElement("li");
                    elemento.textContent = "Sin eventos registrados";
                    lista.appendChild(elemento);

                } else {

                    datos.eventos.forEach(evento => {

                        const elemento = document.createElement("li");

                        elemento.textContent =
                            typeof evento === "string"
                                ? evento
                                : JSON.stringify(evento);

                        lista.appendChild(elemento);
                    });
                }
            }

            mostrarActividad(6);
        }

        // =================================
        // ACTIVIDAD 8: DIAGNÓSTICO
        // =================================

        if (datos.diagnostico) {

            actualizarTexto(
                "memoria",
                datos.diagnostico.memoria_libre + " bytes"
            );

            actualizarTexto(
                "tiempoActivo",
                datos.diagnostico.tiempo_activo
            );

            actualizarTexto(
                "mac",
                datos.diagnostico.mac
            );

            actualizarTexto(
                "estadoWifi",
                datos.diagnostico.estado_wifi
            );

            actualizarTexto(
                "clientes",
                datos.diagnostico.clientes
            );

            mostrarActividad(8);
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
// INICIAR ACTUALIZACIÓN AUTOMÁTICA
// =================================

actualizarDatos();

setInterval(actualizarDatos, 3000);

// =================================
// ACTIVIDAD 4: BOTÓN DE REINICIO
// =================================

document.getElementById("reiniciar").addEventListener(
    "click",
    async function () {

        const confirmar = confirm(
            "¿Estás seguro de que deseas reiniciar el ESP32?"
        );

        if (!confirmar) {
            return;
        }

        try {

            const respuesta = await fetch(
                ESP32_URL.replace("/api", "/reiniciar"),
                { method: "POST" }
            );

            if (!respuesta.ok) {
                throw new Error("No se pudo solicitar el reinicio");
            }

            alert("Solicitud de reinicio enviada.");

        } catch (error) {

            alert("No se pudo enviar la solicitud de reinicio.");
            console.log(error);
        }
    }
);
