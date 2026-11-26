const { pool } = require('../db');
const ErroApi = require('../utils/ErroApi');

const REGEX_TOKEN = /^[a-f0-9]{64}$/;

async function autenticar(req, res, next) {
    const cabecalho = req.headers.authorization || '';
    const [tipo, token] = cabecalho.split(' ');

    if (tipo !== 'Bearer' || !REGEX_TOKEN.test(token || '')) {
        throw new ErroApi(401, 'Você precisa estar logado para realizar esta operação.');
    }

    const resultado = await pool.query(
        `SELECT u.id, u.nome, u.email, u.perfil
           FROM sessoes s
           JOIN usuarios u ON u.id = s.usuario_id
          WHERE s.token = $1
            AND s.expira_em > NOW()`,
        [token]
    );

    if (resultado.rows.length === 0) {
        throw new ErroApi(401, 'Sua sessão expirou ou é inválida. Faça login novamente.');
    }

    req.usuario = resultado.rows[0];
    req.token = token;

    next();
}

function exigirAdmin(req, res, next) {

    if (!req.usuario || req.usuario.perfil !== 'ADMIN') {
        throw new ErroApi(403, 'Acesso negado. Esta área é exclusiva para administradores.');
    }

    next();
}

module.exports = { autenticar, exigirAdmin };
