const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const bcrypt = require("bcryptjs");

// para usar el archivo .env
const dotenv = require("dotenv");
dotenv.config();

// Crear o abrir la base de datos
const db = new sqlite3.Database(path.join(__dirname, "database.db"), (err) => {
  if (err) {
    console.error("Error al abrir la base de datos:", err.message);
  } else {
    console.log("Base de datos conectada con éxito.");
  }
});

// Crear las tablas si no existen
db.serialize(() => {
  // Tabla de usuarios con rol
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT CHECK(role IN ('usuario', 'administrador')) NOT NULL DEFAULT 'usuario'
    )
  `);
  // registramos un admin por defecto
  registrarAdminPorDefecto();

  // Tabla de recetas
  db.run(
    `
    CREATE TABLE IF NOT EXISTS recetas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL,
      preparacion TEXT NOT NULL,
      ingredientes TEXT NOT NULL,
      imagen TEXT NOT NULL,
      usuario_id INTEGER NOT NULL,
      cantidad_ingredientes_ultraprocesados INTEGER NOT NULL,
      fecha_publicacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(usuario_id) REFERENCES users(id)
    )
  `,
    (err) => {
      if (err) {
        console.error("Error al crear la tabla de recetas:", err.message);
      } else {
        console.log("Tabla 'recetas' creada correctamente.");
      }
    }
  );

  // Tabla de favoritos
  db.run(
    `
    CREATE TABLE IF NOT EXISTS favoritos (
      usuario_id INTEGER NOT NULL,
      receta_id INTEGER NOT NULL,
      FOREIGN KEY(usuario_id) REFERENCES users(id),
      FOREIGN KEY(receta_id) REFERENCES recetas(id)
      )
      `,
    (err) => {
      if (err) {
        console.error("Error al crear la tabla de favoritos:", err.message);
      } else {
        console.log("Tabla 'favoritos' creada correctamente.");
      }
    }
  );

  // Tabla de evaluación de sano/no sano
  db.run(
    `
    CREATE TABLE IF NOT EXISTS evaluacion_sano (
      usuario_id INTEGER NOT NULL,
      receta_id INTEGER NOT NULL,
      tipo_evaluacion INTEGER NOT NULL,  -- 0 para 'no sano', 1 para 'sano'
      FOREIGN KEY(usuario_id) REFERENCES users(id),
      FOREIGN KEY(receta_id) REFERENCES recetas(id)
    )
  `,
    (err) => {
      if (err) {
        console.error(
          "Error al crear la tabla de evaluacion_sano:",
          err.message
        );
      } else {
        console.log("Tabla 'evaluacion_sano' creada correctamente.");
      }
    }
  );

  // Tabla de categorías de ingredientes
  db.run(
    `
    CREATE TABLE IF NOT EXISTS categorias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT UNIQUE NOT NULL
    )
  `,
    (err) => {
      if (err) {
        console.error("Error al crear la tabla de categorias:", err.message);
      } else {
        console.log("Tabla 'categorias' creada correctamente.");
      }
    }
  );

  db.run(
    `CREATE TABLE IF NOT EXISTS presentaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT UNIQUE NOT NULL
    )`,
    (err) => {
      if (err) {
        console.error(
          "Error al crear la tabla de presentaciones:",
          err.message
        );
      } else {
        console.log("Tabla 'presentaciones' creada correctamente.");
      }
    }
  );

  // Tabla de unidades de medida
  db.run(
    `
    CREATE TABLE IF NOT EXISTS unidades_medida (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT UNIQUE NOT NULL,
      abreviatura TEXT UNIQUE NOT NULL
      )
      `,
    (err) => {
      if (err) {
        console.error(
          "Error al crear la tabla de unidades_medida:",
          err.message
        );
      } else {
        console.log("Tabla 'unidades_medida' creada correctamente.");
      }
    }
  );
  cargarCategorias();
  cargarMedidas();
  cargarPresentaciones();

  db.run(
    `
  CREATE TABLE IF NOT EXISTS ingredientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT UNIQUE NOT NULL,
    categoria_id INTEGER NOT NULL,
    unidad_medida_id INTEGER NOT NULL,
    cantidad_sugerida REAL NOT NULL,
    proteina REAL NOT NULL,
    lipidos REAL NOT NULL,
    hidratos_carbono REAL NOT NULL,
    colesterol REAL NOT NULL,
    azucar REAL NOT NULL,
    fibra REAL NOT NULL,
    vitamina_a REAL NOT NULL,
    acido_ascorbico REAL NOT NULL,
    acido_folico REAL NOT NULL,
    calcio REAL NOT NULL,
    hierro REAL NOT NULL,
    potasio REAL NOT NULL,
    sodio REAL NOT NULL,
    fosforo REAL NOT NULL,
    indice_glucemico REAL NOT NULL,
    carga_glucemica REAL NOT NULL,
    presentacion_id INTEGER NOT NULL,
    FOREIGN KEY(categoria_id) REFERENCES categorias(id),
    FOREIGN KEY(unidad_medida_id) REFERENCES unidades_medida(id),
    FOREIGN KEY(presentacion_id) REFERENCES presentaciones(id)
  )
  `,
    (err) => {
      if (err) {
        console.error("Error al crear la tabla de ingredientes:", err.message);
      } else {
        console.log("Tabla 'ingredientes' creada correctamente.");
      }
    }
  );
});

module.exports = db;

// agrega un administrador por defecto, el cual tiene
// permiso para registrar nuevos ingredientes a la base
// de datos, si deseas cambiar el nombre y contraseña del 
// administrador modifica el archivo .env en los campos ADMIN_NAME y ADMIN_PWD

function registrarAdminPorDefecto() {
  const adminUsername = process.env.ADMIN_NAME;
  const adminPassword = process.env.ADMIN_PWD;

  // Verificar si ya existe un administrador
  db.get('SELECT * FROM users WHERE role = "administrador"', [], (err, row) => {
    if (err) {
      console.error("Error al verificar el administrador:", err.message);
      return;
    }

    // No existe un administrador, lo creamos
    bcrypt.hash(adminPassword, 10, (err, hashedPassword) => {
      if (err) {
        console.error(
          "Error al cifrar la contraseña del administrador:",
          err.message
        );
        return;
      }

      const insertQuery =
        "INSERT INTO users (username, password, role) VALUES (?, ?, ?)";
      db.run(
        insertQuery,
        [adminUsername, hashedPassword, "administrador"],
        (err) => {
          if (err) {
            if (
              err.message ==
              "SQLITE_CONSTRAINT: UNIQUE constraint failed: users.username"
            ) {
              console.log(`Ya hay un administrador llamado: ${adminUsername}`);
            } else {
              console.error(
                "Error al registrar el administrador por defecto:",
                err.message
              );
            }
          } else {
            console.log("Administrador por defecto registrado con éxito.");
          }
        }
      );
    });
  });
}

// agraga las categorias posibles a la base de datos para agregar ingredientes
function cargarCategorias() {
  // Insertar las categorías de ingredientes
  const categorias = [
    "Verduras",
    "Frutas",
    "Cereales sin grasa",
    "Cereales con grasa",
    "Leguminosas",
    "Origen animal muy bajo aporte de grasa",
    "Origen animal bajo aporte de grasa",
    "Origen animal moderado aporte de grasa",
    "Origen animal alto aporte de grasa",
    "Leche descremada",
    "Leche semidescremada",
    "Leche entera",
    "Leche con azúcar",
    "Grasas sin proteína",
    "Grasas con proteína",
    "Azúcares sin grasa",
    "Azúcares con grasa",
    "Libres de energía",
    "Bebidas alcohólicas",
  ];

  categorias.forEach((categoria) => {
    db.run(
      `INSERT OR IGNORE INTO categorias (nombre) VALUES (?)`,
      [categoria],
      (err) => {
        if (err) {
          console.error(
            `Error al insertar categoría '${categoria}':`,
            err.message
          );
        }
      }
    );
  });

  console.log("Categorías insertadas correctamente.");
}

function cargarMedidas() {
  // Insertar las unidades de medida básicas de cocina
  const unidades = [
    ["Mililitros", "ml"],
    ["Litros", "l"],
    ["Piezas", "pza"],
    ["Cucharadas", "cda"],
    ["Cucharaditas", "cdta"],
    ["Tazas", "tza"],
    ["Gramos", "g"],
    ["Kilogramos", "kg"],
    ["Onzas", "oz"],
    ["Libras", "lb"],
  ];

  unidades.forEach(([nombre, abreviatura]) => {
    db.run(
      `INSERT OR IGNORE INTO unidades_medida (nombre, abreviatura) VALUES (?, ?)`,
      [nombre, abreviatura],
      (err) => {
        if (err) {
          console.error(`Error al insertar unidad '${nombre}':`, err.message);
        }
      }
    );
  });

  console.log("Unidades de medida insertadas correctamente.");
}

function cargarPresentaciones() {
  // Insertar las presentaciones de ingredientes
  const presentaciones = [
    "Crudo",
    "Deshidratado",
    "Hervido",
    "Seco con azúcar",
    "Seco con sal",
    "Cocido",
    "Cocido con especias",
    "Enlatado en agua",
    "Enlatado en aceite",
    "Procesado",
    "Líquido"
  ];

  presentaciones.forEach((presentacion) => {
    db.run(
      `INSERT OR IGNORE INTO presentaciones (nombre) VALUES (?)`,
      [presentacion],
      (err) => {
        if (err) {
          console.error(
            `Error al insertar presentación '${presentacion}':`,
            err.message
          );
        }
      }
    );
  });

  console.log("Presentaciones insertadas correctamente.");
}