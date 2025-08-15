$(document).ready(function () {
  // Verificar si el usuario está logueado
  fetch("http://localhost:3000/session", {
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
      }
    })
    .catch((error) => {
      console.error("Error:", error);
    });

  // pedir el listado de categorias y unidades de medida, y presentaciones
  fetch("http://localhost:3000/ingredientes/opciones-registro", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  })
    .then((res) => res.json())
    .then((data) => {
      if (!data.success) {
        throw new Error("No se pudieron obtener las opciones.");
      }

      // Llenar categorías
      const selectCategoria = document.getElementById("categoria");
      data.categorias.forEach((c) => {
        selectCategoria.insertAdjacentHTML(
          "beforeend",
          `<option value="${c.id}">${c.nombre}</option>`
        );
      });

      // Llenar unidades de medida
      const selectUnidad = document.getElementById("unidad");
      data.unidades_medida.forEach((u) => {
        selectUnidad.insertAdjacentHTML(
          "beforeend",
          `<option value="${u.id}">${u.nombre}</option>`
        );
      });

      // Llenar presentaciones
      const selectPresentacion = document.getElementById("presentacion");
      data.presentaciones.forEach((p) => {
        selectPresentacion.insertAdjacentHTML(
          "beforeend",
          `<option value="${p.id}">${p.nombre}</option>`
        );
      });

      // Llenar informacion del modal

      const list_categorias = document.getElementById("categorias_listado");
      data.categorias.forEach((c) => {
        list_categorias.insertAdjacentHTML(
          "beforeend",
          `<li>"${c.nombre}"</li>`
        );
      });
      const list_unidades = document.getElementById("unidades_listado");
      data.unidades_medida.forEach((u) => {
        list_unidades.insertAdjacentHTML("beforeend", `<li>"${u.nombre}"</li>`);
      });
      const list_presentaciones = document.getElementById(
        "presentaciones_listado"
      );
      data.presentaciones.forEach((p) => {
        list_presentaciones.insertAdjacentHTML(
          "beforeend",
          `<li>"${p.nombre}"</li>`
        );
      });
    })
    .catch((error) => {
      console.error("Error:", error);
    });

  // solicitar la lista de ingredientes por categoria
  fetch("http://localhost:3000/ingredientes/obtener_por_categoria", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  })
    .then((res) => res.json())
    .then((data) => {
      console.log(data);
      if (!data.success) {
        throw new Error("No se pudieron obtener los ingredientes.");
      }

      const selectCategoria = document.getElementById("categoria_listado");
      ingredientesPorCategoria = data.ingredientes; // Guardamos los datos

      // llenamos el select con las categorías
      Object.entries(ingredientesPorCategoria).forEach(
        ([categoria, ingredientes]) => {
          const optionHTML = `<option value="${categoria}">${categoria}</option>`;
          selectCategoria.insertAdjacentHTML("beforeend", optionHTML);
        }
      );

      // asignamos un evento para cambiar el listado de ingredientes
      selectCategoria.addEventListener("change", function () {
        const categoriaSeleccionada = this.value;
        const listadoIngredientes = document.getElementById(
          "listado_ingredientes"
        );
        listadoIngredientes.innerHTML = ""; // limpiar contenido previo

        if (
          categoriaSeleccionada &&
          ingredientesPorCategoria[categoriaSeleccionada]
        ) {
          ingredientesPorCategoria[categoriaSeleccionada].forEach(
            (ingrediente) => {
              const rowHTML = ` <tr>
                  <td>${ingrediente.nombre}</td>
                  <td>${ingrediente.unidad_medida}</td>
                  <td>${ingrediente.presentacion}</td>
                </tr>`;
              listadoIngredientes.insertAdjacentHTML("beforeend", rowHTML);
            }
          );
        }
      });
    })
    .catch((error) => {
      console.error("Error:", error);
    });
});

// VERIFICAR SI ES ADMIN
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
    }
  })
  .catch((error) => {
    console.error("Error:", error);
    window.location.replace("/");
  });

// DESCARGAR formato .csv DE EJEMPLO
document
  .getElementById("descargar_ejemplo_csv")
  .addEventListener("click", function () {
    // El contenido del archivo CSV
    const csvContent = `"nombre","categoria","unidad_medida","cantidad_sugerida","proteina","lipidos","hidratos_carbono","colesterol","azucar","fibra","vitamina_a","acido_ascorbico","acido_folico","calcio","hierro","potasio","sodio","fosforo","indice_glucemico","carga_glucemica","presentacion"
    "Hojas de parra","Verduras","Gramos",23,1.3,0.5,4,0,1.4,2.5,316.5,2.6,8.3,83.5,0.6,2.1,0,0,0,0,"Crudo"
    "Hojas de remolacha, crudas","Verduras","Piezas",2,1.4,0.1,2.8,0,2.4,202.2,9.6,74.9,487.7,1.4,144.6,26.2,0,0,0,0,"Crudo"
    "Hojas de remolacha, hervidas","Verduras","Tazas",0.5,1.9,0.1,3.9,0,2.1,603.4,17.9,101.8,654.5,1.4,173.5,29.5,0,0,0,0,"Hervido"
    "Hongo portobello crudo","Verduras","Piezas",1,2,0.2,4.1,0,1.2,1,17.9,6.5,394.4,4.9,105.9,9,0,0,0,0,"Crudo"
    "Hongo shiitake deshidratado","Verduras","Piezas",1,0.2,0.7,0,0,0,1,5.9,0.1,0.1,0.55,2,10.6,0,0,0,0,"Deshidratado"
    "Huauzontle","Verduras","Tazas",0.5,1.8,0.1,2.4,0,1.2,0,0,0,0,0,0,0,0,0,0,0,"Crudo"
    "Jitomate deshidratado","Verduras","Piezas",5,1.5,0.3,4.3,0,1.5,51.9,15.7,18.5,292.7,6.2,30.1,0,0,0,0,0,"Deshidratado"
    "Jitomate guaje o saladet","Verduras","Piezas",2,1.2,0.2,4,0,0.1,43.9,24.9,11,251,16,34,0,0,0,0,0,"Crudo"
    "Jitomate verde","Verduras","Piezas",1,1.5,0.2,6.3,0,0,44.9,24.9,11,251,16,34,0,0,0,0,0,"Crudo"`;

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });

    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "formato_ejemplo.csv");
    link.style.visibility = "hidden";

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
  });

// DESCARGAR formato .xlsx DE EJEMPLO
  document
  .getElementById('descargar_ejemplo_xlsx')
  .addEventListener('click', function() {
    const datos = [
        ["nombre", "categoria", "unidad_medida", "cantidad_sugerida", "proteina", "lipidos", "hidratos_carbono", "colesterol", "azucar", "fibra", "vitamina_a", "acido_ascorbico", "acido_folico", "calcio", "hierro", "potasio", "sodio", "fosforo", "indice_glucemico", "carga_glucemica", "presentacion"],
        ["Hojas de parra", "Verduras", "Gramos", 23, 1.3, 0.5, 4, 0, 1.4, 2.5, 316.5, 2.6, 8.3, 83.5, 0.6, 2.1, 0, 0, 0, 0, "Crudo"],
        ["Hojas de remolacha, crudas", "Verduras", "Piezas", 2, 1.4, 0.1, 2.8, 0, 2.4, 202.2, 9.6, 74.9, 487.7, 1.4, 144.6, 26.2, 0, 0, 0, 0, "Crudo"],
        ["Hojas de remolacha, hervidas", "Verduras", "Tazas", 0.5, 1.9, 0.1, 3.9, 0, 2.1, 603.4, 17.9, 101.8, 654.5, 1.4, 173.5, 29.5, 0, 0, 0, 0, "Hervido"],
        ["Hongo portobello crudo", "Verduras", "Piezas", 1, 2, 0.2, 4.1, 0, 1.2, 1, 17.9, 6.5, 394.4, 4.9, 105.9, 9, 0, 0, 0, 0, "Crudo"],
        ["Hongo shiitake deshidratado", "Verduras", "Piezas", 1, 0.2, 0.7, 0, 0, 0, 1, 5.9, 0.1, 0.1, 0.55, 2, 10.6, 0, 0, 0, 0, "Deshidratado"],
        ["Huauzontle", "Verduras", "Tazas", 0.5, 1.8, 0.1, 2.4, 0, 1.2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, "Crudo"],
        ["Jitomate deshidratado", "Verduras", "Piezas", 5, 1.5, 0.3, 4.3, 0, 1.5, 51.9, 15.7, 18.5, 292.7, 6.2, 30.1, 0, 0, 0, 0, 0, "Deshidratado"],
        ["Jitomate guaje o saladet", "Verduras", "Piezas", 2, 1.2, 0.2, 4, 0, 0.1, 43.9, 24.9, 11, 251, 16, 34, 0, 0, 0, 0, 0, "Crudo"],
        ["Jitomate verde", "Verduras", "Piezas", 1, 1.5, 0.2, 6.3, 0, 0, 44.9, 24.9, 11, 251, 16, 34, 0, 0, 0, 0, 0, "Crudo"]
    ];

    const ws = XLSX.utils.aoa_to_sheet(datos);

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Ingredientes");

    XLSX.writeFile(wb, "formato_ejemplo.xlsx");
});


// CARGAR UN SOLO INGREDIENTES MANUALMENTE (FORMULARIO)
const form_registrar_ingrediente = document.querySelector("#form_ingrediente");
form_registrar_ingrediente.addEventListener("submit", async (event) => {
  event.preventDefault(); // Evita el envío tradicional

  const formData = new FormData(form_registrar_ingrediente);
  const data = {
    nombre: formData.get("nombre"),
    categoria: formData.get("categoria"),
    unidad_medida_id: parseInt(formData.get("unidad")) || 0,
    presentacion_id: formData.get("presentacion"),
    cantidad_sugerida: parseFloat(formData.get("cantidad_sugerida")) || 0,
    proteina: parseFloat(formData.get("proteina")) || 0,
    lipidos: parseFloat(formData.get("lipidos")) || 0,
    hidratos_carbono: parseFloat(formData.get("hidratos_carbono")) || 0,
    colesterol: parseFloat(formData.get("colesterol")) || 0,
    azucar: parseFloat(formData.get("azucar")) || 0,
    fibra: parseFloat(formData.get("fibra")) || 0,
    vitamina_a: parseFloat(formData.get("vitamina_a")) || 0,
    acido_ascorbico: parseFloat(formData.get("acido_ascorbico")) || 0,
    acido_folico: parseFloat(formData.get("acido_folico")) || 0,
    calcio: parseFloat(formData.get("calcio")) || 0,
    hierro: parseFloat(formData.get("hierro")) || 0,
    potasio: parseFloat(formData.get("potasio")) || 0,
    sodio: parseFloat(formData.get("sodio")) || 0,
    fosforo: parseFloat(formData.get("fosforo")) || 0,
    indice_glucemico: parseFloat(formData.get("indice_glucemico")) || 0,
    carga_glucemica: parseFloat(formData.get("carga_glucemica")) || 0,
  };

  try {
    const response = await fetch("http://localhost:3000/ingredientes/agregar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(data),
    });

    const res = await response.json();

    if (res.success) {
      alert("Ingrediente agregado con éxito!");
      form_registrar_ingrediente.reset();
      window.location.reload();
    } else {
      alert("Error: " + res.message);
    }
  } catch (error) {
    console.error("Error al enviar la solicitud:", error);
    alert("Error al conectar con el servidor.");
  }
});

// EXPORTAR INGREDIENTES A CSV O EXCEL
const form_exportar_ingredientes = document.querySelector("#form_exportar");
form_exportar_ingredientes.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(form_exportar_ingredientes);
  fetch(
    `http://localhost:3000/ingredientes/exportar?formato=${formData.get(
      "formato"
    )}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    }
  )
    .then((response) => {
      if (!response.ok) throw new Error("Error al exportar el archivo.");
      return response.blob().then((blob) => {
        // Obtener nombre desde el encabezado o generar uno
        let filename = `ingredientes.${formData.get("formato")}`;
        const contentDisposition = response.headers.get("Content-Disposition");
        if (contentDisposition) {
          const match = contentDisposition.match(/filename="(.+)"/);
          if (match) filename = match[1];
        }

        // Crear enlace para la descarga
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename; // Asigna el nombre de archivo
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      });
    })
    .catch((error) => console.error("Error:", error));
});

// IMPORTAR INGREDIENTES DESDE CSV O EXCEL
const form_importar_ingredientes = document.querySelector("#form_cargar");
form_importar_ingredientes.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(form_importar_ingredientes);
  try {
    const response = await fetch(
      "http://localhost:3000/ingredientes/importar",
      {
        method: "POST",
        body: formData,
        credentials: "include",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Error al cargar los ingredientes.");
    }

    alert("Ingredientes cargados exitosamente.");
  } catch (error) {
    console.error("Error:", error);
    alert(error.message);
  }
  form_importar_ingredientes.reset();
  window.location.reload();
});

