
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

        // =================================
        // TEMPERATURA
        // =================================

        document.getElementById("temperatura").textContent =
            datos.temperatura.toFixed(1) + " °C";


        // =================================
        // HUMEDAD
        // =================================

        document.getElementById("humedad").textContent =
            datos.humedad.toFixed(1) + " %";


        // =================================
        // PRESION ATMOSFERICA
        // =================================

        document.getElementById("presion").textContent =
            datos.presion.toFixed(1) + " hPa";


        // =================================
        // ESTADO DE CONEXION
        // =================================

        document.getElementById("conexion").textContent =
            "ESP32 conectado correctamente";


        // =================================
        // FECHA Y HORA
        // =================================

        if (datos.fecha && datos.hora) {

            // Actualizar fecha
            document.getElementById("fecha").textContent =
                datos.fecha;

            // Actualizar hora
            document.getElementById("hora").textContent =
                datos.hora;

            // Actualizar estado del sistema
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

        // =================================
        // ERROR DE CONEXION
        // =================================

        document.getElementById("conexion").textContent =
            "No se pudo conectar con el ESP32";

        console.log("Error:", error);

    }

}


// =================================
// INICIAR ACTUALIZACION AUTOMATICA
// =================================

// Primera lectura
actualizarDatos();

// Actualizar cada 3 segundos
setInterval(actualizarDatos, 3000);
