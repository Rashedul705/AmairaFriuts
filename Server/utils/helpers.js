const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const generateSlug = (value) => {
  return String(value || '')
    .toLowerCase()
    .replace(/[^\w\s\u0980-\u09FF-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

const normalizePhone = (phone) => String(phone || '').replace(/[\s-]/g, '');

const isValidBdPhone = (phone) => /^01[3-9]\d{8}$/.test(normalizePhone(phone));

const roundMoney = (value) => Math.round((Number(value) || 0) * 100) / 100;

module.exports = {
  escapeRegex,
  generateSlug,
  normalizePhone,
  isValidBdPhone,
  roundMoney
};
