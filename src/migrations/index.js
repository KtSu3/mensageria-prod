// src/migrations/index.js
const fs = require('fs');
const path = require('path');
const db = require('../config/database');

(async () => {
    // Força a recriação da tabela de migrations para garantir a estrutura correta.
    await db.execute('DROP TABLE IF EXISTS migrations;');

    // Cria tabela de controle de migrations se não existir
    await db.execute(`
    CREATE TABLE IF NOT EXISTS migrations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      run_on DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

    const [executadas] = await db.execute(`SELECT name FROM migrations`);
    const nomesExecutadas = executadas.map(row => row.name);

    const arquivos = fs.readdirSync(__dirname).filter(file =>
        file !== 'index.js' && file.endsWith('.js')
    );

    for (const arquivo of arquivos) {
        if (!nomesExecutadas.includes(arquivo)) {
            console.log(`Executando: ${arquivo}`);
            const migration = require(path.join(__dirname, arquivo));
            await migration(db);
            await db.execute(`INSERT INTO migrations (name) VALUES (?)`, [arquivo]);
            console.log(`✅ ${arquivo} aplicada`);
        }
    }

    process.exit();
})();
