const { Pool, types } = require('pg');

types.setTypeParser(1700, (valor) => parseFloat(valor));
types.setTypeParser(20, (valor) => parseInt(valor, 10));

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'reis_importados'
});

async function executarTransacao(operacao) {
    const cliente = await pool.connect();

    try {
        await cliente.query('BEGIN');
        const resultado = await operacao(cliente);
        await cliente.query('COMMIT');
        return resultado;
    } catch (erro) {
        await cliente.query('ROLLBACK').catch(() => {});
        throw erro;
    } finally {
        cliente.release();
    }
}

module.exports = { pool, executarTransacao };
