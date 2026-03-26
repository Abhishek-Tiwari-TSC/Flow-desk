const express = require('express');
const router = express.Router();

const USER = {
  email: 'abhishek.tiwari@thesleepcompany.in' || "Abhishek.Tiwari@thesleepcompany.in",
  password: 'Abhishek@123',
  name: 'Abhishek Tiwari',
  role: 'SDE-I @ The Sleep Company'
};

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (email === USER.email && password === USER.password) {
    req.session.user = { email: USER.email, name: USER.name, role: USER.role };
    return res.json({ success: true, user: req.session.user });
  }
  return res.status(401).json({ error: 'Invalid credentials' });
});

router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

router.get('/me', (req, res) => {
  if (req.session && req.session.user) {
    return res.json({ user: req.session.user });
  }
  return res.status(401).json({ error: 'Not logged in' });
});

module.exports = router;
