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
      if (data.user) {
        $("#login-link").hide(); // Ocultar "Iniciar sesión"
        $("#user-dropdown").show(); // Mostrar dropdown de usuario
        $("#username-link").text(data.user.username); // Mostrar nombre de usuario
        $("#favoritos-link").show(); // Mostrar "Favoritos"
        $("#publicar-link").show(); // Mostrar "Publicar"
        if (data.user.role === "administrador") { // Mostrar el link de administrar
          $("#administrar-link").show();
        }
      } else {
        $("#login-link").show(); // Mostrar "Iniciar sesión"
        $("#user-dropdown").hide(); // Ocultar dropdown de usuario
        $("#favoritos-link").hide(); // Ocultar "Favoritos"
        $("#publicar-link").hide(); // Ocultar "Publicar"
      }
    })
    .catch((error) => {
      console.error("Error:", error);
    });

  // Hacer peticion de logout
  $("#logout-link").click(() => {
    fetch("http://localhost:3000/logout", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.success) {
          alert("Sesion Finalizada");
          window.location.replace("/");
        }
      })
      .catch((err) => {
        console.log("Error al cerrar sesion: ", err);
        alert("Error al cerrar sesion.");
      });
  });

  // Mostrar/ocultar el menú desplegable
  $("#username-link").click(function (e) {
    e.preventDefault();
    $("#user-dropdown").toggleClass("show");
  });
});
