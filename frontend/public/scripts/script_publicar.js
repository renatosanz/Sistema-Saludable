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
  $(document).on("input", ".ingredient-input", async function () {
    // en esta parte se manejan sugerencias al registrar un nuevo ingrediente
    let query = $(this).val().trim(); // obtenemos la query
    let datalist = $(this).siblings("datalist");
    if (query.length < 2) return; // solo si es mayor de 2 carácteres

    // cada que se detecte un cambio en el input
    // se le pide a la base de datos los primeros 3
    // ingredientes que contengan la query
    fetch(`http://localhost:3000/ingredientes/buscar?query=${query}`, {
      method: "GET",
      credentials: "include",
    })
      .then((response) => response.json())
      .then((data) => {
        datalist.empty(); // borramos las anteriores sugerencias
        // insertamos las nuevas sugerencias
        data.ingredientes.forEach((ingredient) => {
          let option = `<option value="${ingredient.nombre}" data-presentacion="${ingredient.presentacion}" data-unidad="${ingredient.unidad_medida}" data-id="${ingredient.id}"></option>`;
          datalist.append(option);
        });
      })
      .catch((error) => console.error("Error al buscar ingredientes:", error));
  });

  $(document).on("change", ".ingredient-input", function () {
    let opcion_seleccionada = $(this)
      .siblings("datalist")
      .find(`option[value='${$(this).val()}']`);
    // si se selecciona un ingrediente
    if (opcion_seleccionada.length) {
      // se registra su unidad y presentacion
      $(this)
        .closest(".row")
        .find(".ingredient-input")
        .data("id", opcion_seleccionada.data("id"));
      $(this)
        .closest(".row")
        .find(".unidad-medida")
        .val(opcion_seleccionada.data("unidad"));
      $(this)
        .closest(".row")
        .find(".class_presentacion")
        .val(opcion_seleccionada.data("presentacion"));
    } else {
      // de lo contrario no se muestra nada en la unidad o presetación
      $(this).closest(".row").find(".unidad-medida").val("");
      $(this).closest(".row").find(".class_presentacion").val("");
      //$(this).data("id", undefined);
    }
    // actualizamos el grafico ingredientes procesados vs total de ingredientes
    actualizar_grafico();
  });

  function addIngredientRow() {
    let uniqueId = `ingredient-list-${Date.now()}`;
    const newIngredient = `
        <div class="row mb-2">
            <div class="col-md-3">
                <input type="text" class="form-control ingredient-input" list="${uniqueId}" placeholder="Busca un ingrediente">
                <datalist id="${uniqueId}"></datalist>
            </div>
            <div class="col-md-2">
                <input type="number" class="form-control cantidad" placeholder="Cantidad">
            </div>
            <div class="col-md-2">
                <input type="text" class="form-control unidad-medida" placeholder="Unidad" readonly>
            </div>
            <div class="col-md-2">
                <input type="text" class="form-control class_presentacion" placeholder="Presentación" readonly>
            </div>
            <div class="col-md-1 text-end">
                <button type="button" class="btn btn-danger remove-ingredient">Eliminar</button>
            </div>
        </div>`;
    $("#ingredient-input").append(newIngredient);
  }

  // agregar un nuevo campo de ingrediente
  $("#add-ingredient").click(() => {
    addIngredientRow();
  });

  // eliminar campo de ingrediente
  $(document).on("click", ".remove-ingredient", function () {
    $(this).closest(".row").remove();
    actualizar_grafico();
  });

  addIngredientRow(); // por default agremamos un solo campo de ingrediente

  // Publicar receta
  document.getElementById("publicar-receta-btn").addEventListener("click", async (e) => {
    e.preventDefault();
  
    // Obtener los valores de los campos
    const titulo = document.getElementById("titulo-input").value.trim();
    const preparacion = document.getElementById("preparacion-input").value.trim();
    const imagenInput = document.getElementById("imagen");
    const imagen = imagenInput.files.length > 0 ? imagenInput.files[0] : null;
  
    // Validación inicial antes de procesar ingredientes
    if (!titulo || !preparacion || !imagen) {
      alert("Por favor, completa todos los campos antes de publicar.");
      return;
    }
  
    const ingredientes = new Map();
    let num_ultraprocesados = 0;
  
    // Obtener los ingredientes registrados
    const filasIngredientes = document.querySelectorAll("#ingredient-input .row");
    for (const row of filasIngredientes) {
      const nombre = $(row).find(".ingredient-input").val();
      const id = parseInt($(row).find(".ingredient-input").data("id"));
      const cantidad = parseFloat(row.querySelector('input[type="number"]').value.trim());
      const presentacion = row.querySelector(".class_presentacion").value;

  
      // Validaciones de ingredientes
      if (isNaN(cantidad) || cantidad <= 0) {
        alert(`Cantidad no válida en ${nombre}.`);
        return;
      }
  
      if (!id && nombre !== "") {
        alert(`Ingrediente no válido: ${nombre}.`);
        return;
      }

      // si se repiten los ingredientes se suman sus cantidades 
      if (ingredientes.has(nombre)) {
        ingredientes.get(nombre).cantidad += cantidad;
      } else {
        ingredientes.set(nombre, { nombre, cantidad });
      }
  
      if (list_ultraprocesados.includes(presentacion)) {
        num_ultraprocesados++;
      }
    }
  
     // Convertir el Map a un array de objetos
    const ingredientesArray = Array.from(ingredientes.values());

    // Validar que al menos un ingrediente fue ingresado
    if (ingredientesArray.length === 0) {
      alert("Debes agregar al menos un ingrediente.");
      return;
    }

    // Crear el objeto FormData para enviar la receta
    const formData = new FormData();
    formData.append("titulo", titulo);
    formData.append("preparacion", preparacion);
    formData.append("ingredientes", JSON.stringify(ingredientesArray));
    formData.append("cantidad_ingredientes_ultraprocesados", num_ultraprocesados);
    formData.append("imagen", imagen);
  
    // Validar si FormData tiene los datos antes de enviar
    if (!formData.has("titulo") || !formData.has("preparacion") || !formData.has("imagen")) {
      alert("Error al generar los datos de la receta.");
      return;
    }
  
    try {
      const response = await fetch("http://localhost:3000/publicar", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
  
      const data = await response.json();
  
      if (data.success) {
        alert("Receta publicada exitosamente.");
        setTimeout(() => window.location.href = "/", 1500);
      } else {
        alert(`Error: ${data.message}`);
      }
    } catch (error) {
      console.error("Error al publicar la receta:", error);
      alert("Hubo un problema al publicar tu receta. Inténtalo más tarde.");
    }
  });
  
});

// esta funcion nos sirve para actualizar el grafico de
// termometro que muestra la relacion entre alimentos
// ultraprocesados y el total de ingredientez
function actualizar_grafico() {
  let list_ingredientes = document.querySelectorAll("#ingredient-input .row");
  let num_ultraprocesados = 0;

  list_ingredientes.forEach((row) => {
    if (
      list_ultraprocesados.includes(
        row.querySelector(".class_presentacion").value
      )
    ) {
      num_ultraprocesados++;
    }
  });

  const level = document.getElementById("level");
  const valueDisplay = document.getElementById("value");

  const totalIngredientes = list_ingredientes.length;
  const porcentaje =
    totalIngredientes > 0 ? (num_ultraprocesados / totalIngredientes) * 100 : 0;

  // Ajustar altura del termómetro
  const height = (porcentaje / 100) * 300;
  level.style.height = height + "px";

  // Mostrar la relación en texto
  valueDisplay.innerText = `${num_ultraprocesados}/${totalIngredientes}`;

  // Cambiar color según la cantidad de ultraprocesados
  if (porcentaje < 30) {
    level.style.backgroundColor = "green"; // Bajo nivel
  } else if (porcentaje < 70) {
    level.style.backgroundColor = "orange"; // Nivel medio
  } else {
    level.style.backgroundColor = "red"; // Nivel alto
  }
}
