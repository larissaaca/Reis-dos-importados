const express = require('express');
const { pool } = require('../db');
const ErroApi = require('../utils/ErroApi');
const { textoLimpo } = require('../utils/validacoes');
const { autenticar, exigirAdmin } = require('../middlewares/autenticacao');

const router = express.Router();

router.get('/', async (req, res) => {
    const resultado = await pool.query('SELECT id, nome FROM categorias ORDER BY nome');

    res.json(resultado.rows);
});

router.post('/', autenticar, exigirAdmin, async (req, res) => {
    const nome = textoLimpo((req.body || {}).nome);

    if (nome.length < 2 || nome.length > 60) {
        throw new ErroApi(400, 'O nome da categoria deve ter entre 2 e 60 caracteres.');
    }

    const existente = await pool.query('SELECT id FROM categorias WHERE LOWER(nome) = LOWER($1)', [nome]);

    if (existente.rows.length > 0) {
        throw new ErroApi(409, 'Já existe uma categoria com este nome.');
    }

    const resultado = await pool.query(
        'INSERT INTO categorias (nome) VALUES ($1) RETURNING id, nome',
        [nome]
    );

    res.status(201).json({
        mensagem: 'Categoria cadastrada com sucesso.',
        categoria: resultado.rows[0]
    });
});

module.exports = router;
