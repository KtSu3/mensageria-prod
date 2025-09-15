// src/controllers/MessageController.js
const Service = require('../services/MessageService');

module.exports = {
    async create(req, res) {
        try {
             const payload = { ...req.body };
            if (!payload.sender_id && req.user && req.user.id) payload.sender_id = req.user.id;
            const data = await Service.create(payload);
            res.status(201).json(data);
        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    },

    async findAll(req, res) {
        try {
            const { limit, ...filters } = req.query;
            // Only add user scoping when the client did not send explicit account_id/sender_id/receiver_id
            if (!filters.account_id && !filters.sender_id && !filters.receiver_id) {
                filters.user_id = req.user.id;
            }
            const data = await Service.findAll(filters, limit ? Number(limit) : undefined);
            res.set('Cache-Control', 'no-store');
            res.set('Pragma', 'no-cache');
            res.json(data);
        } catch (err) {
            res.status(500).json({ error: err.message });
        }
    },

    async findById(req, res) {
        try {
            const { id } = req.params;
            const userId = req.user && req.user.id;
            const data = await Service.findById(id, userId);
            res.json(data);
        } catch (err) {
            res.status(404).json({ error: err.message });
        }
    },

    async update(req, res) {
        try {
            const { id } = req.params;
            await Service.update(id, req.body);
            res.json({ message: 'Data updated successfully' });
        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    },

    async destroy(req, res) {
        try {
            const { id } = req.params;
            await Service.delete(id);
            res.json({ message: 'Data deleted successfully' });
        } catch (err) {
            res.status(404).json({ error: err.message });
        }
    }
};
