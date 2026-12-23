const Product = require("../models/Product");

const ALLOWED_UPDATE_FIELDS = [
  "name",
  "price",
  "category",
  "rating",
  "description",
  "image",
  "stock",
  "lowStockThreshold",
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseNonNegativeInt = (value, label) => {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new Error(`${label} must be a valid number`);
  }
  return num;
};

// @desc    Get all products
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res) => {
  try {
    const { category, search, sort } = req.query;
    let query = {};

    // Filter by category (escaped string match)
    if (typeof category === "string" && category.trim()) {
      query.category = { $regex: escapeRegex(category.trim()), $options: "i" };
    }

    // Search by name (escaped string match)
    if (typeof search === "string" && search.trim()) {
      query.name = { $regex: escapeRegex(search.trim()), $options: "i" };
    }

    // Sort options
    let sortOption = {};
    if (sort === "price_asc") sortOption.price = 1;
    else if (sort === "price_desc") sortOption.price = -1;
    else if (sort === "rating") sortOption.rating = -1;
    else sortOption.createdAt = -1;

    const products = await Product.find(query).sort(sortOption);
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get low-stock products (stock <= lowStockThreshold)
// @route   GET /api/products/low-stock
// @access  Admin
const getLowStockProducts = async (req, res) => {
  try {
    const products = await Product.find({
      $expr: { $lte: ["$stock", "$lowStockThreshold"] },
    }).sort({ stock: 1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create a new product
// @route   POST /api/products
// @access  Admin
const createProduct = async (req, res) => {
  try {

    let parsedStock = 0;
    let parsedThreshold = 5;
    try {
      if (stock !== undefined && stock !== "") {
        parsedStock = parseNonNegativeInt(stock, "Stock");
      }
      if (lowStockThreshold !== undefined && lowStockThreshold !== "") {
        parsedThreshold = parseNonNegativeInt(
          lowStockThreshold,
          "Low stock threshold"
        );
      }
    } catch (validationError) {
      return res.status(400).json({ message: validationError.message });
    }

    // If image was uploaded via multer, use the file path
    let image = req.body.image || "";
    if (req.file) {
      image = `/uploads/${req.file.filename}`;
    }

    const product = await Product.create({
      name,
      price,
      image,
      category,
      rating: rating || 0,
      description,
      stock: parsedStock,
      lowStockThreshold: parsedThreshold,
    });

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Admin
const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Whitelist allowed fields to prevent mass assignment
    const updates = {};
    for (const field of ALLOWED_UPDATE_FIELDS) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    try {
      if (updates.stock !== undefined && updates.stock !== "") {
        updates.stock = parseNonNegativeInt(updates.stock, "Stock");
      } else {
        delete updates.stock;
      }

      if (
        updates.lowStockThreshold !== undefined &&
        updates.lowStockThreshold !== ""
      ) {
        updates.lowStockThreshold = parseNonNegativeInt(
          updates.lowStockThreshold,
          "Low stock threshold"
        );
      } else {
        delete updates.lowStockThreshold;
      }
    } catch (validationError) {
      return res.status(400).json({ message: validationError.message });
    }

    // If a new image was uploaded
    if (req.file) {
      updates.image = `/uploads/${req.file.filename}`;
    }

    const updatedProduct = await Product.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    res.json(updatedProduct);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Admin
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getProducts,
  getLowStockProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
