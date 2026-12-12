
const ESP32_URL = "http://192.168.137.109/api";

// Función para actualizar los datos del ESP32
async function actualizarDatos() {

    try {
        const respuesta = await fetch(ESP32_URL, {
            cache: "no-store"
        });

        if (!respuesta.ok) {
            throw new Error("Error al recibir datos");
        }

        const datos = await respuesta.json();

        // Mostrar temperatura
        document.getElementById("temperatura").textContent =
            datos.temperatura.toFixed(1) + " °C";

        // Mostrar humedad
        document.getElementById("humedad").textContent =
            datos.humedad.toFixed(1) + " %";

        // Mostrar presión atmosférica
        document.getElementById("presion").textContent =
            datos.presion.toFixed(1) + " hPa";

        // Mostrar estado de conexión
        document.getElementById("conexion").textContent =
            "ESP32 conectado correctamente";

        // Mostrar fecha y hora
        if (datos.fecha && datos.hora) {

            document.getElementById("fecha").textContent =
                datos.fecha;

            document.getElementById("hora").textContent =
                datos.hora;

            document.getElementById("actualizacion").textContent =
                "Fecha y hora: " + datos.fecha + " " + datos.hora;

        } else {

            document.getElementById("fecha").textContent =
                "--/--/----";

            document.getElementById("hora").textContent =
                "--:--:--";

            document.getElementById("actualizacion").textContent =
                "Fecha y hora no sincronizadas";
        }

    } catch (error) {

        document.getElementById("conexion").textContent =
            "No se pudo conectar con el ESP32";

        console.log("Error:", error);
    }
}

// Primera actualización
actualizarDatos();

// Actualizar automáticamente cada 3 segundos
setInterval(actualizarDatos, 3000);
