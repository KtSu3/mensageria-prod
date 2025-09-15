// src/models/MessageModel.js
require('dotenv').config();
const db = require('../config/database');
const { randomUUID } = require('crypto');

class MessageModel {
    // Campos permitidos na tabela "messages"
    fillable = [
        'uuid',
        'account_id',
        'sender_id',
        'receiver_id',
        'subject',
        'body',
        'attachments',
        'meta',
        'reply_to_id',
        'channel',
        'status',
        'is_read',
        'read_at',
        'sent_at',
        'created_at',
        'updated_at'
    ];

    // --- Helpers ---
    filterFillable(data) {
        const filtered = {};
        for (const key of this.fillable) {
            if (Object.prototype.hasOwnProperty.call(data, key)) {
                filtered[key] = data[key];
            }
        }
        return filtered;
    }

    parseJsonSafe(value) {
        if (!value) return value;
        if (typeof value === 'object') return value;
        try {
            return JSON.parse(value);
        } catch {
            return value;
        }
    }

    hydrate(row) {
        if (!row) return row;

        const sender = row.sender_id ? {
            id: row.sender_id,
            name: row.sender_name || null
        } : null;

        const hydratedRow = {
            ...row,
            attachments: this.parseJsonSafe(row.attachments),
            meta: this.parseJsonSafe(row.meta),
            sender
        };

        delete hydratedRow.sender_name;

        return hydratedRow;
    }

    buildWhere(filters = {}) {
        const where = [];
        const params = [];

        if (filters.forceRoot !== false) {
            where.push('messages.reply_to_id IS NULL');
        }

        if (filters.account_id) {
            where.push('messages.account_id = ?');
            params.push(filters.account_id);
        }

        // If user_id is provided, filter messages for that user
        if (filters.user_id) {
            where.push('(messages.sender_id = ? OR messages.receiver_id = ? OR messages.receiver_id IS NULL)');
            params.push(filters.user_id, filters.user_id);
        } else {
            // Fallback to old behavior if user_id is not available
            if (filters.sender_id) {
                where.push('messages.sender_id = ?');
                params.push(filters.sender_id);
            }
            if (filters.receiver_id) {
                where.push('messages.receiver_id = ?');
                params.push(filters.receiver_id);
            }
        }

        if (filters.status) {
            where.push('messages.status = ?');
            params.push(filters.status);
        }
        if (typeof filters.is_read === 'number') {
            where.push('messages.is_read = ?');
            params.push(filters.is_read);
        }
        if (filters.channel) {
            where.push('messages.channel = ?');
            params.push(filters.channel);
        }
        if (filters.uuid) {
            where.push('messages.uuid = ?');
            params.push(filters.uuid);
        }
        if (filters.reply_to_id) {
            where.push('messages.reply_to_id = ?');
            params.push(filters.reply_to_id);
        }
        if (filters.from_date) {
            where.push('messages.created_at >= ?');
            params.push(filters.from_date);
        }
        if (filters.to_date) {
            where.push('messages.created_at <= ?');
            params.push(filters.to_date);
        }
        if (filters.search) {
            where.push('(messages.subject LIKE ? OR messages.body LIKE ?)');
            params.push(`%${filters.search}%`, `%${filters.search}%`);
        }

        const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
        return { whereSql, params };
    }

    // Retorna users qualificado se USERS_DB estiver definido
    getUsersTable() {
        const usersDb = process.env.USERS_DB;
        return usersDb ? `\`${usersDb}\`.users` : 'users';
    }

    // --- CRUD ---
    async create(data) {
        const filteredData = this.filterFillable(data);

        // Gera UUID se não vier
        filteredData.uuid = filteredData.uuid || randomUUID();

        // Normaliza JSONs se vierem como objeto
        if (filteredData.attachments && typeof filteredData.attachments === 'object') {
            filteredData.attachments = JSON.stringify(filteredData.attachments);
        }
        if (filteredData.meta && typeof filteredData.meta === 'object') {
            filteredData.meta = JSON.stringify(filteredData.meta);
        }

        filteredData.created_at = filteredData.created_at || new Date();
        filteredData.updated_at = filteredData.updated_at || new Date();

        const keys = Object.keys(filteredData);
        const values = Object.values(filteredData);
        const placeholders = keys.map(() => '?').join(', ');

        const sql = `INSERT INTO messages (${keys.join(', ')}) VALUES (${placeholders})`;
        const [result] = await db.execute(sql, values);

        // Retorna o registro criado (hidratado)
        return this.hydrate({ id: result.insertId, ...filteredData });
    }

    // IMPORTANTE: agora este método retorna APENAS AS RESPOSTAS da mensagem (tipo "ver thread")
    async findById(id) {
        const [roots] = await db.execute('SELECT * FROM messages WHERE id = ?', [id]);
        const root = roots[0];
        if (!root) return null;

        const rootUuid = root.uuid;
        const usersTable = this.getUsersTable();

        // Respostas que apontam para essa mensagem
        const [replies] = await db.execute(
            `SELECT
                messages.*,
                ${usersTable}.name as sender_name
            FROM messages
            LEFT JOIN ${usersTable} ON messages.sender_id = ${usersTable}.id
            WHERE messages.reply_to_id = ?
            ORDER BY messages.created_at ASC`,
            [rootUuid]
        );

        return replies.map((r) => {
            const hydrated = this.hydrate(r);
            delete hydrated.sender_id;
            return hydrated;
        });
    }

    // Listar mensagens raiz + respostas, com filtros opcionais aplicados às RAÍZES
    async findAll(filters = {}, limit) {
        // Monta o WHERE para raízes
        const { whereSql, params } = this.buildWhere(filters);

        const usersTable = this.getUsersTable();
        let sqlRoots = `
            SELECT
                messages.*,
                ${usersTable}.name as sender_name
            FROM messages
            LEFT JOIN ${usersTable} ON messages.sender_id = ${usersTable}.id
            ${whereSql}
            ORDER BY messages.created_at DESC
        `;
        const finalParams = [...params];

        if (limit) {
            sqlRoots += ' LIMIT ?';
            finalParams.push(limit);
        }

        const [roots] = await db.execute(sqlRoots, finalParams);
        if (!roots.length) return [];

        const rootsHydrated = roots.map((r) => this.hydrate(r));

        // Coleta UUIDs das raízes para buscar as respostas
        const uuids = rootsHydrated.map((r) => r.uuid);

        // Monta cláusula IN dinâmica
        const placeholders = uuids.map(() => '?').join(', ');
        const [children] = await db.execute(
            `SELECT
                messages.*,
                ${usersTable}.name as sender_name
            FROM messages
            LEFT JOIN ${usersTable} ON messages.sender_id = ${usersTable}.id
            WHERE messages.reply_to_id IN (${placeholders})
            ORDER BY messages.created_at ASC`,
            uuids
        );

        // Agrupa respostas por reply_to_id
        const repliesByParent = {};
        for (const child of children) {
            const key = child.reply_to_id;
            if (!repliesByParent[key]) repliesByParent[key] = [];
            repliesByParent[key].push(this.hydrate(child));
        }

        // Retorna threads: { root, replies: [...] }
        const threads = rootsHydrated.map((root) => {
            const finalRoot = { ...root };
            delete finalRoot.sender_id;

            const replies = (repliesByParent[root.uuid] || []).map(reply => {
                const finalReply = { ...reply };
                delete finalReply.sender_id;
                return finalReply;
            });

            return {
                root: finalRoot,
                replies: replies
            }
        });

        return threads;
    }

    async update(id, data) {
        const filteredData = this.filterFillable(data);

        if (filteredData.attachments && typeof filteredData.attachments === 'object') {
            filteredData.attachments = JSON.stringify(filteredData.attachments);
        }
        if (filteredData.meta && typeof filteredData.meta === 'object') {
            filteredData.meta = JSON.stringify(filteredData.meta);
        }

        filteredData.updated_at = new Date();

        const keys = Object.keys(filteredData);
        if (keys.length === 0) return;

        const values = Object.values(filteredData);
        const assignments = keys.map((key) => `${key} = ?`).join(', ');

        const sql = `UPDATE messages SET ${assignments} WHERE id = ?`;
        await db.execute(sql, [...values, id]);
    }

    async delete(id) {
        const sql = `DELETE FROM messages WHERE id = ?`;
        await db.execute(sql, [id]);
    }

    // (Opcional) útil para microserviços
    async findByUuid(uuid) {
        const usersTable = this.getUsersTable();
        const [rows] = await db.execute(
            `SELECT
                messages.*,
                ${usersTable}.name as sender_name
            FROM messages
            LEFT JOIN ${usersTable} ON messages.sender_id = ${usersTable}.id
            WHERE messages.uuid = ?`,
            [uuid]
        );
        const result = rows[0] ? this.hydrate(rows[0]) : null;
        if (!result) return null;

        const replies = await this.findById(result.id);

        const finalRoot = { ...result };
        delete finalRoot.sender_id;

        return {
            root: finalRoot,
            replies
        };
    }
}

module.exports = new MessageModel();