-- Base de Datos MySQL 8 para MenteClara
-- IMPORTANTE: este archivo está en UTF-8. Esta línea evita que los acentos se corrompan
-- (ej. "CÃ³mo" / "C├│mo") cuando se importa desde Windows con la codificación por defecto.
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS menteclara_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE menteclara_db;

-- 1. Tabla de Usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NULL,
    google_id VARCHAR(100) NULL UNIQUE,
    rol ENUM('usuario', 'psicologo', 'administrador') NOT NULL DEFAULT 'usuario',
    avatar_url VARCHAR(255) NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Perfil de Psicólogos
CREATE TABLE IF NOT EXISTS psicologos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL UNIQUE,
    cedula_profesional VARCHAR(50) NOT NULL,
    especialidad VARCHAR(120) NOT NULL,
    biografia TEXT NULL,
    anios_experiencia INT DEFAULT 1,
    estado_validacion ENUM('pendiente', 'aprobado', 'rechazado') NOT NULL DEFAULT 'pendiente',
    google_calendar_token TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- 3. Disponibilidad de Horarios de Psicólogos
CREATE TABLE IF NOT EXISTS disponibilidades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    psicologo_id INT NOT NULL,
    dia_semana TINYINT NOT NULL COMMENT '0=Domingo .. 6=Sabado',
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    FOREIGN KEY (psicologo_id) REFERENCES psicologos(id) ON DELETE CASCADE
);

-- 4. Citas
CREATE TABLE IF NOT EXISTS citas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    paciente_id INT NOT NULL,
    psicologo_id INT NOT NULL,
    fecha DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    motivo VARCHAR(255) NULL,
    estado ENUM('solicitada', 'confirmada', 'completada', 'cancelada') NOT NULL DEFAULT 'solicitada',
    google_event_id VARCHAR(255) NULL,
    sala_uuid VARCHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (paciente_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (psicologo_id) REFERENCES psicologos(id) ON DELETE CASCADE
);

-- 5. Mensajes de Chat por Cita
CREATE TABLE IF NOT EXISTS mensajes_chat (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cita_id INT NOT NULL,
    remitente_id INT NOT NULL,
    contenido TEXT NOT NULL,
    enviado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cita_id) REFERENCES citas(id) ON DELETE CASCADE,
    FOREIGN KEY (remitente_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- 6. Resultados de Tests de Autoevaluación
CREATE TABLE IF NOT EXISTS resultados_tests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    tipo_test VARCHAR(50) NOT NULL COMMENT 'estres, ansiedad, bienestar',
    puntaje INT NOT NULL,
    nivel VARCHAR(50) NOT NULL,
    recomendacion TEXT NOT NULL,
    realizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- 7. Registro Diario de Estado de Ánimo
CREATE TABLE IF NOT EXISTS estados_animo (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    nivel TINYINT NOT NULL COMMENT '1=Muy bajo .. 5=Excelente',
    etiqueta VARCHAR(50) NOT NULL,
    nota VARCHAR(255) NULL,
    fecha DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- 8. Contenido Informativo
CREATE TABLE IF NOT EXISTS contenidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    categoria ENUM('ansiedad', 'estres', 'mindfulness', 'habitos', 'autoestima') NOT NULL,
    resumen VARCHAR(300) NOT NULL,
    cuerpo TEXT NOT NULL,
    autor_id INT NULL,
    publicado BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- 9. Ejercicios Guiados
CREATE TABLE IF NOT EXISTS ejercicios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(150) NOT NULL,
    tipo ENUM('respiracion', 'relajacion', 'mindfulness') NOT NULL,
    descripcion TEXT NOT NULL,
    fases_json JSON NOT NULL COMMENT 'Ej: [{"nombre":"Inhala","segundos":4},{"nombre":"Sostén","segundos":7},{"nombre":"Exhala","segundos":8}]',
    ciclos_recomendados INT DEFAULT 4
);

-- 10. Líneas de Ayuda en Crisis (Respaldo local ThroughLine)
CREATE TABLE IF NOT EXISTS lineas_ayuda (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pais VARCHAR(10) NOT NULL DEFAULT 'MX',
    nombre VARCHAR(150) NOT NULL,
    telefono VARCHAR(50) NOT NULL,
    horario VARCHAR(100) NOT NULL,
    descripcion VARCHAR(255) NULL
);

-- 11. Refresh Tokens para rotación segura
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expira_en DATETIME NOT NULL,
    revocado BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- DATOS SEMILLA (SEEDS)
INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES
('Administrador MenteClara', 'admin@menteclara.mx', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'administrador'),
('Dra. Laura Mendoza', 'laura.psic@menteclara.mx', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'psicologo'),
('Dr. Carlos Ortega', 'carlos.psic@menteclara.mx', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'psicologo'),
('Jorge Reyes (Estudiante)', 'estudiante@menteclara.mx', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'usuario');
-- Nota: El hash corresponde a la contraseña "password"

INSERT INTO psicologos (usuario_id, cedula_profesional, especialidad, biografia, anios_experiencia, estado_validacion) VALUES
(2, 'CED-8492011', 'Ansiedad y Estrés Académico', 'Especialista en terapia cognitivo-conductual enfocada en jóvenes adultos y estudiantes universitarios.', 6, 'aprobado'),
(3, 'CED-9103482', 'Mindfulness y Regulación Emocional', 'Psicólogo clínico con enfoque en atención plena y manejo de crisis emocionales.', 4, 'aprobado');

INSERT INTO disponibilidades (psicologo_id, dia_semana, hora_inicio, hora_fin) VALUES
(1, 1, '09:00:00', '14:00:00'),
(1, 3, '10:00:00', '15:00:00'),
(1, 5, '09:00:00', '13:00:00'),
(2, 2, '11:00:00', '16:00:00'),
(2, 4, '11:00:00', '16:00:00');

INSERT INTO ejercicios (titulo, tipo, descripcion, fases_json, ciclos_recomendados) VALUES
('Respiración 4-7-8', 'respiracion', 'Técnica calmante para reducir la ansiedad aguda y preparar el cuerpo para el descanso.', '[{"nombre":"Inhala profundamente","segundos":4},{"nombre":"Mantén el aire","segundos":7},{"nombre":"Exhala lentamente","segundos":8}]', 4),
('Respiración Cuadrada (Box Breathing)', 'respiracion', 'Equilibra el sistema nervioso y mejora la concentración antes de exámenes o presentaciones.', '[{"nombre":"Inhala","segundos":4},{"nombre":"Sostén","segundos":4},{"nombre":"Exhala","segundos":4},{"nombre":"Pausa","segundos":4}]', 5),
('Escaneo Corporal Breve', 'mindfulness', 'Atención consciente a la tensión muscular para liberar estrés acumulado.', '[{"nombre":"Respira y observa hombros","segundos":10},{"nombre":"Relaja mandíbula y cuello","segundos":10},{"nombre":"Suelta tensión en espalda","segundos":10}]', 3);

INSERT INTO contenidos (titulo, categoria, resumen, cuerpo, autor_id) VALUES
('Cómo manejar el estrés previo a exámenes', 'estres', 'Estrategias prácticas para organizar el estudio y calmar la respuesta fisiológica del estrés.', 'El estrés académico es una respuesta natural ante demandas elevadas. Dividir las sesiones de estudio en bloques de 25 minutos, mantener higiene del sueño y practicar respiración diafragmática ayudan a recuperar el enfoque sin saturarte.', 2),
('Entendiendo la ansiedad en jóvenes adultos', 'ansiedad', 'Señales tempranas de ansiedad y cuándo considerar hablar con un profesional.', 'La ansiedad se manifiesta con pensamientos acelerados, tensión física y preocupación constante. Reconocerla sin juzgarte es el primer paso. Si interfiere con tus actividades diarias o descanso, buscar orientación psicológica es una decisión saludable.', 3),
('Introducción al Mindfulness cotidiano', 'mindfulness', 'Tres minutos al día para volver al momento presente.', 'No necesitas una hora en silencio para practicar atención plena. Puedes comenzar enfocándote en cinco respiraciones conscientes al despertar o prestando atención total a tus sentidos mientras tomas una bebida caliente.', 2);

-- NÚMEROS FICTICIOS: proyecto universitario. No corresponden a líneas reales de ayuda.
INSERT INTO lineas_ayuda (pais, nombre, telefono, horario, descripcion) VALUES
('MX', 'Línea de Apoyo Emocional (PRUEBA)', '000 000 0001', '24 horas (ejemplo)', 'NÚMERO DE PRUEBA: dato ficticio para demostración académica. No es una línea real.'),
('MX', 'Orientación Psicológica Universitaria (PRUEBA)', '000 000 0002', 'Lunes a viernes 9:00 a 17:00 (ejemplo)', 'NÚMERO DE PRUEBA: dato ficticio para demostración académica. No es una línea real.'),
('MX', 'Primeros Auxilios Psicológicos (PRUEBA)', '000 000 0003', 'Lunes a viernes 8:00 a 18:00 (ejemplo)', 'NÚMERO DE PRUEBA: dato ficticio para demostración académica. No es una línea real.');
