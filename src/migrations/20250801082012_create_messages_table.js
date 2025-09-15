// src/migrations/20250801082012_create_messages_table.js

module.exports = async (db) => {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS messages (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      uuid CHAR(36) NOT NULL UNIQUE,

      -- Identificadores livres (sem FK) para manter o microserviço independente
      account_id VARCHAR(191) NOT NULL,          -- escola/conta da instituição
      sender_id VARCHAR(191) NOT NULL,
      receiver_id VARCHAR(191) NULL,

      -- Conteúdo
      subject VARCHAR(255) NULL,
      body MEDIUMTEXT NOT NULL,
      attachments JSON NULL,    -- lista de anexos (URLs/IDs externos)
      meta JSON NULL,           -- dados extras (ex: turma, série, tags)

      -- Threading (sem FK)
      reply_to_id CHAR(36) NULL,  -- uuid de outra mensagem para encadeamento

      -- Entrega/leitura/estado
      channel ENUM('app','email','sms','whatsapp') NOT NULL DEFAULT 'app',
      status  ENUM('draft','queued','sent','delivered','failed') NOT NULL DEFAULT 'sent',
      is_read TINYINT(1) NOT NULL DEFAULT 0,
      read_at DATETIME NULL,
      sent_at DATETIME NULL,       -- útil quando a entrega é assíncrona

      -- Auditoria
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      -- Índices p/ consultas comuns
      INDEX idx_uuid (uuid),
      INDEX idx_account (account_id),
      INDEX idx_sender (sender_id),
      INDEX idx_receiver (receiver_id),
      INDEX idx_status (status),
      INDEX idx_is_read (is_read),
      INDEX idx_channel (channel),
      INDEX idx_created_at (created_at),
      INDEX idx_reply_to_id (reply_to_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
};