# Hábitos Alimenticios Saludables

Para ejecutar este proyecto, es necesario seguir una serie de pasos tanto para el frontend como para el backend. Primero, clona este repositorio.

Para este proyecto, es **IMPORTANTE instalar Node.js v22.12.0**. Se recomienda instalar [nvm](https://github.com/nvm-sh/nvm), un manejador de versiones de Node, para facilitar futuras mejoras y permitir la instalación de múltiples versiones de Node.

Cada parte del proyecto debe ejecutarse en terminales diferentes: una terminal para el backend y otra para el frontend.

## Backend

1. Moverse al directorio `PaginaSS/backend`:

```bash
cd backend
```

2. Instalar dependencias:

```bash
npm i
```

3. Ejecutar el backend:

```bash
npm run start
```

> Esto montará el backend en [http://localhost:3000](http://localhost:3000), donde nuestra API estará escuchando todas las peticiones que haga el frontend.

Nota: para el backend se requiere crear el archivo .env de variables de entorno por temas de seguridad, con la siguiente estructura:

```
# archivo backend/.env
SECRET=cadenaMagica # para JWT
PORT=3000 # puerto del servidor

ADMIN_NAME=renato # admin 
ADMIN_PWD=12345678 # admin password
```
> [!IMPORTANT]    
> La implementación actual de la pagina tiene configurado solo un admin con usuario y constraseña definida.

## Frontend

1. Moverse al directorio `PaginaSS/frontend`:

```bash
cd frontend
```

2. Instalar dependencias:

```bash
npm i
```

3. Ejecutar el frontend:

```bash
npm run dev
```

> Para acceder al frontend, abre tu navegador y visita [http://localhost:5173](http://localhost:5173).

Para que algunas partes de la página funcionen correctamente, es necesario generar algunas recetas.

## Extras

A continuación te dejo algunas herramientas que me utilice y me ayudaron en el proceso:

- [sqliteviewer](https://sqliteviewer.app/) es un visualizador de archivos .db que SQLite genera, si quieres ver la estructura de tu base de datos te recomiendo usarlo.
- [SMAE 5ta edición](https://drive.google.com/file/d/1fkWbciHB7YhoPgBpyulkuuzI_zJi0fe3/view?mibextid=d3iphx) es el libro que ocupe para diseñar las tablas de los ingredientes.

## NOTAS

- Si realizas algún cambio en la estructura de las tablas de la base de datos, deberás detener el backend, borrar el archivo database.db y volver a ejecutar el backend.
- Para que realices tus cambios, mejoras o aportes te recomiendo que crees una nueva branch a partir de la mía (renato branch), esto por pura practicidad.
- Si tienes dudas sobre el proyecto puedes enviarme un correo a renato.sanchez3103@gmail.com o contacta a los primeros colaboradores del proyecto por medio de la Dra. Meliza.
