$(document).ready(function () {
  // Cargar recetas desde el servidor
  function cargarRecetas() {
    fetch("http://localhost:3000/recetas", {
      method: "GET",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
    })
      .then((response) => response.json())
      .then((data) => {
        console.log("Recetas obtenidas:", data);
        document.getElementById("recetas-list").innerHTML = "";
        if (data.length > 0) {
          data.forEach((receta) => {
            const randomColorClass =
              "random-color" + Math.floor(Math.random() * 5);
            const favoritoBtnClass = receta.is_favorito ? "active" : "";
            const sanoBtnClass =
              receta.valoracion_usuario === 1 ? "active" : "";
            const noSanoBtnClass =
              receta.valoracion_usuario === 0 ? "active" : "";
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
            const recetaHtml = `
              <div id="container-gral">
                <div class="container-prev ${randomColorClass}">
                  <div id="container-text">
                    <p id="titulo-receta" class="receta-titulo"><strong>${receta.titulo}</strong></p>
                  </div>
                  <div id="img-1">
                    <a href="vista_receta.html?id=${receta.id}">
                      <img src="http://localhost:3000${receta.imagen}" alt="Imagen de la receta" class="receta-imagen">
                    </a>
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
                    <div id="container-btn">
                      <button class="btn btn-success btn-sano ${sanoBtnClass}" data-receta-id="${receta.id}" data-tipo-evaluacion="1">
                        <i class="fas fa-apple-alt"></i> Sano
                      </button>
                      <button class="btn btn-danger btn-no-sano ${noSanoBtnClass}" data-receta-id="${receta.id}" data-tipo-evaluacion="0">
                        <i class="fas fa-hamburger"></i> No Sano
                      </button>
                      <button class="btn btn-outline-danger btn-favorito ${favoritoBtnClass}" data-receta-id="${receta.id}">
                        <i class="fas fa-heart"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            `;
            document
              .getElementById("recetas-list")
              .insertAdjacentHTML("beforeend", recetaHtml);
          });
        } else {
          document
            .getElementById("recetas-list")
            .insertAdjacentHTML("beforeend", "<h3>Sin recetas<h3>");
        }
      })
      .catch((error) => {
        console.error("Error al cargar las recetas:", error);
        alert("Error al cargar las recetas.");
      });
  }

  // Cargar recetas al cargar la página
  cargarRecetas();

  // Evaluar receta como "Sano"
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
          cargarRecetas(); // Recargar recetas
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
          cargarRecetas(); // Recargar recetas
        } else {
          alert("Error al actualizar la valoración.");
        }
      })
      .catch((error) => {
        console.error("Error al valorar la receta:", error);
        alert("Error al valorar la receta.");
      });
  });

  // Añadir o quitar receta de favoritos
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
          cargarRecetas(); // Recargar recetas
        } else {
          alert("Error al actualizar favoritos.");
        }
      })
      .catch((error) => {
        console.error("Error al interactuar con favoritos:", error);
        alert("Error al actualizar favoritos.");
      });
  });

  $("#buscar-btn").on("click", () => {
    var searchTerm = $("#buscar-receta").val().trim();
    if (searchTerm === "") {
      cargarRecetas(); // Si el campo está vacío, mostrar todas las recetas
      return;
    }

    fetch(
      `http://localhost:3000/buscar-recetas?q=${encodeURIComponent(
        searchTerm
      )}`,
      {
        method: "GET",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      }
    )
      .then((response) => response.json())
      .then((data) => {
        console.log("Recetas obtenidas:", data);
        document.getElementById("recetas-list").innerHTML = "";
        if (data.success && data.recetas.length > 0) {
          data.recetas.forEach((receta) => {
            const randomColorClass =
              "random-color" + Math.floor(Math.random() * 5);
            const favoritoBtnClass = receta.is_favorito ? "active" : "";
            const sanoBtnClass =
              receta.valoracion_usuario === 1 ? "active" : "";
            const noSanoBtnClass =
              receta.valoracion_usuario === 0 ? "active" : "";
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
            const recetaHtml = `
              <div id="container-gral">
                <div class="container-prev ${randomColorClass}">
                  <div id="container-text">
                    <p id="titulo-receta" class="receta-titulo"><strong>${receta.titulo}</strong></p>
                  </div>
                  <div id="img-1">
                    <a href="vista_receta.html?id=${receta.id}">
                      <img src="http://localhost:3000${receta.imagen}" alt="Imagen de la receta" class="receta-imagen">
                    </a>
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
                    <div id="container-btn">
                      <button class="btn btn-success btn-sano ${sanoBtnClass}" data-receta-id="${receta.id}" data-tipo-evaluacion="1">
                        <i class="fas fa-apple-alt"></i> Sano
                      </button>
                      <button class="btn btn-danger btn-no-sano ${noSanoBtnClass}" data-receta-id="${receta.id}" data-tipo-evaluacion="0">
                        <i class="fas fa-hamburger"></i> No Sano
                      </button>
                      <button class="btn btn-outline-danger btn-favorito ${favoritoBtnClass}" data-receta-id="${receta.id}">
                        <i class="fas fa-heart"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            `;
            document
              .getElementById("recetas-list")
              .insertAdjacentHTML("beforeend", recetaHtml);
          });
        } else {
          document
            .getElementById("recetas-list")
            .insertAdjacentHTML("beforeend", "<h3>Sin recetas<h3>");
        }
      })
      .catch((error) => {
        console.error("Error en la búsqueda:", error);
        alert("Error al buscar recetas.");
      });
  });
});
