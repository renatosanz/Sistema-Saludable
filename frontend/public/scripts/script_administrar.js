$(document).ready(function () {
  // Verificar si el usuario está logueado

  fetch("http://localhost:3000/session_admin", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  })
    .then((response) => response.json())
    .then((data) => {
      // de no ser administrador lo redirigimos al inicio
      if (data.user.role != "administrador") {
        alert("No eres administrador!");
        window.location.replace("/");
      } else {
        // si es administrador se muestran las opciones
        let opciones = [
          {
            nombre: "Ingredientes",
            imagen: "/images/icono_ingredientes.png",
            link: "/pages/administrar_ingredientes.html",
          },
        ];
        opciones.forEach((op) => {
          var opcionHTML = `<a  class="opcion_admin" href="${op.link}"><button>
            <div>
              <img
                src="${op.imagen}"
                alt="icono ${op.nombre}"
              />
              <p>${op.nombre}</p>
            </div>
          </button></a>`;
          document
            .getElementById("opciones_admin")
            .insertAdjacentHTML("beforeend", opcionHTML);
        });
      }
    })
    .catch((error) => {
      console.error("Error:", error);
      window.location.replace("/");
    });
});
