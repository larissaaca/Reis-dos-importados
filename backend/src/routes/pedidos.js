const express = require('express');
const { pool, executarTransacao } = require('../db');
const ErroApi = require('../utils/ErroApi');
const { calcularValores, arredondar } = require('../utils/desconto');
const { converterInteiro, validarId } = require('../utils/validacoes');
const { autenticar, exigirAdmin } = require('../middlewares/autenticacao');

const router = express.Router();

async function buscarPedidos(filtro, valores) {
    const resultado = await pool.query(
        `SELECT pe.id,
                pe.usuario_id AS "usuarioId",
                u.nome AS cliente,
                u.email,
                pe.subtotal,
                pe.desconto,
                pe.total,
                pe.situacao,
                pe.criado_em AS data,
                json_agg(
                    json_build_object(
                        'produtoId', i.produto_id,
                        'nome', i.nome_produto,
                        'quantidade', i.quantidade,
                        'precoUnitario', i.preco_unitario,
                        'subtotal', i.subtotal
                    ) ORDER BY i.id
                ) AS itens
           FROM pedidos pe
           JOIN usuarios u ON u.id = pe.usuario_id
           JOIN itens_pedido i ON i.pedido_id = pe.id
          ${filtro}
          GROUP BY pe.id, u.nome, u.email
          ORDER BY pe.id DESC`,
        valores
    );

    return resultado.rows;
}

function agruparItens(itensRecebidos) {

    if (!Array.isArray(itensRecebidos) || itensRecebidos.length === 0) {
        throw new ErroApi(400, 'Não é possível registrar um pedido sem itens.');
    }

    const quantidades = new Map();

    for (let i = 0; i < itensRecebidos.length; i++) {
        const item = itensRecebidos[i] || {};
        const produtoId = converterInteiro(item.produtoId);
        const quantidade = converterInteiro(item.quantidade);

        if (Number.isNaN(produtoId) || produtoId <= 0) {
            throw new ErroApi(400, 'O pedido contém um produto inválido.');
        }

        if (Number.isNaN(quantidade) || quantidade <= 0) {
            throw new ErroApi(400, 'As quantidades dos itens devem ser números inteiros maiores que zero.');
        }

        quantidades.set(produtoId, (quantidades.get(produtoId) || 0) + quantidade);
    }

    return quantidades;
}

router.post('/', autenticar, async (req, res) => {
    const quantidades = agruparItens((req.body || {}).itens);
    const ids = Array.from(quantidades.keys());

    const pedidoId = await executarTransacao(async (cliente) => {
        const resultado = await cliente.query(
            `SELECT id, nome, preco, estoque, ativo
               FROM produtos
              WHERE id = ANY($1::int[])
              ORDER BY id
              FOR UPDATE`,
            [ids]
        );

        const produtosBanco = new Map(resultado.rows.map((produto) => [produto.id, produto]));
        const problemas = [];
        let subtotal = 0;

        for (let i = 0; i < ids.length; i++) {
            const produto = produtosBanco.get(ids[i]);
            const quantidade = quantidades.get(ids[i]);

            if (!produto || !produto.ativo) {
                problemas.push(`O produto de código ${ids[i]} não existe mais ou foi desativado.`);
            } else if (produto.estoque === 0) {
                problemas.push(`"${produto.nome}" está esgotado.`);
            } else if (quantidade > produto.estoque) {
                problemas.push(`Estoque insuficiente para "${produto.nome}": disponível ${produto.estoque}, solicitado ${quantidade}.`);
            } else {
                subtotal += produto.preco * quantidade;
            }
        }

        if (problemas.length > 0) {
            throw new ErroApi(409, problemas.join(' '), problemas);
        }

        const valores = calcularValores(subtotal);

        const pedido = await cliente.query(
            `INSERT INTO pedidos (usuario_id, subtotal, desconto, total, situacao)
             VALUES ($1, $2, $3, $4, 'Concluído')
             RETURNING id`,
            [req.usuario.id, valores.subtotal, valores.desconto, valores.total]
        );

        const novoPedidoId = pedido.rows[0].id;

        for (let i = 0; i < ids.length; i++) {
            const produto = produtosBanco.get(ids[i]);
            const quantidade = quantidades.get(ids[i]);
            const saldoResultante = produto.estoque - quantidade;

            await cliente.query(
                `INSERT INTO itens_pedido (pedido_id, produto_id, nome_produto, quantidade, preco_unitario, subtotal)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [novoPedidoId, produto.id, produto.nome, quantidade, produto.preco, arredondar(produto.preco * quantidade)]
            );

            await cliente.query(
                'UPDATE produtos SET estoque = $1, atualizado_em = NOW() WHERE id = $2',
                [saldoResultante, produto.id]
            );

            await cliente.query(
                `INSERT INTO movimentacoes_estoque
                    (produto_id, usuario_id, pedido_id, tipo, quantidade, saldo_anterior, saldo_resultante, motivo)
                 VALUES ($1, $2, $3, 'SAIDA', $4, $5, $6, $7)`,
                [produto.id, req.usuario.id, novoPedidoId, quantidade, produto.estoque, saldoResultante, `Venda - pedido nº ${novoPedidoId}`]
            );
        }

        return novoPedidoId;
    });

    const [pedido] = await buscarPedidos('WHERE pe.id = $1', [pedidoId]);

    res.status(201).json({
        mensagem: `Compra concluída com sucesso! Número do pedido: ${pedidoId}.`,
        pedido: pedido
    });
});

router.get('/meus', autenticar, async (req, res) => {
    const pedidos = await buscarPedidos('WHERE pe.usuario_id = $1', [req.usuario.id]);

    res.json(pedidos);
});

router.get('/', autenticar, exigirAdmin, async (req, res) => {
    const pedidos = await buscarPedidos('', []);

    res.json(pedidos);
});

router.get('/:id', autenticar, async (req, res) => {
    const id = validarId(req.params.id, 'número do pedido');
    const [pedido] = await buscarPedidos('WHERE pe.id = $1', [id]);

    if (!pedido) {
        throw new ErroApi(404, 'Pedido não encontrado.');
    }

    if (pedido.usuarioId !== req.usuario.id && req.usuario.perfil !== 'ADMIN') {
        throw new ErroApi(403, 'Você não tem permissão para consultar este pedido.');
    }

    res.json(pedido);
});

module.exports = router;
