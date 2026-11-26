require('dotenv').config();

const path = require('path');
const express = require('express');

const rotasAuth = require('./routes/auth');
const rotasCategorias = require('./routes/categorias');
const { router: rotasProdutos } = require('./routes/produtos');
const rotasPedidos = require('./routes/pedidos');
const rotasEstoque = require('./routes/estoque');
const rotasAdmin = require('./routes/admin');
const tratarErros = require('./middlewares/tratarErros');

const app = express();
const PORTA = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));

app.use('/api/auth', rotasAuth);
app.use('/api/categorias', rotasCategorias);
app.use('/api/produtos', rotasProdutos);
app.use('/api/pedidos', rotasPedidos);
app.use('/api/estoque', rotasEstoque);
app.use('/api/admin', rotasAdmin);

app.use('/api', (req, res) => {
    res.status(404).json({ erro: 'Rota da API não encontrada.' });
});

app.use(tratarErros);

app.listen(PORTA, () => {
    console.log(`Reis dos Importados rodando em http://localhost:${PORTA}`);
});
