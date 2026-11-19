const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadDir = path.join(process.cwd(), 'uploads', 'avatars');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, uploadDir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.png';
    const userId = req.user?.id || 'user';
    cb(null, `avatar-${userId}-${Date.now()}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  if (file.mimetype && file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'));
  }
}

const avatarUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

function handleAvatarUpload(req, res, next) {
  const fieldHandler = avatarUpload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'file', maxCount: 1 },
  ]);

  fieldHandler(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || 'File upload failed' });
    }
    const uploadedFile = req.files?.avatar?.[0] || req.files?.file?.[0] || null;
    if (!uploadedFile) {
      return res.status(400).json({ message: 'No image file provided (use field "avatar" or "file")' });
    }
    req.file = uploadedFile;
    return next();
  });
}

module.exports = { handleAvatarUpload };
