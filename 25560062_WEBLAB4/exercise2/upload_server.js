const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const fsSync = require('fs');
const cors = require('cors');

const app = express();
const PORT = 5001;

app.use(cors());
app.use(express.json());

// Đảm bảo thư mục uploads tồn tại
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fsSync.existsSync(UPLOADS_DIR)) {
  fsSync.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Cho phép truy cập file tĩnh để view trực tiếp
app.use('/uploads', express.static(UPLOADS_DIR));

// Cấu hình Multer lưu trữ file
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 } // Giới hạn 5MB
});

// --- CÁC API CƠ BẢN VÀ MỞ RỘNG ---

// 1. API Upload file (Single)
app.post('/api/v1/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded!' });
  }
  res.json({ success: true, message: 'Uploaded successfully', filename: req.file.filename });
});

// 2. API GET /api/v1/files: Liệt kê tất cả file trong uploads/ kèm size, viewUrl, downloadUrl
app.get('/api/v1/files', async (req, res) => {
  try {
    const files = await fs.readdir(UPLOADS_DIR);
    const fileList = [];

    for (const file of files) {
      const filePath = path.join(UPLOADS_DIR, file);
      const stats = await fs.stat(filePath);

      if (stats.isFile()) {
        fileList.push({
          name: file,
          size: stats.size,
          viewUrl: `http://localhost:${PORT}/uploads/${file}`,
          downloadUrl: `http://localhost:${PORT}/api/v1/download/${file}`
        });
      }
    }

    res.json({ success: true, count: fileList.length, data: fileList });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 3. API GET /api/v1/download/:filename: Sử dụng res.download() để bật hộp thoại "Save As"
app.get('/api/v1/download/:filename', (req, res) => {
  // Bảo mật chống Path Traversal (chỉ lấy tên file, loại bỏ ../)
  const filename = path.basename(req.params.filename);
  const filePath = path.join(UPLOADS_DIR, filename);

  res.download(filePath, filename, (err) => {
    if (err) {
      res.status(404).json({ success: false, message: 'File not found or cannot be downloaded' });
    }
  });
});

// 4. API DELETE /api/v1/files/:filename: Xóa file bằng fs.unlink, trả về 404 nếu không tồn tại
app.delete('/api/v1/files/:filename', async (req, res) => {
  // Bảo mật chống Path Traversal
  const filename = path.basename(req.params.filename);
  const filePath = path.join(UPLOADS_DIR, filename);

  try {
    await fs.access(filePath); // Kiểm tra file có tồn tại không
    await fs.unlink(filePath);  // Xóa file
    res.json({ success: true, message: `File ${filename} deleted successfully` });
  } catch (error) {
    res.status(404).json({ success: false, message: `File ${filename} not found` });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});