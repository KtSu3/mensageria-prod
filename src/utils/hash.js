// src/utils/hash.js
const bcrypt = require('bcrypt');

module.exports = {
    hash: async (password) => await bcrypt.hash(password, 10),
    compare: async (password, hashed) => await bcrypt.compare(password, hashed)
};
