const mongoose = require("mongoose");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

const ALLOWED_TRANSITIONS = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

const CANCELLABLE_STATUSES = ["Pending", "Confirmed"];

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

    // Validate, merge duplicate productIds, and sort deterministically to prevent mutual rollbacks
    const mergedMap = new Map();
    for (const item of items) {
      const quantity = Number(item?.quantity);
      const id = item?.productId?.toString();
      if (
        !id ||
        !mongoose.Types.ObjectId.isValid(id) ||
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        return res
          .status(400)
          .json({ message: "Each order item must have a valid product and quantity" });
      }
      mergedMap.set(id, (mergedMap.get(id) || 0) + quantity);
    }

    const normalizedItems = Array.from(mergedMap.entries())
      .sort(([idA], [idB]) => idA.localeCompare(idB))
      .map(([productId, quantity]) => ({ productId, quantity }));

    const orderItems = [];
    let computedTotal = 0;

    // Atomically validate and reserve stock for every item; price comes from DB
    for (const item of normalizedItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.productId, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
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

        return res.status(409).json({ message: msg });
      }

      decremented.push({ productId: updated._id, quantity: item.quantity });
      orderItems.push({
        productId: updated._id,
        name: updated.name,
        price: updated.price,
        quantity: item.quantity,
        image: updated.image,
      });
      computedTotal += updated.price * item.quantity;
    }

    const order = await Order.create({
      userId: req.user._id,
      items: orderItems,
      totalAmount: computedTotal,
      address,
      status: "Pending",
      statusHistory: [
        {
          status: "Pending",
          changedAt: new Date(),
          changedBy: req.user._id,
          note: "Order placed",
        },
      ],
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
      .populate("statusHistory.changedBy", "name role")
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all orders (admin)
// @route   GET /api/orders/all
// @access  Admin
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate("userId", "name email")
      .populate("items.productId", "name price image")
      .populate("statusHistory.changedBy", "name role")
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update order status (admin)
// @route   PUT /api/orders/:id/status
// @access  Admin
const updateOrderStatus = async (req, res) => {
  try {
    const { status, note } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    if (typeof status !== "string" || !(status in ALLOWED_TRANSITIONS)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    const allowedPrevious = Object.entries(ALLOWED_TRANSITIONS)
      .filter(([, nextStates]) => nextStates.includes(status))
      .map(([prev]) => prev);

    const historyEntry = {
      status,
      changedAt: new Date(),
      changedBy: req.user._id,
      note: typeof note === "string" ? note.trim() : "",
    };

    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        status: { $in: allowedPrevious },
      },
      {
        $set: { status },
        $push: { statusHistory: historyEntry },
      },
      { new: true }
    )
      .populate("userId", "name email")
      .populate("items.productId", "name price image")
      .populate("statusHistory.changedBy", "name role");

    if (!updatedOrder) {
      const existing = await Order.findById(req.params.id).select("status");
      if (!existing) {
        return res.status(404).json({ message: "Order not found" });
      }
      return res.status(409).json({
        message: `Cannot change order status from "${existing.status}" to "${status}"`,
      });
    }

    if (status === "Cancelled") {
      await restoreStock(updatedOrder.items);
    }

    res.json(updatedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel an order
// @route   PUT /api/orders/:id/cancel
// @access  Private
const cancelOrder = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const note =
      typeof req.body?.note === "string" && req.body.note.trim()
        ? req.body.note.trim()
        : "Cancelled by customer";

    // Atomically flip status so concurrent cancel requests cannot double-restore stock
    const cancelledOrder = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id,
        status: { $in: CANCELLABLE_STATUSES },
      },
      {
        $set: { status: "Cancelled" },
        $push: {
          statusHistory: {
            status: "Cancelled",
            changedAt: new Date(),
            changedBy: req.user._id,
            note,
          },
        },
      },
      { new: true }
    )
      .populate("items.productId", "name price image")
      .populate("statusHistory.changedBy", "name role");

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
        .status(409)
        .json({ message: `Cannot cancel order with status "${existing.status}"` });
    }

    await restoreStock(cancelledOrder.items);

    res.json(cancelledOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createOrder,
  getOrders,
  getAllOrders,
  updateOrderStatus,
  cancelOrder,
};
