
const ESP32_URL = "http://192.168.137.109/api";

async function actualizarDatos() {

    try {
        const respuesta = await fetch(ESP32_URL, {
            cache: "no-store"
        });

        if (!respuesta.ok) {
            throw new Error("Error al recibir datos");
        }

        const datos = await respuesta.json();

        document.getElementById("temperatura").textContent =
            datos.temperatura.toFixed(1) + " °C";

        document.getElementById("humedad").textContent =
            datos.humedad.toFixed(1) + " %";

        document.getElementById("presion").textContent =
            datos.presion.toFixed(1) + " hPa";

        document.getElementById("conexion").textContent =
            "ESP32 conectado correctamente";

        
if (datos.fecha && datos.hora) {
    // Mostrar fecha en el recuadro superior
    document.getElementById("fecha").textContent = datos.fecha;

    // Mostrar hora en el recuadro superior
    document.getElementById("hora").textContent = datos.hora;

    // Mantener la información en el estado del sistema
    document.getElementById("actualizacion").textContent =
        "Fecha y hora: " + datos.fecha + " " + datos.hora;
} else {
    document.getElementById("fecha").textContent = "--/--/----";
    document.getElementById("hora").textContent = "--:--:--";

    document.getElementById("actualizacion").textContent =
        "Fecha y hora no sincronizadas";
}


    } catch (error) {

        document.getElementById("conexion").textContent =
            "No se pudo conectar con el ESP32";

        console.log("Error:", error);
    }
}

actualizarDatos();

setInterval(actualizarDatos, 3000);
