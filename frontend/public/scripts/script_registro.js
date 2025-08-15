// Manejo del formulario de registro

document.getElementById('registerButton').addEventListener('click', function(event) {
    event.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Validar que los campos no estén vacíos
    if (!username || !password || !confirmPassword) {
        alert("Por favor, complete todos los campos.");
        return;
    }

    // Verificar que las contraseñas coincidan
    if (password !== confirmPassword) {
        alert("Las contraseñas no coinciden.");
        return;
    }

    // Verificar que la contraseña tenga al menos 6 caracteres
    if (password.length < 6) {
        alert("La contraseña debe tener al menos 6 caracteres.");
        return;
    }

    // Enviar los datos al servidor para registrar al usuario
   fetch('http://localhost:3000/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alert('Usuario creado exitosamente');
            window.location.href = '/pages/login.html';  // Redirige al login después del registro
        } else {
            alert(data.message);  // Mostrar error (ej. "El nombre de usuario ya está registrado")
        }
    })
    .catch(error => console.error('Error:', error));
});
