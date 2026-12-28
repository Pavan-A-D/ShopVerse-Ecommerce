const mongoose = require("mongoose");

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

// Recursively detect MongoDB operator keys ($...) or dotted keys
const hasUnsafeKey = (value) => {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some(hasUnsafeKey);
  for (const key of Object.keys(value)) {
    if (key.startsWith("$") || key.includes(".")) return true;
    if (hasUnsafeKey(value[key])) return true;
  }
  return false;
};

// Reject NoSQL operator keys in req.body / req.query / req.params
const sanitizeInput = (req, res, next) => {
  if (
    hasUnsafeKey(req.body) ||
    hasUnsafeKey(req.query) ||
    hasUnsafeKey(req.params)
  ) {
    return res.status(400).json({ message: "Invalid characters in request" });
  }
  next();
};

// Validate a route parameter is a valid MongoDB ObjectId
const validateObjectId = (paramName = "id") => (req, res, next) => {
  const id = req.params[paramName];
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: `Invalid ${paramName}` });
  }
  next();
};

const validateRegister = (req, res, next) => {
  const { name, email, password } = req.body || {};

  if (typeof name !== "string" || name.trim().length < 2) {
    return res
      .status(400)
      .json({ message: "Name must be at least 2 characters" });
  }
  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    return res.status(400).json({ message: "Please enter a valid email" });
  }
  if (typeof password !== "string" || password.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters" });
  }
  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body || {};

  if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    return res.status(400).json({ message: "Please enter a valid email" });
  }
  if (typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Password is required" });
  }
  next();
};

const validateProduct = (isUpdate = false) => (req, res, next) => {
  const body = req.body || {};

  if (!isUpdate || body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim()) {
      return res.status(400).json({ message: "Product name is required" });
    }
  }

  if (!isUpdate || body.category !== undefined) {
    if (typeof body.category !== "string" || !body.category.trim()) {
      return res.status(400).json({ message: "Product category is required" });
    }
  }

  if (!isUpdate || body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) {
      return res
        .status(400)
        .json({ message: "Price must be a non-negative number" });
    }
  }

  if (body.rating !== undefined && body.rating !== "") {
    const rating = Number(body.rating);
    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      return res
        .status(400)
        .json({ message: "Rating must be a number between 0 and 5" });
    }
  }

  if (body.stock !== undefined && body.stock !== "") {
    const stock = Number(body.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      return res
        .status(400)
        .json({ message: "Stock must be a non-negative whole number" });
    }
  }

  if (body.lowStockThreshold !== undefined && body.lowStockThreshold !== "") {
    const threshold = Number(body.lowStockThreshold);
    if (!Number.isInteger(threshold) || threshold < 0) {
      return res.status(400).json({
        message: "Low stock threshold must be a non-negative whole number",
      });
    }
  }

  next();
};

const validateOrder = (req, res, next) => {
  const { items, address } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "No order items provided" });
  }

  for (const item of items) {
    const qty = Number(item?.quantity);
    if (
      !item?.productId ||
      !mongoose.Types.ObjectId.isValid(item.productId) ||
      !Number.isInteger(qty) ||
      qty < 1
    ) {
      return res.status(400).json({
        message: "Each order item must have a valid product and quantity",
      });
    }
  }

  const requiredAddress = ["fullName", "phone", "street", "city", "state", "pincode"];
  if (!address || typeof address !== "object") {
    return res.status(400).json({ message: "Shipping address is required" });
  }
  for (const field of requiredAddress) {
    if (typeof address[field] !== "string" || !address[field].trim()) {
      return res.status(400).json({ message: `Address ${field} is required` });
    }
  }

  next();
};

const validateCartAdd = (req, res, next) => {
  const { productId, quantity } = req.body || {};

  if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
    return res.status(400).json({ message: "Valid productId is required" });
  }

  if (quantity !== undefined) {
    const parsed = Number(quantity);
    if (!Number.isInteger(parsed) || parsed < 1) {
      return res
        .status(400)
        .json({ message: "Quantity must be a positive whole number" });
    }
  }

  next();
};

module.exports = {
  sanitizeInput,
  validateObjectId,
  validateRegister,
  validateLogin,
  validateProduct,
  validateOrder,
  validateCartAdd,
};
