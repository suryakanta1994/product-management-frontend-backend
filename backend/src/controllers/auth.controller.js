const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { User } = require('../models');
const JWT_SECRET = process.env.JWTSECRET || 'secret';

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, uniqueId: user.uniqueId },
    JWT_SECRET,
    {
      expiresIn: process.env.JWTEXPIRESIN || '7d'
    }
  );
};

exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;
    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const user = await User.create({ email, password });
    const token = generateToken(user);

    res.status(201).json({ success: true, data: user, token });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    // Backwards-compatible: tests use validatePassword; model may provide checkPassword.
    const passwordOk = user?.validatePassword
      ? await user.validatePassword(password)
      : user?.checkPassword
        ? await user.checkPassword(password)
        : false;

    if (!user || !passwordOk) {

      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = generateToken(user);
    res.json({ success: true, data: user, token });
  } catch (error) {
    next(error);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    res.json({ success: true, data: req.user });
  } catch (error) {
    next(error);
  }
};
