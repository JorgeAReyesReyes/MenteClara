const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { Usuario, Psicologo } = require('../models');
const { verificarIdTokenGoogle } = require('../integrations/google.adapter');
const { esEmailValido, esPasswordSegura, MENSAJE_PASSWORD } = require('../utils/validators');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: { error: 'Demasiados intentos de autenticación, intenta más tarde.' }
});

function generarTokens(usuario) {
  const payload = { id: usuario.id, email: usuario.email, rol: usuario.rol, nombre: usuario.nombre };
  const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m'
  });
  const refreshToken = jwt.sign({ id: usuario.id }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d'
  });
  return { accessToken, refreshToken };
}

// COOKIE_SAMESITE=none es necesario si frontend y API están en dominios distintos (p. ej. Vercel + Render).
function opcionesCookie() {
  const sameSite = ['lax', 'strict', 'none'].includes(process.env.COOKIE_SAMESITE) ? process.env.COOKIE_SAMESITE : 'lax';
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || sameSite === 'none',
    sameSite
  };
}

function setRefreshCookie(res, token) {
  res.cookie('refresh_token', token, { ...opcionesCookie(), maxAge: 7 * 24 * 60 * 60 * 1000 });
}

router.post('/register', authLimiter, async (req, res) => {
  try {
    const { nombre, email, password, rol, cedula_profesional, especialidad, biografia } = req.body;
    if (!nombre || !email || !password) {
      return res.status(400).json({ error: 'Nombre, correo y contraseña requeridos' });
    }
    if (typeof nombre !== 'string' || nombre.trim().length < 2 || nombre.length > 120 ||
        !esEmailValido(email) ||
        typeof password !== 'string') {
      return res.status(400).json({ error: 'Datos inválidos: nombre y correo válido requeridos' });
    }
    if (!esPasswordSegura(password)) {
      return res.status(400).json({ error: MENSAJE_PASSWORD });
    }
    const emailNormalizado = email.trim().toLowerCase();
    const existente = await Usuario.findOne({ where: { email: emailNormalizado } });
    if (existente) {
      return res.status(409).json({ error: 'El correo ya se encuentra registrado' });
    }
    const rolAsignado = rol === 'psicologo' ? 'psicologo' : 'usuario';
    const password_hash = await bcrypt.hash(password, 10);
    const usuario = await Usuario.create({ nombre: nombre.trim(), email: emailNormalizado, password_hash, rol: rolAsignado });

    if (rolAsignado === 'psicologo') {
      await Psicologo.create({
        usuario_id: usuario.id,
        cedula_profesional: cedula_profesional || 'EN-TRAMITE',
        especialidad: especialidad || 'Psicología General',
        biografia: biografia || '',
        estado_validacion: 'pendiente'
      });
    }

    const { accessToken, refreshToken } = generarTokens(usuario);
    setRefreshCookie(res, refreshToken);
    res.status(201).json({
      accessToken,
      usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol }
    });
  } catch (err) {
    res.status(500).json({ error: 'Error al registrar usuario', detalle: err.message });
  }
});

router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'Correo y contraseña requeridos' });
    const usuario = await Usuario.findOne({ where: { email: String(email || '').trim().toLowerCase() } });
    if (!usuario || !usuario.password_hash || !usuario.activo) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
    const valido = await bcrypt.compare(password, usuario.password_hash);
    if (!valido) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
    const { accessToken, refreshToken } = generarTokens(usuario);
    setRefreshCookie(res, refreshToken);
    res.json({
      accessToken,
      usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol }
    });
  } catch (err) {
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

router.post('/google', async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) return res.status(400).json({ error: 'idToken requerido' });
    const perfil = await verificarIdTokenGoogle(idToken);
    let usuario = await Usuario.findOne({ where: { email: perfil.email.toLowerCase() } });
    if (!usuario) {
      usuario = await Usuario.create({
        nombre: perfil.nombre,
        email: perfil.email.toLowerCase(),
        google_id: perfil.googleId,
        avatar_url: perfil.avatarUrl,
        rol: 'usuario'
      });
    } else if (!usuario.google_id) {
      usuario.google_id = perfil.googleId;
      await usuario.save();
    }
    if (!usuario.activo) return res.status(401).json({ error: 'Cuenta desactivada' });
    const { accessToken, refreshToken } = generarTokens(usuario);
    setRefreshCookie(res, refreshToken);
    res.json({
      accessToken,
      usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol }
    });
  } catch (err) {
    res.status(401).json({ error: 'No se pudo autenticar con Google' });
  }
});

router.post('/refresh', async (req, res) => {
  const token = req.cookies?.refresh_token;
  if (!token) return res.status(401).json({ error: 'Sin refresh token' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const usuario = await Usuario.findByPk(decoded.id);
    if (!usuario || !usuario.activo) return res.status(401).json({ error: 'Usuario no encontrado' });
    const { accessToken, refreshToken } = generarTokens(usuario);
    setRefreshCookie(res, refreshToken);
    res.json({
      accessToken,
      usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol }
    });
  } catch {
    res.status(401).json({ error: 'Refresh token inválido o expirado' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('refresh_token', opcionesCookie());
  res.json({ mensaje: 'Sesión cerrada correctamente' });
});

module.exports = router;
