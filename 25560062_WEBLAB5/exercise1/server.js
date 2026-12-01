const express = require("express");
const cors = require("cors");
const app = express();
const PORT = 5001;

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json());

let products = [
  {
    id: 1,
    name: "Laptop Dell XPS 15",
    price: 35000000,
    category: "Electronics",
  },
  {
    id: 2,
    name: "Logitech MX Master 3S Mouse",
    price: 2400000,
    category: "Accessories",
  },
];

app.get("/health", (req, res) => {
  res
    .status(200)
    .json({ success: true, pid: process.pid, uptime: process.uptime() });
});



app.get("/api/v1/products", (req, res) => {
  const { category } = req.query;
  let resultData = products;

  if (category && category !== "All Categories") {
    resultData = products.filter(
      (p) => p.category.toLowerCase() === category.toLowerCase(),
    );
  }

  res.json({ success: true, count: resultData.length, data: resultData });
});

app.post("/api/v1/products", (req, res) => {
  const { name, price, category } = req.body || {};
  if (!name || price === undefined || price === "" || isNaN(Number(price))) {
    return res.status(400).json({
      success: false,
      message: "Product name and price are required!",
    });
  }

  const newProduct = {
    id: Date.now(),
    name,
    price: Number(price),
    category: category || "General",
  };

  products.push(newProduct);
  res.status(201).json({
    success: true,
    message: "Product added successfully",
    data: newProduct,
  });
});

app.put("/api/v1/products/:id", (req, res) => {
  const productId = Number(req.params.id);
  const { name, price, category } = req.body || {};

  if (!name || price === undefined || price === "" || isNaN(Number(price))) {
    return res.status(400).json({
      success: false,
      message: "Product name and price are required!",
    });
  }

  const product = products.find((p) => p.id === productId);

  if (!product) {
    return res
      .status(404)
      .json({ success: false, message: `Product ID ${productId} not found` });
  }

  product.name = name;
  product.price = Number(price);
  if (category) {
    product.category = category;
  }

  res.json({
    success: true,
    message: `Product ID ${productId} updated successfully`,
    data: product,
  });
});

app.delete("/api/v1/products/:id", (req, res) => {
  const productId = Number(req.params.id);
  const exists = products.some((p) => p.id === productId);
  if (!exists) {
    return res
      .status(404)
      .json({ success: false, message: `Product ID ${productId} not found` });
  }

  products = products.filter((p) => p.id !== productId);
  res.json({ success: true, message: `Deleted product ID ${productId}` });
});

app.get("/crash", (req, res) => {
  res.json({ message: `Worker ${process.pid} is crashing...` });
  setTimeout(() => {
    throw new Error("boom");
  }, 0);
})

app.listen(PORT, () => {
console.log(`Backend API running at: http://localhost:${PORT}`);
});