// lista de presentaciones consideradas como ultraprocesadas
// TODO: hacer peticion a la base de datos de estos datos
const list_ultraprocesados = [
  "Seco con azúcar",
  "Seco con sal",
  "Enlatado en agua",
  "Enlatado en aceite",
  "Procesado",
];

$(document).ready(function () {
  // Obtener el ID de la receta desde la URL
  const urlParams = new URLSearchParams(window.location.search);
  const recetaId = urlParams.get("id");

  if (!recetaId) {
    alert("No se proporcionó un ID de receta.");
    return;
  }

  // Llamar a la API para obtener la receta completa
  fetch(`http://localhost:3000/fullreceta?id=${recetaId}`, {
    method: "GET",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
  })
    .then((response) => response.json())
    .then((data) => {
      if (data.success === false) {
        alert(data.message);
        return;
      }

      const receta = data;
      let ingredientes = receta.ingredientes;

      const recetaHtml = `
       <div class="container my-4">
        <div class="card shadow-sm rounded w-100">
          <!-- Título de la receta -->
          <div class="card-header bg-success text-white text-center">
            <h2 class="mb-0">${receta.titulo}</h2>
          </div>

          <div class="card-body">
            <!-- Imagen y botón de favorito -->
            <div class="position-relative text-center mb-3">
              <img src="http://localhost:3000${receta.imagen}" alt="${
        receta.titulo
      }"
                class="img-fluid rounded shadow" style="max-height: 400px; object-fit: cover;" />
              <button class="btn btn-outline-danger btn-favorito position-absolute top-0 start-0 m-2 ${
                receta.is_favorito ? "active" : ""
              }" data-receta-id="${receta.id}">
                <i class="fas fa-heart"></i>
              </button>
            </div>

            <!-- Botones de valoración -->
            <div class="d-flex justify-content-center gap-3 mb-4">
              <button class="btn btn-success btn-sano ${
                receta.valoracion_usuario === 1 ? "active" : ""
              }" data-receta-id="${receta.id}" data-tipo-evaluacion="1">
                <i class="fas fa-apple-alt"></i> Sano
              </button>
              <button class="btn btn-danger btn-no-sano ${
                receta.valoracion_usuario === 0 ? "active" : ""
              }" data-receta-id="${receta.id}" data-tipo-evaluacion="0">
                <i class="fas fa-hamburger"></i> No Sano
              </button>
            </div>

            <!-- Información de la receta -->
            <div class="row">
              <!-- Datos de la receta -->
              <div class="col-md-8">
                <h5><strong>Autor:</strong> ${receta.usuario_nombre}</h5>
                <p class="text-muted"><i class="fas fa-calendar-alt"></i> Publicado el: 
                  ${new Date(receta.fecha_publicacion).toLocaleDateString()}
                </p>

                <hr>

                <!-- Ingredientes -->
                <h4><strong>Ingredientes:</strong></h4>
                <ul class="list-group mb-4">
                  ${ingredientes
                    .map(
                      (ingrediente) => `
                    <li class="list-group-item d-flex justify-content-between align-items-center">
                      ${ingrediente.nombre} - ${ingrediente.cantidad} ${ingrediente.unidad_medida_nombre}
                    </li>
                  `
                    )
                    .join("")}
                </ul>

                <!-- Método de preparación -->
                <h4><strong>Método de Preparación:</strong></h4>
                <p class="bg-light p-3 rounded">${receta.preparacion}</p>
              </div>

              <!-- Sección de ingredientes ultraprocesados -->
              <div class="w-25 container-thermometer">
                      <div class="thermometer">
                          <div class="level" id="level"></div>
                      </div>
                      <div class="info">
                          <p>Ingredientes ultraprocesados: <span id="value">0</span></p>
                      </div>
                  </div>
                </div>
            </div>
          </div>
        </div>
      </div>
      `;

      document.getElementById("datos-receta").innerHTML = recetaHtml;
      // mostrar grafico de ingredientes procesados vs total de ingredientes
      actualizar_grafico(ingredientes);
    })
    .catch((err) => {
      alert("Error al cargar la receta.");
    });

  // Manejo de botón de favoritos
  $(document).on("click", ".btn-favorito", function () {
    const recetaId = $(this).data("receta-id");
    const button = $(this);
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
        } else {
          alert("Error al actualizar favoritos.");
        }
      })
      .catch((error) => {
        console.error("Error al interactuar con favoritos:", error);
        alert("Error al actualizar favoritos.");
      });
  });

  // Manejo de botones de evaluación "Sano" y "No Sano"
  $(document).on("click", ".btn-sano, .btn-no-sano", function () {
    const recetaId = $(this).data("receta-id");
    const tipoEvaluacion = $(this).data("tipo-evaluacion");
    const button = $(this);
    const isActive = button.hasClass("active");

    fetch("http://localhost:3000/valoracion/toggle", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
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
            alert(
              tipoEvaluacion === 1
                ? "¡Valoración Sano eliminada!"
                : "¡Valoración No Sano eliminada!"
            );
          } else {
            button.addClass("active");
            button.siblings().removeClass("active");
            alert(
              tipoEvaluacion === 1
                ? "¡Receta valorada como Sano!"
                : "¡Receta valorada como No Sano!"
            );
          }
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

// esta funcion nos sirve para actualizar el grafico de
// termometro que muestra la relacion entre alimentos
// ultraprocesados y el total de ingredientez
function actualizar_grafico(ingredientes) {
  let total_num_ingredientes = ingredientes.length;
  let num_ultraprocesados = 0;
  ingredientes.forEach((ing) => {
    if (list_ultraprocesados.includes(ing.presentacion_nombre)) {
      num_ultraprocesados++;
    }
  });

  const level = document.getElementById("level");
  const valueDisplay = document.getElementById("value");

  const porcentaje =
    total_num_ingredientes > 0 ? (num_ultraprocesados / total_num_ingredientes) * 100 : 0;

  // Ajustar altura del termómetro
  const height = (porcentaje / 100) * 300;
  level.style.height = height + "px";

  // Mostrar la relación en texto
  valueDisplay.innerText = `${num_ultraprocesados}/${total_num_ingredientes}`;

  // Cambiar color según la cantidad de ultraprocesados
  if (porcentaje < 30) {
    level.style.backgroundColor = "green"; // Bajo nivel
  } else if (porcentaje < 70) {
    level.style.backgroundColor = "orange"; // Nivel medio
  } else {
    level.style.backgroundColor = "red"; // Nivel alto
  }
}
