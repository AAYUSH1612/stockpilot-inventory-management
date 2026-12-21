const { validationResult } = require('express-validator');

/**
 * Inspect express-validator results and return a consistent 400 response on errors.
 */
const handleValidation = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array({ onlyFirstError: true }).map((err) => ({
    field: err.path || err.param,
    message: err.msg,
  }));

  return res.status(400).json({
    success: false,
    message: errors[0]?.message || 'Validation failed.',
    errors,
  });
};

module.exports = { handleValidation };
