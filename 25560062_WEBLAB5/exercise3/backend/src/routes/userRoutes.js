const express = require('express');
const { updateMe, uploadAvatar } = require('../controllers/userController');
const { requireAuth } = require('../middlewares/auth');
const { handleAvatarUpload } = require('../middlewares/upload');

const router = express.Router();

router.put('/me', requireAuth, updateMe);
router.post('/me/avatar', requireAuth, handleAvatarUpload, uploadAvatar);

module.exports = router;
