const express = require('express');
const { pool } = require('../db');
const { CONSULTA_PRODUTOS } = require('./produtos');
const { autenticar, exigirAdmin } = require('../middlewares/autenticacao');

const router = express.Router();

router.use(autenticar, exigirAdmin);

router.get('/indicadores', async (req, res) => {
    const resultado = await pool.query(
        `SELECT
            (SELECT COUNT(*) FROM produtos WHERE ativo) AS "produtosAtivos",
            (SELECT COUNT(*) FROM produtos WHERE NOT ativo) AS "produtosInativos",
            (SELECT COUNT(*) FROM produtos WHERE ativo AND estoque > 0 AND estoque <= estoque_minimo) AS "estoqueBaixo",
            (SELECT COUNT(*) FROM produtos WHERE ativo AND estoque = 0) AS "esgotados",
            (SELECT COUNT(*) FROM pedidos) AS "totalPedidos",
            (SELECT COALESCE(SUM(total), 0) FROM pedidos) AS "faturamento",
            (SELECT COUNT(*) FROM usuarios WHERE perfil = 'CLIENTE') AS "totalClientes"`
    );

    res.json(resultado.rows[0]);
});

router.get('/produtos', async (req, res) => {
    const resultado = await pool.query(`${CONSULTA_PRODUTOS} ORDER BY p.id`);

    res.json(resultado.rows);
});

module.exports = router;
