$(document).ready(function () {
  // Cargar recetas favoritas desde el servidor
  function cargarFavoritos() {
    fetch("http://localhost:3000/favoritos", {
      method: "GET",
      credentials: "include", // Equivalente a withCredentials: true
      headers: {
        Accept: "application/json",
      },
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`HTTP error! Status: ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        console.log("Recetas obtenidas:", data);
        document.getElementById("favoritos-list").innerHTML = ""; // Limpiar recetas favoritas previas

        if (data.length > 0) {
          data.forEach((receta) => {
            const randomColorClass =
              "random-color" + Math.floor(Math.random() * 5);

            let evaluacionTexto = "";
            if (receta.total_evaluaciones === 0) {
              evaluacionTexto = "No tiene valoraciones";
            } else if (receta.porcentaje_positivas <= 20) {
              evaluacionTexto = "La mayoría lo considera poco sano";
            } else if (receta.porcentaje_positivas <= 40) {
              evaluacionTexto = "Varios lo consideran poco sano";
            } else if (receta.porcentaje_positivas <= 60) {
              evaluacionTexto = "Opiniones variadas";
            } else if (receta.porcentaje_positivas <= 80) {
              evaluacionTexto = "Varios lo consideran sano";
            } else {
              evaluacionTexto = "La mayoría lo considera sano";
            }

            const sanoBtnClass =
              receta.valoracion_usuario === 1 ? "active" : "";
            const noSanoBtnClass =
              receta.valoracion_usuario === 0 ? "active" : "";

            const recetaHtml = `
          <div class="col-md-3 container-prev ${randomColorClass}">
            <div id="container-text-img">
              <div id="container-text"><p class="receta-titulo"><strong>${receta.titulo}</strong></p></div>
            </div>
            <div id="img-1">
              <a href="vista_receta.html?id=${receta.id}">
                <img src="http://localhost:3000${receta.imagen}" alt="Imagen de la receta" class="receta-imagen">
              </a>
              <button class="btn btn-outline-danger btn-favorito active" data-receta-id="${receta.id}">
                <i class="fas fa-heart"></i>
              </button>
            </div>
            <div id="container-autor">
              <p><strong>Autor:</strong> ${receta.usuario_nombre}</p>
            </div>

            <div style="display: flex; justify-content: space-between; margin-top: 10px;">
                <p><strong>Valoraciones:</strong> ${receta.total_evaluaciones}</p>
            </div>
            <div style="display: flex; justify-content: space-between; margin-top: 10px;">
                <p><strong>Evaluación:</strong> ${evaluacionTexto}</p>
            </div>

            <div id="container-evaluacion">
              <div style="display: flex; justify-content: space-between; width: 100%; margin-top: 10px;">
                <div style="display: flex; justify-content: flex-start; flex-grow: 1;">
                  <button class="btn btn-success btn-sano ${sanoBtnClass}" data-receta-id="${receta.id}" data-tipo-evaluacion="1">
                    <i class="fas fa-apple-alt"></i> Sano
                  </button>
                  <button class="btn btn-danger btn-no-sano ${noSanoBtnClass}" data-receta-id="${receta.id}" data-tipo-evaluacion="0">
                    <i class="fas fa-hamburger"></i> No Sano
                  </button>
                </div>
              </div>
            </div>
          </div>
        `;

            document
              .getElementById("favoritos-list")
              .insertAdjacentHTML("beforeend", recetaHtml);
          });
        } else {
          document.getElementById("no-favoritos-message").style.display =
            "block";
        }
      })
      .catch((error) => {
        console.error("Error al cargar las recetas favoritas:", error);
        alert("Error al cargar las recetas favoritas.");
      });
  }

  // Cargar favoritos al cargar la página
  cargarFavoritos();

  // Agregar o quitar receta de favoritos al hacer clic en el botón
  $(document).on("click", ".btn-favorito", function () {
    var recetaId = $(this).data("receta-id");
    var button = $(this);

    fetch("http://localhost:3000/favoritos/toggle", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ recetaId }),
    })
      .then((response) => response.json())
      .then((response) => {
        if (response.success) {
          if (response.message === "Receta añadida a favoritos.") {
            button.addClass("active");
            alert("¡Receta añadida a favoritos!");
          } else if (response.message === "Receta eliminada de favoritos.") {
            button.removeClass("active");
            alert("¡Receta eliminada de favoritos!");
          }
          cargarFavoritos(); // Recargar recetas
        } else {
          alert("Error al actualizar favoritos.");
        }
      })
      .catch((error) => {
        console.error("Error al interactuar con favoritos:", error);
        alert("Error al actualizar favoritos.");
      });
  });

  // Marcar receta como "Sano"
  $(document).on("click", ".btn-sano", function () {
    var recetaId = $(this).data("receta-id");
    var tipoEvaluacion = $(this).data("tipo-evaluacion");
    var button = $(this);
    var isActive = button.hasClass("active");

    // Solicitar cambio de valoración
    fetch("http://localhost:3000/valoracion/toggle", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include", // Equivalente a withCredentials: true
      body: JSON.stringify({
        recetaId: recetaId,
        tipoEvaluacion: tipoEvaluacion,
      }),
    })
      .then((response) => response.json())
      .then((response) => {
        if (response.success) {
          if (isActive) {
            button.removeClass("active");
            alert("¡Valoración Sano eliminada!");
          } else {
            button.addClass("active");
            button.siblings(".btn-sano").removeClass("active");
            alert("¡Receta valorada como Sano!");
          }
          cargarFavoritos(); // Recargar recetas
        } else {
          alert("Error al actualizar la valoración.");
        }
      })
      .catch((error) => {
        console.error("Error al valorar la receta:", error);
        alert("Error al valorar la receta.");
      });
  });

  // Evaluar receta como "No Sano"
  $(document).on("click", ".btn-no-sano", function () {
    var recetaId = $(this).data("receta-id");
    var tipoEvaluacion = $(this).data("tipo-evaluacion");
    var button = $(this);
    var isActive = button.hasClass("active");

    // Solicitar cambio de valoración
    fetch("http://localhost:3000/valoracion/toggle", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include", // Equivalente a withCredentials: true
      body: JSON.stringify({
        recetaId: recetaId,
        tipoEvaluacion: tipoEvaluacion,
      }),
    })
      .then((response) => response.json())
      .then((response) => {
        if (response.success) {
          if (isActive) {
            button.removeClass("active");
            alert("¡Valoración No Sano eliminada!");
          } else {
            button.addClass("active");
            button.siblings(".btn-sano").removeClass("active");
            alert("¡Receta valorada como No Sano!");
          }
          cargarFavoritos(); // Recargar recetas
        } else {
          alert("Error al actualizar la valoración.");
        }
      })
      .catch((error) => {
        console.error("Error al valorar la receta:", error);
        alert("Error al valorar la receta.");
      });
  });
});
