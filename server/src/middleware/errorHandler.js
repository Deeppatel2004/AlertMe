const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
};

const errorHandler = (err, req, res, next) => {
  console.error(err);

  // Mongoose validation error (for example, a field is too long)
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)[0].message;
    return res.status(400).json({ message });
  }

  // Duplicate value error (for example, email already used)
  if (err.code === 11000) {
    return res.status(400).json({ message: 'That value is already in use' });
  }

  // Invalid MongoDB id format
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id' });
  }

  const status = err.statusCode || 500;
  res.status(status).json({
    message: status === 500 ? 'Something went wrong on the server' : err.message,
  });
};

module.exports = { notFound, errorHandler };