const ErroApi = require('../utils/ErroApi');

const ERROS_CONEXAO = ['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', '28P01', '3D000', '57P01'];

function tratarErros(erro, req, res, next) {

    if (res.headersSent) {
        return next(erro);
    }

    if (erro instanceof ErroApi) {
        return res.status(erro.status).json(erro.paraJson());
    }

    if (erro.type === 'entity.parse.failed') {
        return res.status(400).json({ erro: 'O corpo da requisição não é um JSON válido.' });
    }

    if (erro.code === '23505') {
        return res.status(409).json({ erro: 'Já existe um registro com estes dados.' });
    }

    if (erro.code === '23503') {
        return res.status(400).json({ erro: 'O registro relacionado informado não existe.' });
    }

    if (erro.code === '23514' || erro.code === '22003' || erro.code === '22P02') {
        return res.status(400).json({ erro: 'Os dados informados violam as regras do sistema.' });
    }

    console.error(erro);

    if (ERROS_CONEXAO.includes(erro.code)) {
        return res.status(503).json({ erro: 'O banco de dados está indisponível no momento. Tente novamente mais tarde.' });
    }

    return res.status(500).json({ erro: 'Erro interno no servidor. A operação não foi concluída.' });
}

module.exports = tratarErros;
