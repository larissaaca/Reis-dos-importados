const express = require('express');
const { pool } = require('../db');
const ErroApi = require('../utils/ErroApi');
const { gerarHash, verificarSenha, gerarToken } = require('../utils/senha');
const { validarCadastroUsuario, textoLimpo } = require('../utils/validacoes');
const { autenticar } = require('../middlewares/autenticacao');

const router = express.Router();

const HORAS_SESSAO = Number(process.env.SESSAO_HORAS) || 8;

router.post('/cadastro', async (req, res) => {
    const { nome, email, senha } = validarCadastroUsuario(req.body || {});

    const existente = await pool.query('SELECT id FROM usuarios WHERE email = $1', [email]);

    if (existente.rows.length > 0) {
        throw new ErroApi(409, 'Este e-mail já está cadastrado. Faça login ou use outro e-mail.');
    }

    const senhaHash = await gerarHash(senha);

    const resultado = await pool.query(
        `INSERT INTO usuarios (nome, email, senha_hash, perfil)
         VALUES ($1, $2, $3, 'CLIENTE')
         RETURNING id, nome, email, perfil`,
        [nome, email, senhaHash]
    );

    res.status(201).json({
        mensagem: 'Cadastro realizado com sucesso!',
        usuario: resultado.rows[0]
    });
});

router.post('/login', async (req, res) => {
    const corpo = req.body || {};
    const email = textoLimpo(corpo.email).toLowerCase();
    const senha = typeof corpo.senha === 'string' ? corpo.senha : '';

    if (!email || !senha) {
        throw new ErroApi(400, 'Informe o e-mail e a senha.');
    }

    const resultado = await pool.query(
        'SELECT id, nome, email, perfil, senha_hash FROM usuarios WHERE email = $1',
        [email]
    );

    const usuario = resultado.rows[0];
    const senhaCorreta = usuario ? await verificarSenha(senha, usuario.senha_hash) : false;

    if (!senhaCorreta) {
        throw new ErroApi(401, 'E-mail ou senha inválidos.');
    }

    const token = gerarToken();

    await pool.query('DELETE FROM sessoes WHERE expira_em <= NOW()');

    await pool.query(
        `INSERT INTO sessoes (token, usuario_id, expira_em)
         VALUES ($1, $2, NOW() + make_interval(hours => $3))`,
        [token, usuario.id, HORAS_SESSAO]
    );

    res.json({
        mensagem: `Bem-vindo(a), ${usuario.nome}!`,
        token: token,
        usuario: {
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            perfil: usuario.perfil
        }
    });
});

router.post('/logout', autenticar, async (req, res) => {
    await pool.query('DELETE FROM sessoes WHERE token = $1', [req.token]);

    res.json({ mensagem: 'Sessão encerrada com sucesso.' });
});

router.get('/me', autenticar, (req, res) => {
    res.json({ usuario: req.usuario });
});

module.exports = router;
