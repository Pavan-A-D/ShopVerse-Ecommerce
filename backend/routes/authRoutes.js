const express = require("express");
const router = express.Router();
const { register, login } = require("../controllers/authController");
const { authLimiter } = require("../middleware/rateLimit");
const { validateRegister, validateLogin } = require("../middleware/validate");

// POST /api/auth/register — rate-limited & validated
router.post("/register", authLimiter, validateRegister, register);

// POST /api/auth/login — rate-limited & validated
router.post("/login", authLimiter, validateLogin, login);

module.exports = router;
