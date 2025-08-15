document
  .getElementById("loginButton")
  .addEventListener("click", function (event) {
    event.preventDefault(); // Previene el comportamiento por defecto

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    // Enviar datos al servidor para autenticar al usuario
    fetch("http://localhost:3000/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ username, password }),
    })
      .then((response) => response.json())
      .then((data) => {
        console.log(data); // Muestra la respuesta del servidor
        if (data.success) {
          alert("Inicio de sesión exitoso");
          window.location.href = "/"; // Redirige a la página principal
        } else {
          alert("Usuario o contraseña incorrectos");
        }
      })
      .catch((error) => {
        console.error("Error:", error);
      });
  });
