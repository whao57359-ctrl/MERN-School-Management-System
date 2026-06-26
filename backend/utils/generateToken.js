const jwt = require("jsonwebtoken");

const getId = (value) => {
  if (!value) return undefined;
  if (typeof value === "object" && value._id) return value._id.toString();
  return value.toString();
};

const generateToken = (user, role) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }
  return jwt.sign(
    {
      id: getId(user._id),
      role: role || user.role,
      school: getId(user.school),
    },
    process.env.JWT_SECRET,
    { expiresIn: "24h" }
  );
};

module.exports = generateToken;
