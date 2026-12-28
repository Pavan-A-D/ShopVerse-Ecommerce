const express = require("express");
const router = express.Router();
const {
  createOrder,
  getOrders,
  getAllOrders,
  updateOrderStatus,
  cancelOrder,
} = require("../controllers/orderController");
const { protect } = require("../middleware/auth");
const { admin } = require("../middleware/admin");
const { orderLimiter } = require("../middleware/rateLimit");
const { validateOrder, validateObjectId } = require("../middleware/validate");

// Customer routes
router
  .route("/")
  .post(protect, orderLimiter, validateOrder, createOrder)
  .get(protect, getOrders);

// Admin routes (keep /all before /:id routes)
router.get("/all", protect, admin, getAllOrders);
router.put("/:id/status", protect, admin, validateObjectId("id"), updateOrderStatus);

router.route("/:id/cancel").put(protect, validateObjectId("id"), cancelOrder);

module.exports = router;
