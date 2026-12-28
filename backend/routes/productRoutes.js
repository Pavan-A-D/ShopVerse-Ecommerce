const express = require("express");
const router = express.Router();
const {
  getProducts,
  getLowStockProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");
const { protect } = require("../middleware/auth");
const { admin } = require("../middleware/admin");
const upload = require("../middleware/upload");
const {
  sanitizeInput,
  validateObjectId,
  validateProduct,
} = require("../middleware/validate");

// GET /api/products       — public
// POST /api/products      — admin (image upload; sanitize/validate after multer parses body)
router
  .route("/")
  .get(getProducts)
  .post(
    protect,
    admin,
    upload.single("image"),
    sanitizeInput,
    validateProduct(false),
    createProduct
  );

// GET /api/products/low-stock — admin (must be before /:id)
router.get("/low-stock", protect, admin, getLowStockProducts);

// GET /api/products/:id   — public
// PUT /api/products/:id   — admin
// DELETE /api/products/:id — admin
router
  .route("/:id")
  .get(validateObjectId("id"), getProductById)
  .put(
    protect,
    admin,
    validateObjectId("id"),
    upload.single("image"),
    sanitizeInput,
    validateProduct(true),
    updateProduct
  )
  .delete(protect, admin, validateObjectId("id"), deleteProduct);

module.exports = router;
