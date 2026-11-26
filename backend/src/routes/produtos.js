const express = require('express');
const { pool, executarTransacao } = require('../db');
const ErroApi = require('../utils/ErroApi');
const { validarId, validarProduto, textoLimpo } = require('../utils/validacoes');
const { autenticar, exigirAdmin } = require('../middlewares/autenticacao');

const router = express.Router();

const CONSULTA_PRODUTOS = `
    SELECT p.id AS codigo,
           p.nome,
           p.categoria_id AS "categoriaId",
           c.nome AS categoria,
           p.preco,
           p.estoque,
           p.estoque_minimo AS "estoqueMinimo",
           p.imagem,
           p.ativo
      FROM produtos p
      JOIN categorias c ON c.id = p.categoria_id`;

async function buscarProduto(id, executor = pool) {
    const resultado = await executor.query(`${CONSULTA_PRODUTOS} WHERE p.id = $1`, [id]);

    return resultado.rows[0] || null;
}

async function verificarCategoria(categoriaId) {
    const resultado = await pool.query('SELECT id FROM categorias WHERE id = $1', [categoriaId]);

    if (resultado.rows.length === 0) {
        throw new ErroApi(400, 'A categoria selecionada não existe.');
    }
}

router.get('/', async (req, res) => {
    const condicoes = ['p.ativo = TRUE'];
    const valores = [];
    const busca = textoLimpo(req.query.busca);
    const categoria = textoLimpo(req.query.categoria);

    if (busca) {
        valores.push(`%${busca}%`);
        condicoes.push(`p.nome ILIKE $${valores.length}`);
    }

    if (categoria && categoria !== 'Todos') {
        valores.push(categoria);
        condicoes.push(`c.nome = $${valores.length}`);
    }

    const resultado = await pool.query(
        `${CONSULTA_PRODUTOS} WHERE ${condicoes.join(' AND ')} ORDER BY p.id`,
        valores
    );

    res.json(resultado.rows);
});

router.get('/:id', async (req, res) => {
    const id = validarId(req.params.id, 'código do produto');
    const produto = await buscarProduto(id);

    if (!produto || !produto.ativo) {
        throw new ErroApi(404, 'Produto não encontrado ou indisponível.');
    }

    res.json(produto);
});

router.post('/', autenticar, exigirAdmin, async (req, res) => {
    const dados = validarProduto(req.body || {}, true);

    await verificarCategoria(dados.categoriaId);

    const produto = await executarTransacao(async (cliente) => {
        const inserido = await cliente.query(
            `INSERT INTO produtos (nome, categoria_id, preco, estoque, estoque_minimo, imagem)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id`,
            [dados.nome, dados.categoriaId, dados.preco, dados.estoque, dados.estoqueMinimo, dados.imagem]
        );

        const id = inserido.rows[0].id;

        if (dados.estoque > 0) {
            await cliente.query(
                `INSERT INTO movimentacoes_estoque
                    (produto_id, usuario_id, tipo, quantidade, saldo_anterior, saldo_resultante, motivo)
                 VALUES ($1, $2, 'ENTRADA', $3, 0, $3, 'Estoque inicial do cadastro')`,
                [id, req.usuario.id, dados.estoque]
            );
        }

        return buscarProduto(id, cliente);
    });

    res.status(201).json({
        mensagem: 'Produto cadastrado com sucesso.',
        produto: produto
    });
});

router.put('/:id', autenticar, exigirAdmin, async (req, res) => {
    const id = validarId(req.params.id, 'código do produto');
    const dados = validarProduto(req.body || {}, false);

    await verificarCategoria(dados.categoriaId);

    const resultado = await pool.query(
        `UPDATE produtos
            SET nome = $1,
                categoria_id = $2,
                preco = $3,
                estoque_minimo = $4,
                imagem = $5,
                atualizado_em = NOW()
          WHERE id = $6
          RETURNING id`,
        [dados.nome, dados.categoriaId, dados.preco, dados.estoqueMinimo, dados.imagem, id]
    );

    if (resultado.rows.length === 0) {
        throw new ErroApi(404, 'Produto não encontrado.');
    }

    res.json({
        mensagem: 'Produto atualizado com sucesso.',
        produto: await buscarProduto(id)
    });
});

router.delete('/:id', autenticar, exigirAdmin, async (req, res) => {
    const id = validarId(req.params.id, 'código do produto');

    const resultado = await pool.query(
        'UPDATE produtos SET ativo = FALSE, atualizado_em = NOW() WHERE id = $1 RETURNING id',
        [id]
    );

    if (resultado.rows.length === 0) {
        throw new ErroApi(404, 'Produto não encontrado.');
    }

    res.json({ mensagem: 'Produto desativado com sucesso. Ele não aparecerá mais no catálogo.' });
});

router.patch('/:id/reativar', autenticar, exigirAdmin, async (req, res) => {
    const id = validarId(req.params.id, 'código do produto');

    const resultado = await pool.query(
        'UPDATE produtos SET ativo = TRUE, atualizado_em = NOW() WHERE id = $1 RETURNING id',
        [id]
    );

    if (resultado.rows.length === 0) {
        throw new ErroApi(404, 'Produto não encontrado.');
    }

    res.json({ mensagem: 'Produto reativado com sucesso.' });
});

module.exports = { router, CONSULTA_PRODUTOS };
