const User = require('../models/User');

async function updateMe(req, res, next) {
  try {
    const { fullName, age, gender } = req.body;
    const updates = {};

    if (fullName !== undefined) updates.fullName = String(fullName).trim();
    if (age !== undefined) updates.age = Number(age);
    if (gender !== undefined) updates.gender = String(gender).trim();

    const user = await User.findByIdAndUpdate(req.user.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const safeUser = user.toJSON();
    return res.json({
      ...safeUser,
      user: safeUser,
      data: safeUser,
    });
  } catch (err) {
    return next(err);
  }
}

async function uploadAvatar(req, res, next) {
  try {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const avatarUrl = `${baseUrl}/uploads/avatars/${req.file.filename}`;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { avatarUrl },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const safeUser = user.toJSON();
    return res.json({
      avatarUrl: safeUser.avatarUrl,
      user: safeUser,
      data: safeUser,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { updateMe, uploadAvatar };
