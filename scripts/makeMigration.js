const fs = require('fs');
const path = require('path');

const name = process.argv[2];
if (!name) {
    console.error('❌ Você precisa passar um nome para a migration.');
    process.exit(1);
}

const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
const fileName = `${timestamp}_${name}.js`;
const filePath = path.join(__dirname, '..', 'src', 'migrations', fileName);

const content = `module.exports = async (db) => {
  // Escreva sua migration aqui
};
`;

fs.writeFileSync(filePath, content);
console.log(`✅ Migration criada: src/migrations/${fileName}`);
