const mongoose = require("mongoose");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

const restoreStock = async (items) => {
  await Promise.all(
    items.map(({ productId, quantity }) =>
      Product.findByIdAndUpdate(productId, { $inc: { stock: quantity } })
    )
  );
};

// @desc    Create a new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
  const decremented = [];

  try {
    const { items, address } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "No order items provided" });
    }

    const orderItems = [];
    let computedTotal = 0;

    // Atomically validate and reserve stock for every item; price comes from DB
    for (const item of items) {
      const quantity = Number(item?.quantity);
      if (
        !item?.productId ||
        !mongoose.Types.ObjectId.isValid(item.productId) ||
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        await restoreStock(decremented);
        return res
          .status(400)
          .json({ message: "Each order item must have a valid product and quantity" });
      }

      const updated = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );

      if (!updated) {
        await restoreStock(decremented);
        const existing = await Product.findById(item.productId).select("name stock");

        if (!existing) {
          return res.status(404).json({ message: "Product not found" });
        }

        const msg =
          existing.stock <= 0
            ? `${existing.name} is out of stock`
            : `Only ${existing.stock} left in stock for ${existing.name}`;

        return res.status(400).json({ message: msg });
      }

      decremented.push({ productId: updated._id, quantity });
      orderItems.push({
        productId: updated._id,
        name: updated.name,
        price: updated.price,
        quantity,
        image: updated.image,
      });
      computedTotal += updated.price * quantity;
    }

    const order = await Order.create({
      userId: req.user._id,
      items: orderItems,
      totalAmount: computedTotal,
      address,
      status: "Pending",
    });

    // Clear the user's cart after placing the order
    await Cart.deleteMany({ userId: req.user._id });

    res.status(201).json(order);
  } catch (error) {
    // Roll back reserved stock if order creation fails
    if (decremented.length > 0) {
      await restoreStock(decremented).catch(() => {});
    }
    const status = error.name === "ValidationError" ? 400 : 500;
    res.status(status).json({ message: error.message });
  }
};

// @desc    Get user's orders
// @route   GET /api/orders
// @access  Private
const getOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .populate("items.productId", "name price image")
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel an order
// @route   PUT /api/orders/:id/cancel
// @access  Private
const cancelOrder = async (req, res) => {
  try {
    // Atomically flip status so concurrent cancel requests cannot double-restore stock
    const cancelledOrder = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id,
        status: { $in: ["Pending", "Processing"] },
      },
      { $set: { status: "Cancelled" } },
      { new: true }
    );

    if (!cancelledOrder) {
      const existing = await Order.findById(req.params.id);

      if (!existing) {
        return res.status(404).json({ message: "Order not found" });
      }

      if (existing.userId.toString() !== req.user._id.toString()) {
        return res
          .status(403)
          .json({ message: "Not authorized to cancel this order" });
      }

      return res
        .status(400)
        .json({ message: `Cannot cancel order with status "${existing.status}"` });
    }

    await restoreStock(cancelledOrder.items);

    res.json(cancelledOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createOrder, getOrders, cancelOrder };
