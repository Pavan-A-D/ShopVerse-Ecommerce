const express = require("express");
const router = express.Router();
const { getCart, addToCart, removeFromCart } = require("../controllers/cartController");
const { protect } = require("../middleware/auth");
const { validateCartAdd, validateObjectId } = require("../middleware/validate");

// All cart routes are protected
router
  .route("/")
  .get(protect, getCart)
  .post(protect, validateCartAdd, addToCart);
router.route("/:id").delete(protect, validateObjectId("id"), removeFromCart);

module.exports = router;
