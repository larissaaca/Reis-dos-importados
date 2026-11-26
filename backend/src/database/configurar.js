require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { pool } = require('../db');

const PASTA_SQL = path.join(__dirname, '..', '..', '..', 'database');

async function configurarBanco() {
    const schema = fs.readFileSync(path.join(PASTA_SQL, 'schema.sql'), 'utf8');
    const seed = fs.readFileSync(path.join(PASTA_SQL, 'seed.sql'), 'utf8');

    try {
        await pool.query(schema);
        await pool.query(seed);
        console.log('Banco de dados criado e populado com sucesso.');
    } catch (erro) {
        console.error('Erro ao configurar o banco de dados:', erro.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

configurarBanco();
