// Rejects request bodies where login/register fields are not plain text.
// This blocks NoSQL injection such as {"email": {"$ne": null}}.
const hasOperatorKeys = (value) => {
  if (value && typeof value === 'object') {
    return Object.keys(value).some((k) => k.startsWith('$') || k.includes('.') || hasOperatorKeys(value[k]));
  }
  return false;
};

const blockInjection = (req, res, next) => {
  if (hasOperatorKeys(req.body) || hasOperatorKeys(req.query)) {
    return res.status(400).json({ message: 'Invalid input' });
  }
  next();
};

module.exports = { blockInjection };