const express = require("express");
const path = require("path");
const bodyParser = require("body-parser");
const bcrypt = require("bcryptjs");
const db = require("./database");
const session = require("express-session");
const multer = require("multer");
const cors = require("cors");
const sanitizeHtml = require("sanitize-html");
const fs = require("fs");
const { Parser } = require("json2csv");
const ExcelJS = require("exceljs");
const csvParser = require("csv-parser");

// para usar el archivo .env
const dotenv = require("dotenv");
dotenv.config();

const app = express();
app.use(
  cors({
    origin: "http://localhost:5173", // declarar el frontend en desarrollo
    credentials: true, // permitir las server side cookies
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
const port = process.env.PORT || 3000;
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Configuración de Multer para almacenar las imágenes
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage: storage });

// Configuración de Express para servir archivos estáticos
app.use(express.static(path.join(__dirname, "public")));

// Usamos body-parser para recibir los datos del formulario en JSON
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Configuración de sesión
app.use(
  session({
    secret: process.env.SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      maxAge: 1000 * 60 * 60,
    },
  })
);

// Ruta para servir la página principal (index.html)
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Ruta para registrar un nuevo usuario
app.post("/register", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: "Faltan datos de usuario o contraseña.",
    });
  }

  const checkUserQuery = "SELECT * FROM users WHERE username = ?";
  db.get(checkUserQuery, [username], (err, row) => {
    if (err) {
      return res
        .status(500)
        .json({ success: false, message: "Error al verificar el usuario." });
    }

    if (row) {
      return res.status(400).json({
        success: false,
        message: "El nombre de usuario ya está registrado.",
      });
    }

    bcrypt.hash(password, 10, (err, hashedPassword) => {
      if (err) {
        return res
          .status(500)
          .json({ success: false, message: "Error al cifrar la contraseña." });
      }

      const insertQuery =
        "INSERT INTO users (username, password) VALUES (?, ?)";
      db.run(insertQuery, [username, hashedPassword], function (err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: "Error al registrar el usuario.",
          });
        }
        res
          .status(200)
          .json({ success: true, message: "Usuario registrado exitosamente." });
      });
    });
  });
});

// Ruta para iniciar sesión
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: "Faltan datos de usuario o contraseña.",
    });
  }

  const query = "SELECT * FROM users WHERE username = ?";
  db.get(query, [username], (err, row) => {
    if (err) {
      return res
        .status(500)
        .json({ success: false, message: "Error al buscar el usuario." });
    }
    if (!row) {
      return res
        .status(400)
        .json({ success: false, message: "Usuario no encontrado." });
    }

    bcrypt.compare(password, row.password, (err, result) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: "Error al verificar la contraseña.",
        });
      }
      if (result) {
        req.session.user = {
          id: row.id,
          username: row.username,
          role: row.role,
        };
        res
          .status(200)
          .json({ success: true, message: "Inicio de sesión exitoso." });
      } else {
        res
          .status(400)
          .json({ success: false, message: "Contraseña incorrecta." });
      }
    });
  });
});

// Ruta para verificar el estado de la sesión
app.get("/session", (req, res) => {
  if (req.session.user) {
    res.json({ user: req.session.user });
  } else {
    res.json({ user: null });
  }
});

// Ruta para verificar el estado de la sesión (ADMINS)
app.get("/session_admin", (req, res) => {
  if (req.session.user && req.session.user.role == "administrador") {
    res.json({ user: req.session.user });
  } else {
    res.json({ user: null });
  }
});

// Middleware para proteger rutas
function isAuthenticated(req, res, next) {
  if (req.session.user) {
    return next();
  }
  res.redirect("/login.html");
}

// Middleware para proteger rutas (admins)
function isAdminAuthenticated(req, res, next) {
  if (req.session.user && req.session.user.role == "administrador") {
    return next();
  }
  res.redirect("/login.html");
}

// Ruta de logout
app.get("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res
        .status(500)
        .json({ success: false, message: "Error al cerrar sesión." });
    }
    res.clearCookie("connect.sid"); // borrar la cookie
    res.json({ success: true, message: "Sesión cerrada correctamente." }); // informar al frontend OK
  });
});

// Ruta para publicar una receta
app.post("/publicar", isAuthenticated, upload.single("imagen"), (req, res) => {
  const {
    titulo,
    preparacion,
    ingredientes,
    cantidad_ingredientes_ultraprocesados,
  } = req.body;
  const usuarioId = req.session.user.id;
  const imagen = req.file ? "/uploads/" + req.file.filename : "";

  if (!titulo || !preparacion || !ingredientes || !imagen) {
    return res
      .status(400)
      .json({ success: false, message: "Faltan datos de la receta." });
  }

  const insertQuery = `INSERT INTO recetas (titulo, preparacion, ingredientes, cantidad_ingredientes_ultraprocesados, imagen, usuario_id) VALUES (?, ?, ?, ?, ?,?)`;
  db.run(
    insertQuery,
    [
      titulo,
      preparacion,
      ingredientes,
      cantidad_ingredientes_ultraprocesados,
      imagen,
      usuarioId,
    ],
    function (err) {
      if (err) {
        return res
          .status(500)
          .json({ success: false, message: "Error al guardar la receta." });
      }
      res
        .status(200)
        .json({ success: true, message: "Receta publicada exitosamente." });
    }
  );
});

// Ruta para obtener las recetas
app.get("/recetas", isAuthenticated, (req, res) => {
  const usuarioId = req.session.user.id;

  const query = `
    SELECT r.id, r.titulo, r.imagen, r.cantidad_ingredientes_ultraprocesados, r.usuario_id, r.fecha_publicacion,
       u.username AS usuario_nombre, 
       (SELECT 1 FROM favoritos f WHERE f.usuario_id = ? AND f.receta_id = r.id LIMIT 1) AS is_favorito,
       (SELECT COUNT(*) FROM evaluacion_sano e WHERE e.receta_id = r.id) AS total_evaluaciones,
       (SELECT COUNT(*) FROM evaluacion_sano e WHERE e.receta_id = r.id AND e.tipo_evaluacion = 1) AS evaluaciones_positivas,
       (SELECT COUNT(*) FROM evaluacion_sano e WHERE e.receta_id = r.id AND e.tipo_evaluacion = 0) AS evaluaciones_negativas,
       (SELECT tipo_evaluacion FROM evaluacion_sano e WHERE e.receta_id = r.id AND e.usuario_id = ? LIMIT 1) AS valoracion_usuario
    FROM recetas r
    INNER JOIN users u ON u.id = r.usuario_id
    ORDER BY r.fecha_publicacion DESC;
  `;

  db.all(query, [usuarioId, usuarioId], (err, rows) => {
    if (err) {
      return res
        .status(500)
        .json({ success: false, message: "Error al obtener las recetas." });
    }

    const recetasSimplificadas = rows.map((receta) => {
      const totalEvaluaciones = receta.total_evaluaciones || 0;
      const evaluacionesPositivas = receta.evaluaciones_positivas || 0;
      const porcentajePositivas =
        totalEvaluaciones > 0
          ? (evaluacionesPositivas / totalEvaluaciones) * 100
          : 0;

      return {
        id: receta.id,
        titulo: receta.titulo,
        imagen: receta.imagen,
        cantidad_ingredientes_ultraprocesados:
          receta.cantidad_ingredientes_ultraprocesados,
        usuario_nombre: receta.usuario_nombre,
        is_favorito: receta.is_favorito,
        total_evaluaciones: totalEvaluaciones,
        porcentaje_positivas: porcentajePositivas.toFixed(2),
        valoracion_usuario:
          receta.valoracion_usuario !== null ? receta.valoracion_usuario : null,
      };
    });

    res.json(recetasSimplificadas);
  });
});

// Ruta para agregar o eliminar receta de favoritos
app.post("/favoritos/toggle", isAuthenticated, (req, res) => {
  const { recetaId } = req.body;
  const usuarioId = req.session.user.id;

  if (!recetaId) {
    return res
      .status(400)
      .json({ success: false, message: "Falta el ID de la receta." });
  }

  const checkFavoritoQuery =
    "SELECT * FROM favoritos WHERE usuario_id = ? AND receta_id = ?";
  db.get(checkFavoritoQuery, [usuarioId, recetaId], (err, row) => {
    if (err) {
      return res
        .status(500)
        .json({ success: false, message: "Error al verificar los favoritos." });
    }

    if (row) {
      const deleteQuery =
        "DELETE FROM favoritos WHERE usuario_id = ? AND receta_id = ?";
      db.run(deleteQuery, [usuarioId, recetaId], function (err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: "Error al eliminar la receta de favoritos.",
          });
        }
        res
          .status(200)
          .json({ success: true, message: "Receta eliminada de favoritos." });
      });
    } else {
      const insertQuery =
        "INSERT INTO favoritos (usuario_id, receta_id) VALUES (?, ?)";
      db.run(insertQuery, [usuarioId, recetaId], function (err) {
        if (err) {
          return res.status(500).json({
            success: false,
            message: "Error al agregar la receta a favoritos.",
          });
        }
        res
          .status(200)
          .json({ success: true, message: "Receta añadida a favoritos." });
      });
    }
  });
});

// Ruta para obtener las recetas favoritas del usuario
app.get("/favoritos", isAuthenticated, (req, res) => {
  const usuarioId = req.session.user.id;

  const query = `
    SELECT r.id, r.titulo, r.imagen, r.usuario_id, r.cantidad_ingredientes_ultraprocesados, r.fecha_publicacion, u.username AS usuario_nombre,
        (SELECT COUNT(*) FROM evaluacion_sano e WHERE e.receta_id = r.id) AS total_evaluaciones,
        (SELECT COUNT(*) FROM evaluacion_sano e WHERE e.receta_id = r.id AND e.tipo_evaluacion = 1) AS evaluaciones_positivas,
        (SELECT COUNT(*) FROM evaluacion_sano e WHERE e.receta_id = r.id AND e.tipo_evaluacion = 0) AS evaluaciones_negativas,
        (SELECT tipo_evaluacion FROM evaluacion_sano e WHERE e.receta_id = r.id AND e.usuario_id = ? LIMIT 1) AS valoracion_usuario
    FROM recetas r
    INNER JOIN favoritos f ON f.receta_id = r.id
    INNER JOIN users u ON u.id = r.usuario_id
    WHERE f.usuario_id = ?
    ORDER BY r.fecha_publicacion DESC;
  `;

  db.all(query, [usuarioId, usuarioId], (err, rows) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: "Error al obtener las recetas favoritas.",
      });
    }

    const recetasFavoritas = rows.map((receta) => {
      const totalEvaluaciones = receta.total_evaluaciones || 0;
      const evaluacionesPositivas = receta.evaluaciones_positivas || 0;
      const porcentajePositivas =
        totalEvaluaciones > 0
          ? (evaluacionesPositivas / totalEvaluaciones) * 100
          : 0;

      return {
        id: receta.id,
        titulo: receta.titulo,
        imagen: receta.imagen,
        cantidad_ingredientes_ultraprocesados:
          receta.cantidad_ingredientes_ultraprocesados,
        usuario_nombre: receta.usuario_nombre,
        total_evaluaciones: totalEvaluaciones,
        porcentaje_positivas: porcentajePositivas.toFixed(2),
        valoracion_usuario:
          receta.valoracion_usuario !== null ? receta.valoracion_usuario : null,
      };
    });

    res.json(recetasFavoritas);
  });
});

// Ruta para agregar, cambiar o eliminar la valoración de una receta
app.post("/valoracion/toggle", isAuthenticated, (req, res) => {
  const { recetaId, tipoEvaluacion } = req.body;
  const usuarioId = req.session.user.id;
  console.log("usarioId: ", usuarioId);

  if (
    tipoEvaluacion === undefined ||
    (tipoEvaluacion !== 0 && tipoEvaluacion !== 1)
  ) {
    return res.status(400).json({
      success: false,
      message: "Valoración inválida. Debe ser 0 o 1.",
    });
  }

  const checkValoracionQuery =
    "SELECT * FROM evaluacion_sano WHERE usuario_id = ? AND receta_id = ?";
  db.get(checkValoracionQuery, [usuarioId, recetaId], (err, row) => {
    if (err) {
      return res
        .status(500)
        .json({ success: false, message: "Error al verificar la valoración." });
    }

    if (row) {
      if (row.tipo_evaluacion === tipoEvaluacion) {
        const deleteValoracionQuery =
          "DELETE FROM evaluacion_sano WHERE usuario_id = ? AND receta_id = ?";
        db.run(deleteValoracionQuery, [usuarioId, recetaId], function (err) {
          if (err) {
            return res.status(500).json({
              success: false,
              message: "Error al eliminar la valoración.",
            });
          }
          res
            .status(200)
            .json({ success: true, message: "Valoración eliminada." });
        });
      } else {
        const updateValoracionQuery =
          "UPDATE evaluacion_sano SET tipo_evaluacion = ? WHERE usuario_id = ? AND receta_id = ?";
        db.run(
          updateValoracionQuery,
          [tipoEvaluacion, usuarioId, recetaId],
          function (err) {
            if (err) {
              return res.status(500).json({
                success: false,
                message: "Error al actualizar la valoración.",
              });
            }
            res
              .status(200)
              .json({ success: true, message: "Valoración actualizada." });
          }
        );
      }
    } else {
      const insertValoracionQuery =
        "INSERT INTO evaluacion_sano (usuario_id, receta_id, tipo_evaluacion) VALUES (?, ?, ?)";
      db.run(
        insertValoracionQuery,
        [usuarioId, recetaId, tipoEvaluacion],
        function (err) {
          if (err) {
            return res.status(500).json({
              success: false,
              message: "Error al insertar la valoración.",
            });
          }
          res
            .status(200)
            .json({ success: true, message: "Valoración agregada." });
        }
      );
    }
  });
});

// Ruta para receta completa
app.get("/fullreceta", isAuthenticated, (req, res) => {
  const usuarioId = req.session.user.id;
  const recetaId = req.query.id; // Obtener el ID de la receta de la URL

  if (!recetaId) {
    return res.status(400).json({
      success: false,
      message: "No se proporcionó el ID de la receta.",
    });
  }

  const query = `
    SELECT r.id, r.titulo, r.imagen, r.cantidad_ingredientes_ultraprocesados, r.usuario_id, r.fecha_publicacion, r.ingredientes, r.preparacion,
       u.username AS usuario_nombre, 
       (SELECT 1 FROM favoritos f WHERE f.usuario_id = ? AND f.receta_id = r.id LIMIT 1) AS is_favorito,
       (SELECT COUNT(*) FROM evaluacion_sano e WHERE e.receta_id = r.id) AS total_evaluaciones,
       (SELECT COUNT(*) FROM evaluacion_sano e WHERE e.receta_id = r.id AND e.tipo_evaluacion = 1) AS evaluaciones_positivas,
       (SELECT COUNT(*) FROM evaluacion_sano e WHERE e.receta_id = r.id AND e.tipo_evaluacion = 0) AS evaluaciones_negativas,
       (SELECT tipo_evaluacion FROM evaluacion_sano e WHERE e.receta_id = r.id AND e.usuario_id = ? LIMIT 1) AS valoracion_usuario
    FROM recetas r
    INNER JOIN users u ON u.id = r.usuario_id
    WHERE r.id = ?;
  `;

  db.get(query, [usuarioId, usuarioId, recetaId], (err, row) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: "Error al obtener la receta completa.",
      });
    }

    if (!row) {
      return res
        .status(404)
        .json({ success: false, message: "Receta no encontrada." });
    }

    const totalEvaluaciones = row.total_evaluaciones || 0;
    const evaluacionesPositivas = row.evaluaciones_positivas || 0;
    const porcentajePositivas =
      totalEvaluaciones > 0
        ? (evaluacionesPositivas / totalEvaluaciones) * 100
        : 0;

    let ingredientes = row.ingredientes;
    try {
      ingredientes = JSON.parse(ingredientes);
    } catch (e) {
      console.error("Error al parsear los ingredientes:", e);
      ingredientes = [];
    }

    // Obtener los IDs y las cantidades de los ingredientes
    const idCantidadMap = new Map(
      ingredientes.map((ing) => [ing.nombre, ing.cantidad])
    );
    const ids = [...idCantidadMap.keys()];

    if (ids.length > 0) {
      const placeholders = ids.map(() => "?").join(", ");
      const query = `
      SELECT 
        i.*, 
        c.nombre AS categoria_nombre, 
        u.nombre AS unidad_medida_nombre, 
        p.nombre AS presentacion_nombre
      FROM ingredientes i
      LEFT JOIN categorias c ON i.categoria_id = c.id
      LEFT JOIN unidades_medida u ON i.unidad_medida_id = u.id
      LEFT JOIN presentaciones p ON i.presentacion_id = p.id
      WHERE i.nombre IN (${placeholders})
    `;

      db.all(query, ids, (err, ingredientesDetallados) => {
        if (err) {
          console.error("Error al obtener ingredientes:", err);
          ingredientesDetallados = [];
        }

        // Agregar la cantidad correspondiente a cada ingrediente obtenido de la base de datos
        const ingredientesFinales = ingredientesDetallados.map((ing) => ({
          ...ing,
          cantidad: idCantidadMap.get(ing.nombre) || 0, // Añadir la cantidad desde el mapeo
        }));

        const recetaCompleta = {
          id: row.id,
          titulo: row.titulo,
          imagen: row.imagen,
          cantidad_ingredientes_ultraprocesados:
            row.cantidad_ingredientes_ultraprocesados,
          ingredientes: ingredientesFinales, // Ahora con cantidad agregada
          preparacion: row.preparacion,
          usuario_nombre: row.usuario_nombre,
          is_favorito: row.is_favorito,
          total_evaluaciones: totalEvaluaciones,
          porcentaje_positivas: porcentajePositivas.toFixed(2),
          valoracion_usuario:
            row.valoracion_usuario !== null ? row.valoracion_usuario : null,
          fecha_publicacion: row.fecha_publicacion,
        };

        res.json(recetaCompleta);
      });
    } else {
      // Si no hay ingredientes, devolver la receta sin ingredientes detallados
      const recetaCompleta = {
        id: row.id,
        titulo: row.titulo,
        imagen: row.imagen,
        cantidad_ingredientes_ultraprocesados:
          row.cantidad_ingredientes_ultraprocesados,
        ingredientes: [], // No hay ingredientes en la BD
        preparacion: row.preparacion,
        usuario_nombre: row.usuario_nombre,
        is_favorito: row.is_favorito,
        total_evaluaciones: totalEvaluaciones,
        porcentaje_positivas: porcentajePositivas.toFixed(2),
        valoracion_usuario:
          row.valoracion_usuario !== null ? row.valoracion_usuario : null,
        fecha_publicacion: row.fecha_publicacion,
      };

      res.json(recetaCompleta);
    }
  });
});

// Ruta para buscar recetas por título (por Renato Sanchez Loeza)
app.get("/buscar-recetas", isAuthenticated, (req, res) => {
  const usuarioId = req.session.user.id;
  const searchTerm = req.query.q; // Obtener el término de búsqueda de la URL

  if (!searchTerm) {
    return res.status(400).json({
      success: false,
      message: "No se proporcionó un término de búsqueda.",
    });
  }

  const query = `
    SELECT r.id, r.titulo, r.imagen, r.usuario_id, u.username AS usuario_nombre,
      (SELECT 1 FROM favoritos f WHERE f.usuario_id = ? AND f.receta_id = r.id LIMIT 1) AS is_favorito,
      (SELECT COUNT(*) FROM evaluacion_sano e WHERE e.receta_id = r.id) AS total_evaluaciones,
      (SELECT COUNT(*) FROM evaluacion_sano e WHERE e.receta_id = r.id AND e.tipo_evaluacion = 1) AS evaluaciones_positivas
    FROM recetas r
    INNER JOIN users u ON u.id = r.usuario_id
    WHERE LOWER(r.titulo) LIKE LOWER(?)
    LIMIT 20;
  `;

  db.all(query, [usuarioId, `%${searchTerm}%`], (err, rows) => {
    if (err) {
      return res
        .status(500)
        .json({ success: false, message: "Error al buscar recetas." });
    }

    const recetas = rows.map((row) => ({
      id: row.id,
      titulo: row.titulo,
      imagen: row.imagen,
      usuario_nombre: row.usuario_nombre,
      is_favorito: row.is_favorito,
      total_evaluaciones: row.total_evaluaciones || 0,
      porcentaje_positivas:
        row.total_evaluaciones > 0
          ? (
              (row.evaluaciones_positivas / row.total_evaluaciones) *
              100
            ).toFixed(2)
          : 0,
    }));

    res.json({ success: true, recetas });
  });
});

// APARTADO DE GESTION DE INGREDIENTES (por Renato Sanchez Loeza)
// ruta para obtener todas las categorias de ingredientes (solo valida para admins)
app.get("/ingredientes/opciones-registro", isAdminAuthenticated, (req, res) => {
  const queryCategorias =
    "SELECT id, nombre FROM categorias ORDER BY nombre ASC";
  const queryUnidades =
    "SELECT id, nombre, abreviatura FROM unidades_medida ORDER BY nombre ASC";
  const queryPresentaciones =
    "SELECT id, nombre FROM presentaciones ORDER BY nombre ASC";

  db.all(queryCategorias, [], (err, categorias) => {
    if (err) {
      return res.status(500).json({
        success: false,
        message: "Error al obtener categorías.",
      });
    }

    db.all(queryUnidades, [], (err, unidades_medida) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: "Error al obtener unidades de medida.",
        });
      }

      db.all(queryPresentaciones, [], (err, presentaciones) => {
        if (err) {
          return res.status(500).json({
            success: false,
            message: "Error al obtener presentaciones.",
          });
        }

        res.json({
          success: true,
          categorias,
          unidades_medida,
          presentaciones,
        });
      });
    });
  });
});

// ruta para registrar un nuevo ingrediente (solo valida para admins)
app.post("/ingredientes/agregar", isAdminAuthenticated, (req, res) => {
  let {
    nombre,
    categoria,
    unidad_medida_id,
    presentacion_id,
    cantidad_sugerida,
    proteina,
    lipidos,
    hidratos_carbono,
    colesterol,
    azucar,
    fibra,
    vitamina_a,
    acido_ascorbico,
    acido_folico,
    calcio,
    hierro,
    potasio,
    sodio,
    fosforo,
    indice_glucemico,
    carga_glucemica,
  } = req.body;

  // verificar si los datos obligatorios estan presentes
  if (!nombre || !categoria || !unidad_medida_id) {
    return res
      .status(400)
      .json({ success: false, message: "Todos los campos son obligatorios." });
  }

  // limpiar el nombre para evitar etiquetas HTML
  nombre = sanitizeHtml(nombre, {
    allowedTags: [], // borrar etiquetas HTML
    allowedAttributes: {}, // borrar atributos
  }).trim();

  nombre = nombre.replace(/[<>\/"'&]/g, ""); // eliminar caracteres especiales

  const query =
    "INSERT INTO ingredientes (nombre, categoria_id, unidad_medida_id, presentacion_id, cantidad_sugerida, proteina, lipidos, hidratos_carbono, colesterol, azucar, fibra, vitamina_a, acido_ascorbico, acido_folico, calcio, hierro, potasio, sodio, fosforo, indice_glucemico, carga_glucemica) " +
    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

  const params = [
    nombre,
    categoria,
    unidad_medida_id,
    presentacion_id,
    cantidad_sugerida,
    proteina,
    lipidos,
    hidratos_carbono,
    colesterol,
    azucar,
    fibra,
    vitamina_a,
    acido_ascorbico,
    acido_folico,
    calcio,
    hierro,
    potasio,
    sodio,
    fosforo,
    indice_glucemico,
    carga_glucemica,
  ];

  db.run(query, params, function (err) {
    if (err) {
      return res.status(500).json({
        success: false,
        message: "Error al registrar el ingrediente.",
      });
    }
    res.json({
      success: true,
      message: "Ingrediente registrado con éxito.",
      id: this.lastID,
    });
  });
});

// ruta para obtener los ingredientes agrupados por categoria (abierta a todos los usuarios)
// muy util para visualizar y obtener todos los ingredientes ya registrados
app.get("/ingredientes/obtener_por_categoria", isAuthenticated, (req, res) => {
  const query = `
    SELECT 
      i.id, 
      i.nombre, 
      c.nombre AS categoria,
      u.abreviatura AS unidad_medida,
      p.nombre AS presentacion
    FROM ingredientes i
    INNER JOIN categorias c ON i.categoria_id = c.id
    INNER JOIN unidades_medida u ON i.unidad_medida_id = u.id
    INNER JOIN presentaciones p ON i.presentacion_id = p.id
    ORDER BY c.nombre, i.nombre;
  `;

  db.all(query, [], (err, rows) => {
    if (err) {
      console.log(err);
      return res.status(500).json({
        success: false,
        message: "Error al obtener los ingredientes.",
      });
    }

    const ingredientesPorCategoria = {};
    rows.forEach((row) => {
      if (!ingredientesPorCategoria[row.categoria]) {
        ingredientesPorCategoria[row.categoria] = [];
      }
      ingredientesPorCategoria[row.categoria].push({
        id: row.id, // id
        nombre: row.nombre, // nombre
        unidad_medida: row.unidad_medida, // unidad_medida_id de medida
        presentacion: row.presentacion, // unidad_medida_id de medida
      });
    });

    res.json({ success: true, ingredientes: ingredientesPorCategoria });
  });
});

// exportar base de datos de ingredientes (solo valida para admins)
app.get("/ingredientes/exportar", isAdminAuthenticated, async (req, res) => {
  const { formato } = req.query; // exportar los ingredientes en .csv o .xlsx

  const query = `
    SELECT 
      i.nombre, 
      c.nombre AS categoria,
      u.nombre AS unidad_medida,
      i.cantidad_sugerida,
      i.proteina,
      i.lipidos,
      i.hidratos_carbono,
      i.colesterol,
      i.azucar,
      i.fibra,
      i.vitamina_a,
      i.acido_ascorbico,
      i.acido_folico,
      i.calcio,
      i.hierro,
      i.potasio,
      i.sodio,
      i.fosforo,
      i.indice_glucemico,
      i.carga_glucemica,
      p.nombre AS presentacion
    FROM ingredientes i
    INNER JOIN categorias c ON i.categoria_id = c.id
    INNER JOIN unidades_medida u ON i.unidad_medida_id = u.id
    INNER JOIN presentaciones p ON i.presentacion_id = p.id
    ORDER BY c.nombre, i.nombre;
  `;

  db.all(query, [], async (err, rows) => {
    if (err) {
      console.log(err);
      return res.status(500).json({
        success: false,
        message: "Error al obtener los ingredientes.",
      });
    }

    if (formato === "csv") {
      try {
        const json2csvParser = new Parser();
        // si se trata de exportar la base de
        // datos sin ningun ingrediente registrado
        // se envia un formato csv vacio
        const csv =
          rows.length == 0
            ? json2csvParser.parse({
                nombre: "",
                categoria: "",
                unidad_medida: "",
                cantidad_sugerida: 0,
                proteina: 0,
                lipidos: 0,
                hidratos_carbono: 0,
                colesterol: 0,
                azucar: 0,
                fibra: 0,
                vitamina_a: 0,
                acido_ascorbico: 0,
                acido_folico: 0,
                calcio: 0,
                hierro: 0,
                potasio: 0,
                sodio: 0,
                fosforo: 0,
                indice_glucemico: 0,
                carga_glucemica: 0,
                presentacion: "",
              })
            : json2csvParser.parse(rows);
        res.header("Content-Type", "text/csv");
        res.attachment("ingredientes.csv");
        return res.send(csv);
      } catch (error) {
        console.error(error);
        return res
          .status(500)
          .json({ success: false, message: "Error al generar CSV." });
      }
    } else if (formato === "xlsx") {
      try {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet("Ingredientes");
        worksheet.columns = [
          { header: "nombre", key: "nombre", width: 30 },
          { header: "categoria", key: "categoria", width: 20 },
          { header: "unidad_medida", key: "unidad_medida", width: 15 },
          { header: "cantidad_sugerida", key: "cantidad_sugerida", width: 15 },
          { header: "proteina", key: "proteina", width: 10 },
          { header: "lipidos", key: "lipidos", width: 10 },
          { header: "hidratos_carbono", key: "hidratos_carbono", width: 15 },
          { header: "colesterol", key: "colesterol", width: 10 },
          { header: "azucar", key: "azucar", width: 10 },
          { header: "fibra", key: "fibra", width: 10 },
          { header: "vitamina_a", key: "vitamina_a", width: 10 },
          { header: "acido_ascorbico", key: "acido_ascorbico", width: 15 },
          { header: "acido_folico", key: "acido_folico", width: 15 },
          { header: "calcio", key: "calcio", width: 10 },
          { header: "hierro", key: "hierro", width: 10 },
          { header: "potasio", key: "potasio", width: 10 },
          { header: "sodio", key: "sodio", width: 10 },
          { header: "fosforo", key: "fosforo", width: 10 },
          { header: "indice_glucemico", key: "indice_glucemico", width: 15 },
          { header: "carga_glucemica", key: "carga_glucemica", width: 15 },
          { header: "presentacion", key: "presentacion", width: 20 },
        ];
        worksheet.addRows(rows);

        res.header(
          "Content-Type",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.attachment("ingredientes.xlsx");

        await workbook.xlsx.write(res);
        return res.end();
      } catch (error) {
        console.error(error);
        return res
          .status(500)
          .json({ success: false, message: "Error al generar XLSX." });
      }
    } else {
      return res.status(400).json({
        success: false,
        message: "Formato no válido. Use 'csv' o 'xlsx'.",
      });
    }
  });
});

// importar base de datos de ingredientes (solo valida para admins)
app.post(
  "/ingredientes/importar",
  isAdminAuthenticated,
  upload.single("archivo"),
  async (req, res) => {
    // verificamos que se envie un archivo
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "No se subió ningún archivo." });
    }

    // verificamos que sea del formato compatible
    const { path, mimetype } = req.file;
    const isCSV = mimetype === "text/csv";
    const isXLSX =
      mimetype ===
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    if (!isCSV && !isXLSX) {
      fs.unlinkSync(path);
      return res.status(400).json({
        success: false,
        message: "Formato no válido. Use CSV o XLSX.",
      });
    }

    try {
      const ingredientes = [];
      if (isCSV) {
        try {
          fs.createReadStream(path)
            .pipe(csvParser())
            .on("data", (row) => {
              if (validarFila(row)) {
                ingredientes.push(row); // validamos si el formato es correcto
              }
            })
            .on("end", () => {
              if (ingredientes.length === 0) {
                // en caso de formato erroneo abortamos la carga
                fs.unlinkSync(path);
                return res.status(400).json({
                  success: false,
                  message: "El archivo no contiene datos válidos.",
                });
              } else {
                procesarIngredientes(ingredientes, res, path);
              }
            });
        } catch (error) {
          console.error(error);
        }
      } else if (isXLSX) {
        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.readFile(path);
        const worksheet = workbook.getWorksheet(1);
        let formatoIncorrecto = false;
        worksheet.eachRow((row, rowNumber) => {
          if (rowNumber > 1) {
            const ingrediente = {
              nombre: row.getCell(1).value,
              categoria: row.getCell(2).value,
              unidad_medida: row.getCell(3).value,
              cantidad_sugerida: row.getCell(4).value,
              proteina: row.getCell(5).value,
              lipidos: row.getCell(6).value,
              hidratos_carbono: row.getCell(7).value,
              colesterol: row.getCell(8).value,
              azucar: row.getCell(9).value,
              fibra: row.getCell(10).value,
              vitamina_a: row.getCell(11).value,
              acido_ascorbico: row.getCell(12).value,
              acido_folico: row.getCell(13).value,
              calcio: row.getCell(14).value,
              hierro: row.getCell(15).value,
              potasio: row.getCell(16).value,
              sodio: row.getCell(17).value,
              fosforo: row.getCell(18).value,
              indice_glucemico: row.getCell(19).value,
              carga_glucemica: row.getCell(20).value,
              presentacion: row.getCell(21).value,
            };
            if (!validarFila(ingrediente)) {
              formatoIncorrecto = true;
            } else {
              ingredientes.push(ingrediente);
            }
          }
        });
        if (formatoIncorrecto || ingredientes.length === 0) {
          fs.unlinkSync(path);
          return res.status(400).json({
            success: false,
            message: "El archivo tiene un formato incorrecto.",
          });
        }
        procesarIngredientes(ingredientes, res, path);
      }
    } catch (error) {
      console.error(error);
      fs.unlinkSync(path);
      return res
        .status(500)
        .json({ success: false, message: "Error al procesar el archivo." });
    }
  }
);

// funcion para verficar que el nombre de las columnas es correcto
// util para evitar que el sistema caiga al intentar insertar datos
// en una columna que no existe (p.e. cuando el usuario escribe
// "Noombre" en vez de "nombre" o semejantes)
function validarFila(row) {
  return (
    row.nombre &&
    row.categoria &&
    row.unidad_medida &&
    row.presentacion &&
    !isNaN(row.proteina) &&
    !isNaN(row.lipidos) &&
    !isNaN(row.hidratos_carbono) &&
    !isNaN(row.colesterol) &&
    !isNaN(row.azucar) &&
    !isNaN(row.fibra) &&
    !isNaN(row.vitamina_a) &&
    !isNaN(row.acido_ascorbico) &&
    !isNaN(row.acido_folico) &&
    !isNaN(row.calcio) &&
    !isNaN(row.hierro) &&
    !isNaN(row.potasio) &&
    !isNaN(row.sodio) &&
    !isNaN(row.fosforo) &&
    !isNaN(row.indice_glucemico) &&
    !isNaN(row.carga_glucemica) &&
    !isNaN(row.cantidad_sugerida)
  );
}

// funcion para procesar y cargar los ingredientes
// se eliminan los ingredientes de la base de datos
// y se insertan lo nuevos datos (se valida si estan
// correctos y completos)
async function procesarIngredientes(ingredientes, res, filePath) {
  const deleteQuery = `
    DELETE FROM ingredientes;
    DELETE FROM sqlite_sequence SET=0 WHERE name='ingredientes';
    VACUUM;
  `;

  let errors = [];
  let duplicates = [];

  try {
    // Ejecutar la consulta para resetear el autoincremento
    await new Promise((resolve, reject) => {
      db.run(deleteQuery, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const insertQuery = `INSERT INTO ingredientes (
      nombre, categoria_id, unidad_medida_id, cantidad_sugerida, proteina, lipidos, hidratos_carbono, colesterol,
      azucar, fibra, vitamina_a, acido_ascorbico, acido_folico, calcio, hierro, potasio, sodio, fosforo,
      indice_glucemico, carga_glucemica, presentacion_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    const insertStmt = db.prepare(insertQuery);

    for (const ing of ingredientes) {
      try {
        const nombre = await obtenerId("ingredientes", "nombre", ing.nombre);
        const categoria_id = await obtenerId(
          "categorias",
          "nombre",
          ing.categoria
        );
        const unidad_medida_id = await obtenerId(
          "unidades_medida",
          "nombre",
          ing.unidad_medida
        );
        const presentacion_id = await obtenerId(
          "presentaciones",
          "nombre",
          ing.presentacion
        );

        // Verificar que los datos existan en la base de datos
        if (!categoria_id || !unidad_medida_id || !presentacion_id) {
          errors.push(ing.nombre);
          continue;
        }
        if (nombre) {
          duplicates.push(ing.nombre);
          continue;
        }

        // Limpiar el nombre para evitar inyección de HTML
        let nombre_limpio = sanitizeHtml(ing.nombre, {
          allowedTags: [],
          allowedAttributes: {},
        })
          .trim()
          .replace(/[<>\/"'&]/g, "");

        insertStmt.run(
          nombre_limpio,
          categoria_id,
          unidad_medida_id,
          ing.cantidad_sugerida,
          ing.proteina,
          ing.lipidos,
          ing.hidratos_carbono,
          ing.colesterol,
          ing.azucar,
          ing.fibra,
          ing.vitamina_a,
          ing.acido_ascorbico,
          ing.acido_folico,
          ing.calcio,
          ing.hierro,
          ing.potasio,
          ing.sodio,
          ing.fosforo,
          ing.indice_glucemico,
          ing.carga_glucemica,
          presentacion_id
        );
      } catch (error) {
        console.error("Error al insertar ingrediente:", error);
      }
    }

    insertStmt.finalize();

    // Eliminar archivo solo si hay errores
    if (errors.length > 0 || duplicates.length > 0) {
      fs.unlinkSync(filePath);
      return res.status(500).json({
        success: false,
        message: `${
          errors.length > 0
            ? "Error en datos de ingredientes: " + errors.join(", ")
            : ""
        }\n${
          duplicates.length > 0 ? "Duplicados: " + duplicates.join(", ") : ""
        }.`,
      });
    }

    // Si todo sale bien
    fs.unlinkSync(filePath);
    return res.status(200).json({
      success: true,
      message: "Base de datos actualizada con éxito.",
    });
  } catch (error) {
    console.error("Error al reiniciar el autoincremento:", error);
    fs.unlinkSync(filePath);
    return res.status(500).json({
      success: false,
      message: "Error al eliminar datos antiguos.",
    });
  }
}

// funcion para verificar si x dato ya se encuentra en la base de datos
// util para verficar si una categoria se encuentra registrada o
// si un nombre de ingrediente ya se encuentra registrado.
function obtenerId(tabla, campo, valor) {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT id FROM ${tabla} WHERE ${campo} = ?`,
      [valor],
      (err, row) => {
        if (err) reject(err);
        else resolve(row ? row.id : null);
      }
    );
  });
}

// busqueda de ingredientes
// se utiliza para agregar ingredientes de forma dinamica
app.get("/ingredientes/buscar", isAuthenticated, (req, res) => {
  const query = req.query.query;

  if (!query) {
    return res.status(400).json({
      success: false,
      message: "Falta el parámetro de búsqueda.",
    });
  }

  const sql = `
    SELECT 
      i.id, 
      i.nombre, 
      u.abreviatura AS unidad_medida,
      p.nombre AS presentacion
    FROM ingredientes i
    INNER JOIN unidades_medida u ON i.unidad_medida_id = u.id
    INNER JOIN presentaciones p ON i.presentacion_id = p.id
    WHERE i.nombre LIKE ?
    ORDER BY i.nombre
    LIMIT 5;
  `;

  db.all(sql, [`%${query}%`], (err, rows) => {
    if (err) {
      console.log(err);
      return res.status(500).json({
        success: false,
        message: "Error al buscar ingredientes.",
      });
    }

    res.json({ success: true, ingredientes: rows });
  });
});

// Arranca el servidor
app.listen(port, () => {
  console.log(`Servidor escuchando en http://localhost:${port}`);
});
