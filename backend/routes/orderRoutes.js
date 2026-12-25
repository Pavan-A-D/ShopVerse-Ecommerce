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

// Customer routes
router.route("/").post(protect, createOrder).get(protect, getOrders);

// Admin routes (keep /all before /:id routes)
router.get("/all", protect, admin, getAllOrders);
router.put("/:id/status", protect, admin, updateOrderStatus);

router.route("/:id/cancel").put(protect, cancelOrder);

module.exports = router;
