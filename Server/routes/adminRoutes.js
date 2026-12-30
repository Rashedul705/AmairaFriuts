const express = require('express');
const router = express.Router();
const Admin = require('../models/Admin');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { protectAdmin } = require('../middleware/auth');

// Simple in-memory login rate limiter (max 5 attempts per 15 mins per IP)
const loginAttempts = new Map();
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;

const loginRateLimiter = (req, res, next) => {
  const ip = req.ip || req.connection?.remoteAddress || 'unknown';
  const now = Date.now();
  const record = loginAttempts.get(ip);

  if (record && now - record.firstAttempt < RATE_LIMIT_WINDOW_MS) {
    if (record.count >= MAX_LOGIN_ATTEMPTS) {
      const retryAfterSec = Math.ceil((RATE_LIMIT_WINDOW_MS - (now - record.firstAttempt)) / 1000);
      return res.status(429).json({
        message: `Too many login attempts. Please try again in ${Math.ceil(retryAfterSec / 60)} minute(s).`
      });
    }
    record.count += 1;
  } else {
    loginAttempts.set(ip, { count: 1, firstAttempt: now });
  }
  next();
};

// Helper to generate token (24h expiry)
const generateToken = (id, username) => {
  if (!process.env.JWT_SECRET) {
    console.error('[AUTH ERROR] JWT_SECRET is not configured in Server/.env');
    return null;
  }
  return jwt.sign({ id, username }, process.env.JWT_SECRET, {
    expiresIn: '24h',
  });
};

// Helper to set HttpOnly auth cookie
const setAuthCookie = (res, token) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie('adminToken', token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    path: '/'
  });
};

// Helper to seed first admin if none exists
const ensureAdminExists = async () => {
  const adminCount = await Admin.countDocuments();
  if (adminCount === 0) {
    const defaultUser = process.env.ADMIN_USERNAME;
    const defaultPass = process.env.ADMIN_PASSWORD;
    if (!defaultUser || !defaultPass) {
      console.error('[AUTH ERROR] ADMIN_USERNAME and ADMIN_PASSWORD must be set in Server/.env to seed initial admin.');
      return false;
    }
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(defaultPass, salt);
    
    await Admin.create({
      username: defaultUser,
      password: hashedPassword
    });
    console.log(`Initial admin seeded successfully! Username: ${defaultUser}`);
  }
  return true;
};

// @desc    Admin login
// @route   POST /api/admin/login
// @access  Public
router.post('/login', loginRateLimiter, async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Please provide username and password' });
    }

    // Proactively seed admin if it's the first time
    await ensureAdminExists();

    const admin = await Admin.findOne({ username: username.trim() });
    if (!admin) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Reset rate limit on successful login
    const ip = req.ip || req.connection?.remoteAddress || 'unknown';
    loginAttempts.delete(ip);

    const token = generateToken(admin._id, admin.username);
    if (!token) {
      return res.status(500).json({ message: 'Server authentication is misconfigured (JWT_SECRET missing).' });
    }
    setAuthCookie(res, token);

    res.json({
      success: true,
      username: admin.username
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Admin logout (clears HttpOnly cookie)
// @route   POST /api/admin/logout
// @access  Public
router.post('/logout', (req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('adminToken', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/'
  });
  res.json({ success: true, message: 'Logged out successfully' });
});

// @desc    Change admin password
// @route   POST /api/admin/change-password
// @access  Private (Admin)
router.post('/change-password', protectAdmin, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters long' });
    }

    const admin = await Admin.findById(req.adminId);
    if (!admin) {
      return res.status(404).json({ message: 'Admin account not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, admin.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    const salt = await bcrypt.genSalt(12);
    admin.password = await bcrypt.hash(newPassword, salt);
    await admin.save();

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Verify active admin token
// @route   GET /api/admin/verify
// @access  Private (Admin)
router.get('/verify', protectAdmin, async (req, res) => {
  try {
    res.json({ valid: true, username: req.adminEmail });
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
});

// @desc    Get all customers details
// @route   GET /api/admin/customers
// @access  Private (Admin)
router.get('/customers', protectAdmin, async (req, res) => {
  try {
    const UserDetail = require('../models/UserDetail');
    const customers = await UserDetail.find({}).populate('wishlist', 'title basePrice images slug');
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update customer profile details (block/unblock, edit points, edit notes)
// @route   PATCH /api/admin/customers/:id
// @access  Private (Admin)
router.patch('/customers/:id', protectAdmin, async (req, res) => {
  try {
    const UserDetail = require('../models/UserDetail');
    const { isBlocked, loyaltyPoints, notes } = req.body;
    const customer = await UserDetail.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    if (isBlocked !== undefined) customer.isBlocked = isBlocked;
    if (loyaltyPoints !== undefined) customer.loyaltyPoints = loyaltyPoints;
    if (notes !== undefined) customer.notes = notes;

    await customer.save();
    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get all support tickets
// @route   GET /api/admin/tickets
// @access  Private (Admin)
router.get('/tickets', protectAdmin, async (req, res) => {
  try {
    const UserDetail = require('../models/UserDetail');
    const users = await UserDetail.find({}, 'customerUID phone tickets');
    let allTickets = [];
    users.forEach(user => {
      if (user.tickets && user.tickets.length > 0) {
        user.tickets.forEach(ticket => {
          allTickets.push({
            userMongoId: user._id,
            customerUID: user.customerUID,
            phone: user.phone,
            id: ticket.id,
            subject: ticket.subject,
            description: ticket.description,
            status: ticket.status,
            reply: ticket.reply || '',
            repliedAt: ticket.repliedAt,
            createdAt: ticket.createdAt
          });
        });
      }
    });
    // Sort tickets chronologically descending
    allTickets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(allTickets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update a support ticket status or add a reply
// @route   PATCH /api/admin/tickets/:userId/:ticketId
// @access  Private (Admin)
router.patch('/tickets/:userId/:ticketId', protectAdmin, async (req, res) => {
  try {
    const UserDetail = require('../models/UserDetail');
    const { status, reply } = req.body;
    const user = await UserDetail.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const ticket = user.tickets.find(t => t.id === req.params.ticketId);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (status) ticket.status = status;
    if (reply !== undefined) {
      ticket.reply = reply;
      ticket.repliedAt = new Date();
      
      // Also inject a notification into user's profile to let them know of the reply
      user.notifications.push({
        id: 'reply_' + Date.now(),
        title: 'Support Ticket Update',
        body: `Our support team has responded to your ticket "${ticket.subject}": "${reply}"`,
        read: false
      });
    }

    await user.save();
    res.json({ success: true, ticket });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
