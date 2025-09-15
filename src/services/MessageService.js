const Model = require('../models/MessageModel');

const ENUMS = {
    sender_type: ['institution', 'responsible'],
    channel: ['app', 'email', 'sms', 'whatsapp'],
    status: ['draft', 'queued', 'sent', 'delivered', 'failed'],
};

function validateEnums(data = {}) {
    const { sender_type, channel, status } = data;

    if (sender_type && !ENUMS.sender_type.includes(sender_type)) {
        throw new Error(`Invalid sender_type. Allowed: ${ENUMS.sender_type.join(', ')}`);
    }
    if (channel && !ENUMS.channel.includes(channel)) {
        throw new Error(`Invalid channel. Allowed: ${ENUMS.channel.join(', ')}`);
    }
    if (status && !ENUMS.status.includes(status)) {
        throw new Error(`Invalid status. Allowed: ${ENUMS.status.join(', ')}`);
    }
}

class MessageService {
    async create(data) {
        validateEnums(data);
        const created = await Model.create(data);
        return { message: 'Data created successfully', data: created };
    }

    async findAll(filters = {}, limit) {
        return await Model.findAll(filters, limit);
    }

    async findById(id, userId) {
        // Collect threads where the provided id matches account_id OR receiver_id OR sender_id
        const byMessageReplies = await Model.findById(id);

        const byAccount = await Model.findAll({ account_id: id });
        const byReceiver = await Model.findAll({ receiver_id: id });
        const bySender = await Model.findAll({ sender_id: id });

        // Merge all results into a map keyed by root.id (or root.uuid) to avoid duplicates
        const map = new Map();

        const pushThread = (thread) => {
            if (!thread) return;
            // If item already is a thread ({ root, replies }) use its root
            const root = thread.root || thread;
            const key = root.id || root.uuid || thread.id;
            if (!key) return;
            // Normalize to thread shape when necessary
            if (thread.root && thread.replies) {
                map.set(String(key), thread);
            } else {
                // thread here may be a root-like object; convert to { root, replies: [] }
                const normalized = {
                    root: (() => {
                        const r = { ...root };
                        if (r.sender_id) delete r.sender_id;
                        return r;
                    })(),
                    replies: Array.isArray(thread.replies) ? thread.replies : []
                };
                map.set(String(key), normalized);
            }
        };

        if (Array.isArray(byAccount)) byAccount.forEach(pushThread);
        if (Array.isArray(byReceiver)) byReceiver.forEach(pushThread);
        if (Array.isArray(bySender)) bySender.forEach(pushThread);

        // byMessageReplies contains replies only; for each reply resolve its parent thread via findByUuid
        if (Array.isArray(byMessageReplies)) {
            for (const reply of byMessageReplies) {
                if (!reply) continue;
                // reply.reply_to_id is UUID of parent root; try to find parent thread
                const parentThread = await Model.findByUuid(reply.reply_to_id || reply.reply_to_id);
                if (parentThread) {
                    pushThread(parentThread);
                } else {
                    // fallback: push reply as a standalone thread with its root equal to reply
                    pushThread(reply);
                }
            }
        }

        let results = Array.from(map.values());

        // Apply user scope when provided: keep threads where root.account_id == userId OR root.receiver_id == userId OR root.sender.id == userId
        if (userId) {
            results = results.filter(item => {
                const root = item.root || item;
                const senderId = item.root && item.root.sender ? item.root.sender.id : (item.sender ? item.sender.id : null);
                return String(root.account_id) === String(userId) || String(root.receiver_id) === String(userId) || String(senderId) === String(userId);
            });
        }

        if (!results || results.length === 0) throw new Error('Data not found');
        return results;
    }

    async update(id, data) {
        validateEnums(data);

        const exists = await Model.findById(id);
        if (exists === null) throw new Error('Data not found');

        await Model.update(id, data);
        return { message: 'Data updated successfully' };
    }

    async delete(id) {
        const exists = await Model.findById(id);
        if (exists === null) throw new Error('Data not found');

        await Model.delete(id);
        return { message: 'Data deleted successfully' };
    }
}

module.exports = new MessageService();
