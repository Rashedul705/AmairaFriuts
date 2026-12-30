const jwt = require('jsonwebtoken');
const axios = require('axios');

let googlePublicKeys = {};
let keysLastFetched = 0;

const getGooglePublicKeys = async () => {
  const now = Date.now();
  if (Object.keys(googlePublicKeys).length === 0 || now - keysLastFetched > 6 * 60 * 60 * 1000) {
    const res = await axios.get('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
    googlePublicKeys = res.data;
    keysLastFetched = now;
  }
  return googlePublicKeys;
};

const parseCookies = (cookieHeader) => {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach((part) => {
    const [key, ...rest] = part.trim().split('=');
    if (key) {
      cookies[key] = decodeURIComponent(rest.join('='));
    }
  });
  return cookies;
};

const readBearer = (req) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    return req.headers.authorization.split(' ')[1];
  }
  return null;
};

const verifyAdminToken = (token) => {
  if (!token || !process.env.JWT_SECRET) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return null;
  }
};

const verifyFirebaseToken = async (token) => {
  const decodedHeader = jwt.decode(token, { complete: true });
  if (!decodedHeader || !decodedHeader.header.kid) {
    return null;
  }

  const publicKeys = await getGooglePublicKeys();
  const publicKeyPem = publicKeys[decodedHeader.header.kid];
  if (!publicKeyPem) return null;

  const projectId = process.env.FIREBASE_PROJECT_ID || 'amaira-fruits';
  return jwt.verify(token, publicKeyPem, {
    algorithms: ['RS256'],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`
  });
};

const protectAdmin = async (req, res, next) => {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies.adminToken || readBearer(req);

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  const decodedAdmin = verifyAdminToken(token);
  if (!decodedAdmin) {
    return res.status(401).json({ message: 'Not authorized, admin token required' });
  }

  req.adminId = decodedAdmin.id;
  req.adminEmail = decodedAdmin.username || 'admin';
  return next();
};

const protectCustomer = async (req, res, next) => {
  const token = readBearer(req);
  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }

  try {
    const decodedToken = await verifyFirebaseToken(token);
    if (!decodedToken) {
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
    req.customerUID = decodedToken.uid;
    req.customerEmail = decodedToken.email || '';
    req.adminId = decodedToken.uid;
    return next();
  } catch (error) {
    console.error('Customer token validation failure:', error.message);
    return res.status(401).json({ message: 'Not authorized, token failed' });
  }
};

const optionalCustomer = async (req, res, next) => {
  const token = readBearer(req);
  if (!token) return next();
  try {
    const decodedToken = await verifyFirebaseToken(token);
    if (decodedToken) {
      req.customerUID = decodedToken.uid;
      req.customerEmail = decodedToken.email || '';
    }
  } catch (err) {
    // Ignore invalid optional tokens so guest checkout still works
  }
  return next();
};

// Backwards-compatible alias: admin routes previously imported { protect }
const protect = protectAdmin;

module.exports = { protect, protectAdmin, protectCustomer, optionalCustomer };
