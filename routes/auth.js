require('dotenv').config();
const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/user');
const jwt = require('jsonwebtoken');
const SECRET_KEY = process.env.JWT_SECRET || 'your_secret_key';
const router = express.Router();

// 🛠 User Signup Route
router.post("/signup", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    console.log("Signup body:", req.body);

    if (!username || !email || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ error: "Username already taken" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({ username, email, password: hashedPassword });
    await newUser.save();

    return res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    console.error("Signup error:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
});
// **Login Route**
// router.post('/login', async (req, res) => {
//     const { username, password } = req.body;
  
//     try {
//       const user = await User.findOne({ username });
//       if (!user) {
//         return res.status(401).json({ error: 'Invalid username' });
//       }
  
//       const isMatch = await bcrypt.compare(password, user.password);
//       if (!isMatch) {
//         return res.status(401).json({ error: 'Invalid password' });
//       }
  
//       const token = jwt.sign({ userId: user._id, username: user.username }, SECRET_KEY, { expiresIn: '1h' });
      

//         res.json({ 
//             message: 'Login successful', 
//             token, 
       
//         });
//     } catch (error) {
//       console.error(error);
//       res.status(500).json({ error: 'Server error' });
//     }
//   });
// LOGIN (username OR email allowed)
router.post("/login", async (req, res) => {
  try {
    const { identifier, password } = req.body; // 👈 frontend se 'identifier' aayega
    console.log("Login body:", req.body);

    if (!identifier || !password) {
      return res.status(400).json({ error: "All fields are required" });
    }

    // username ya email dono me se jo match ho
    const user = await User.findOne({
      $or: [{ username: identifier }, { email: identifier }],
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid username/email" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid password" });
    }

    const token = jwt.sign(
      { userId: user._id, username: user.username },
      SECRET_KEY,
      { expiresIn: "1h" }
    );

    return res.json({
      message: "Login successful",
      token,
      username: user.username,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
