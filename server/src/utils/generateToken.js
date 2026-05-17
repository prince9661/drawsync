import jwt from 'jsonwebtoken'

/**
 * Generate a signed JWT for a user.
 * @param {object} payload - { _id, email }
 * @returns {string} signed JWT
 */
export const generateToken = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' })
