const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 5001;

// CORS configuration
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Dữ liệu mẫu (In-memory database)
let products = [
  { id: 1, name: 'Laptop Dell XPS 15', price: 35000000, category: 'Electronics' },
  { id: 2, name: 'Logitech MX Master 3S Mouse', price: 2400000, category: 'Accessories' }
];

// GET: Lấy danh sách sản phẩm (Hỗ trợ lọc theo category qua Query Param)[cite: 12]
app.get('/api/v1/products', (req, res) => {
  const { category } = req.query;
  let filteredProducts = products;

  if (category && category !== 'All Categories') {
    filteredProducts = products.filter(
      p => p.category.toLowerCase() === category.toLowerCase()
    );
  }

  res.json({ success: true, count: filteredProducts.length, data: filteredProducts });
});

// POST: Tạo sản phẩm mới[cite: 10, 11]
app.post('/api/v1/products', (req, res) => {
  const { name, price, category } = req.body;
  if (!name || !price) {
    return res.status(400).json({ success: false, message: 'Product name and price are required!' });
  }
  const newProduct = {
    id: Date.now(),
    name,
    price: Number(price),
    category: category || 'General'
  };
  products.push(newProduct);
  res.status(201).json({ success: true, message: 'Product added successfully', data: newProduct });
});

// PUT: Cập nhật sản phẩm theo ID
app.put('/api/v1/products/:id', (req, res) => {
  const productId = Number(req.params.id);
  const { name, price, category } = req.body;

  const product = products.find(p => p.id === productId);
  if (!product) {
    return res.status(404).json({ success: false, message: `Product ID ${productId} not found` });
  }

  if (!name || !price) {
    return res.status(400).json({ success: false, message: 'Name and price are required for update!' });
  }

  product.name = name;
  product.price = Number(price);
  if (category) product.category = category;

  res.json({ success: true, message: `Updated product ID ${productId}`, data: product });
});

// DELETE: Xóa sản phẩm theo ID[cite: 11]
app.delete('/api/v1/products/:id', (req, res) => {
  const productId = Number(req.params.id);
  const exists = products.some(p => p.id === productId);
  if (!exists) {
    return res.status(404).json({ success: false, message: `Product ID ${productId} not found` });
  }
  products = products.filter(p => p.id !== productId);
  res.json({ success: true, message: `Deleted product ID ${productId}` });
});

app.listen(PORT, () => {
  console.log(`Backend API running at: http://localhost:${PORT}`);
});