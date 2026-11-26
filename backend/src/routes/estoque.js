const express = require('express');
const { pool, executarTransacao } = require('../db');
const ErroApi = require('../utils/ErroApi');
const { converterInteiro, validarId, textoLimpo } = require('../utils/validacoes');
const { autenticar, exigirAdmin } = require('../middlewares/autenticacao');

const router = express.Router();

const TIPOS_MOVIMENTACAO = ['ENTRADA', 'SAIDA', 'AJUSTE'];

router.use(autenticar, exigirAdmin);

router.get('/', async (req, res) => {
    const resultado = await pool.query(
        `SELECT p.id AS codigo,
                p.nome,
                c.nome AS categoria,
                p.estoque,
                p.estoque_minimo AS "estoqueMinimo",
                p.ativo,
                CASE
                    WHEN p.estoque = 0 THEN 'ESGOTADO'
                    WHEN p.estoque <= p.estoque_minimo THEN 'BAIXO'
                    ELSE 'NORMAL'
                END AS situacao
           FROM produtos p
           JOIN categorias c ON c.id = p.categoria_id
          ORDER BY p.id`
    );

    res.json(resultado.rows);
});

router.get('/movimentacoes', async (req, res) => {
    const condicoes = [];
    const valores = [];

    if (req.query.produtoId) {
        valores.push(validarId(req.query.produtoId, 'código do produto'));
        condicoes.push(`m.produto_id = $${valores.length}`);
    }

    if (req.query.tipo) {
        const tipo = textoLimpo(req.query.tipo).toUpperCase();

        if (!TIPOS_MOVIMENTACAO.includes(tipo)) {
            throw new ErroApi(400, 'Tipo de movimentação inválido.');
        }

        valores.push(tipo);
        condicoes.push(`m.tipo = $${valores.length}`);
    }

    const filtro = condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '';

    const resultado = await pool.query(
        `SELECT m.id,
                m.criado_em AS data,
                m.produto_id AS "produtoId",
                p.nome AS produto,
                m.tipo,
                m.quantidade,
                m.saldo_anterior AS "saldoAnterior",
                m.saldo_resultante AS "saldoResultante",
                m.motivo,
                m.pedido_id AS "pedidoId",
                u.nome AS usuario
           FROM movimentacoes_estoque m
           JOIN produtos p ON p.id = m.produto_id
           LEFT JOIN usuarios u ON u.id = m.usuario_id
          ${filtro}
          ORDER BY m.id DESC
          LIMIT 500`,
        valores
    );

    res.json(resultado.rows);
});

router.post('/movimentacoes', async (req, res) => {
    const corpo = req.body || {};
    const produtoId = validarId(corpo.produtoId, 'código do produto');
    const tipo = textoLimpo(corpo.tipo).toUpperCase();
    const motivo = textoLimpo(corpo.motivo);
    const valorInformado = converterInteiro(corpo.quantidade);

    if (!TIPOS_MOVIMENTACAO.includes(tipo)) {
        throw new ErroApi(400, 'Tipo de movimentação inválido. Use ENTRADA, SAIDA ou AJUSTE.');
    }

    if (Number.isNaN(valorInformado)) {
        throw new ErroApi(400, 'Informe uma quantidade numérica inteira.');
    }

    if (tipo !== 'AJUSTE' && valorInformado <= 0) {
        throw new ErroApi(400, 'A quantidade deve ser maior que zero.');
    }

    if (tipo === 'AJUSTE' && valorInformado < 0) {
        throw new ErroApi(400, 'O novo saldo do ajuste não pode ser negativo.');
    }

    if ((tipo === 'SAIDA' || tipo === 'AJUSTE') && motivo.length < 3) {
        throw new ErroApi(400, 'Informe o motivo da saída ou do ajuste.');
    }

    if (motivo.length > 255) {
        throw new ErroApi(400, 'O motivo deve ter no máximo 255 caracteres.');
    }

    const movimentacao = await executarTransacao(async (cliente) => {
        const resultado = await cliente.query(
            'SELECT id, nome, estoque FROM produtos WHERE id = $1 FOR UPDATE',
            [produtoId]
        );

        const produto = resultado.rows[0];

        if (!produto) {
            throw new ErroApi(404, 'Produto não encontrado.');
        }

        const saldoAnterior = produto.estoque;
        let saldoResultante;
        let quantidade;

        if (tipo === 'ENTRADA') {
            quantidade = valorInformado;
            saldoResultante = saldoAnterior + valorInformado;
        } else if (tipo === 'SAIDA') {

            if (valorInformado > saldoAnterior) {
                throw new ErroApi(409, `Saída maior que o saldo disponível (${saldoAnterior} unidades).`);
            }

            quantidade = valorInformado;
            saldoResultante = saldoAnterior - valorInformado;
        } else {
            quantidade = valorInformado - saldoAnterior;
            saldoResultante = valorInformado;

            if (quantidade === 0) {
                throw new ErroApi(400, 'O novo saldo é igual ao saldo atual. Nenhum ajuste é necessário.');
            }
        }

        await cliente.query(
            'UPDATE produtos SET estoque = $1, atualizado_em = NOW() WHERE id = $2',
            [saldoResultante, produtoId]
        );

        const inserida = await cliente.query(
            `INSERT INTO movimentacoes_estoque
                (produto_id, usuario_id, tipo, quantidade, saldo_anterior, saldo_resultante, motivo)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id, tipo, quantidade, saldo_anterior AS "saldoAnterior",
                       saldo_resultante AS "saldoResultante", motivo, criado_em AS data`,
            [produtoId, req.usuario.id, tipo, quantidade, saldoAnterior, saldoResultante, motivo || null]
        );

        return { ...inserida.rows[0], produto: produto.nome };
    });

    res.status(201).json({
        mensagem: `Movimentação registrada. Novo saldo de "${movimentacao.produto}": ${movimentacao.saldoResultante} unidade(s).`,
        movimentacao: movimentacao
    });
});

module.exports = router;
