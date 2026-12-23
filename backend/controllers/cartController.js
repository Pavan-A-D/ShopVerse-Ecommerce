const Cart = require("../models/Cart");
const Product = require("../models/Product");

const PRODUCT_FIELDS = "name price image category stock lowStockThreshold";

// @desc    Get user's cart items
// @route   GET /api/cart
// @access  Private
const getCart = async (req, res) => {
  try {
    const cartItems = await Cart.find({ userId: req.user._id }).populate(
      "productId",
      PRODUCT_FIELDS
    );
    res.json(cartItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add item to cart (or update quantity if exists)
// @route   POST /api/cart
// @access  Private
const addToCart = async (req, res) => {
  try {
    const { productId, quantity } = req.body;

    if (!productId) {
      return res.status(400).json({ message: "Product ID is required" });
    }

    const product = await Product.findById(productId).select("name stock");
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.stock <= 0) {
      return res.status(400).json({ message: `${product.name} is out of stock` });
    }

    const existingItem = await Cart.findOne({
      userId: req.user._id,
      productId,
    });

    let targetQuantity;
    if (quantity !== undefined) {
      const parsed = Number(quantity);
      if (!Number.isInteger(parsed) || parsed < 1) {
        return res
          .status(400)
          .json({ message: "Quantity must be a positive whole number" });
      }
      targetQuantity = parsed;
    } else {
      targetQuantity = existingItem ? existingItem.quantity + 1 : 1;
    }

    if (targetQuantity > product.stock) {
      return res
        .status(400)
        .json({ message: `Only ${product.stock} left in stock for ${product.name}` });
    }

    if (existingItem) {
      existingItem.quantity = targetQuantity;
      await existingItem.save();
      const populated = await existingItem.populate("productId", PRODUCT_FIELDS);
      return res.json(populated);
    }

    const cartItem = await Cart.create({
      userId: req.user._id,
      productId,
      quantity: targetQuantity,
    });

    const populated = await cartItem.populate("productId", PRODUCT_FIELDS);
    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Remove item from cart
// @route   DELETE /api/cart/:id
// @access  Private
const removeFromCart = async (req, res) => {
  try {
    const cartItem = await Cart.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!cartItem) {
      return res.status(404).json({ message: "Cart item not found" });
    }

    await Cart.findByIdAndDelete(req.params.id);
    res.json({ message: "Item removed from cart" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getCart, addToCart, removeFromCart };
