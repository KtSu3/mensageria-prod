// src/models/UserModel.js
const db = require('../config/database');

class UserModel {
    async findById(id) {
        const [rows] = await db.execute('SELECT * FROM users WHERE id = ?', [id]);
        return rows[0];
    }

    async findByName(name) {
        const [rows] = await db.execute('SELECT * FROM users WHERE name LIKE ?', [`%${name}%`]);
        return rows;
    }
}

module.exports = new UserModel();
