# Reis dos Importados — E-commerce (N2 / AT2)

Loja virtual de perfumes, body splash, skincare e produtos para cabelo importados.

- **Frontend:** HTML, CSS e JavaScript puro (pasta `frontend/`)
- **Backend:** Node.js + Express (pasta `backend/`)
- **Banco de dados:** PostgreSQL (scripts na pasta `database/`)
- **Comunicação:** API REST com JSON (`/api/...`)

O próprio servidor Express entrega as páginas do frontend, então basta subir o backend e abrir `http://localhost:3000` no navegador.

---

## Estrutura de pastas

```
reis-dos-importados/
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js
│       ├── db.js
│       ├── database/configurar.js
│       ├── middlewares/  (autenticacao.js, tratarErros.js)
│       ├── routes/       (auth, categorias, produtos, pedidos, estoque, admin)
│       └── utils/        (ErroApi, senha, desconto, validacoes)
├── database/
│   ├── schema.sql   (criação das tabelas)
│   └── seed.sql     (dados iniciais)
└── frontend/
    ├── index.html, login.html, cadastro.html, meus-pedidos.html, admin.html
    ├── css/style.css
    ├── js/ (api.js, script.js, login.js, cadastro.js, pedidos.js, admin.js)
    └── imagens/
```

> **Imagens:** coloque na pasta `frontend/imagens/` o `logo.png` e as fotos dos produtos (`ameerati.jpeg`, `calvin-klein.jpeg`, etc.), com os mesmos nomes usados na parte 1.

---

## Requisitos

- Node.js 18 ou superior
- PostgreSQL 14 ou superior (com pgAdmin ou psql)

## Instalação e configuração

### 1. Criar o banco de dados

No pgAdmin (ou no psql), crie um banco vazio:

```sql
CREATE DATABASE reis_importados;
```

### 2. Configurar as variáveis de ambiente

```bash
cd backend
cp .env.example .env
```

Abra o `.env` e coloque o usuário e a senha do seu PostgreSQL:

```
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=sua_senha_do_postgres
DB_NAME=reis_importados
SESSAO_HORAS=8
```

### 3. Instalar as dependências

```bash
npm install
```

### 4. Criar as tabelas e os dados iniciais

Opção A (pelo Node):

```bash
npm run db:setup
```

Opção B (pelo psql ou pgAdmin): execute `database/schema.sql` e depois `database/seed.sql` no banco `reis_importados`.

```bash
psql -U postgres -d reis_importados -f ../database/schema.sql
psql -U postgres -d reis_importados -f ../database/seed.sql
```

> Atenção: o `schema.sql` apaga e recria as tabelas. Use-o para deixar o banco limpo antes da apresentação.

### 5. Iniciar o sistema

```bash
npm start
```

Acesse **http://localhost:3000**.

---

## Credenciais de demonstração

| Perfil        | E-mail                        | Senha        |
|---------------|-------------------------------|--------------|
| Administrador | admin@reisdosimportados.com   | admin123     |
| Cliente       | cliente@teste.com             | cliente123   |

Essas credenciais são apenas para o ambiente de avaliação. Novos clientes podem se cadastrar pela tela "Cadastrar". O cadastro público sempre cria perfil **CLIENTE**.

---

## Modelo do banco de dados

| Tabela                  | Finalidade                                                             |
|-------------------------|------------------------------------------------------------------------|
| `usuarios`              | Clientes e administradores (senha guardada como hash scrypt + salt)     |
| `sessoes`               | Tokens de login ativos (logout apaga o token)                           |
| `categorias`            | Categorias dos produtos                                                 |
| `produtos`              | Catálogo (código, nome, categoria, preço, estoque, estoque mínimo, imagem, ativo) |
| `pedidos`               | Pedido do cliente com subtotal, desconto, total e situação              |
| `itens_pedido`          | Produtos do pedido com quantidade e **preço unitário no momento da compra** |
| `movimentacoes_estoque` | Histórico: data, produto, tipo, quantidade, saldo anterior/resultante, usuário, motivo |

Relacionamentos: `produtos → categorias`, `pedidos → usuarios`, `itens_pedido → pedidos/produtos`, `movimentacoes_estoque → produtos/usuarios/pedidos`, `sessoes → usuarios`.

---

## Endpoints da API

| Método | Rota                              | Acesso   | Descrição |
|--------|-----------------------------------|----------|-----------|
| POST   | `/api/auth/cadastro`              | Público  | Cadastro de cliente |
| POST   | `/api/auth/login`                 | Público  | Login (retorna token) |
| POST   | `/api/auth/logout`                | Logado   | Encerra a sessão |
| GET    | `/api/auth/me`                    | Logado   | Dados do usuário logado |
| GET    | `/api/categorias`                 | Público  | Lista categorias |
| POST   | `/api/categorias`                 | Admin    | Cadastra categoria |
| GET    | `/api/produtos?busca=&categoria=` | Público  | Lista produtos ativos |
| GET    | `/api/produtos/:id`               | Público  | Consulta um produto |
| POST   | `/api/produtos`                   | Admin    | Cadastra produto (com estoque inicial) |
| PUT    | `/api/produtos/:id`               | Admin    | Edita produto |
| DELETE | `/api/produtos/:id`               | Admin    | Desativa produto |
| PATCH  | `/api/produtos/:id/reativar`      | Admin    | Reativa produto |
| POST   | `/api/pedidos`                    | Logado   | Finaliza a compra |
| GET    | `/api/pedidos/meus`               | Logado   | Pedidos do próprio cliente |
| GET    | `/api/pedidos/:id`                | Dono/Admin | Consulta um pedido |
| GET    | `/api/pedidos`                    | Admin    | Todos os pedidos |
| GET    | `/api/estoque`                    | Admin    | Saldos e situação (normal/baixo/esgotado) |
| GET    | `/api/estoque/movimentacoes`      | Admin    | Histórico (filtros `produtoId` e `tipo`) |
| POST   | `/api/estoque/movimentacoes`      | Admin    | Entrada, saída ou ajuste |
| GET    | `/api/admin/indicadores`          | Admin    | Indicadores do painel |
| GET    | `/api/admin/produtos`             | Admin    | Todos os produtos (inclusive desativados) |

Códigos HTTP usados: `200` sucesso, `201` criado, `400` dados inválidos, `401` não autenticado ou credenciais inválidas, `403` sem permissão, `404` não encontrado, `409` conflito (e-mail duplicado, estoque insuficiente), `500` erro interno, `503` banco indisponível.

Para enviar o token nas rotas protegidas: cabeçalho `Authorization: Bearer <token>`.

---

## Regras de negócio

- **Desconto:** compras a partir de R$ 300,00 recebem 10% de desconto; abaixo disso, sem desconto. A regra existe no frontend (`Carrinho.calcularDesconto`) e no backend (`utils/desconto.js`).
- **Finalização da compra:** o backend ignora preços e totais enviados pelo navegador. Ele recebe apenas `produtoId` e `quantidade`, busca os preços no banco, confere o estoque, recalcula subtotal, desconto e total, grava o pedido e os itens, baixa o estoque e registra a saída no histórico, tudo **na mesma transação** (`BEGIN`/`COMMIT`/`ROLLBACK`). As linhas dos produtos são travadas com `SELECT ... FOR UPDATE`, o que impede que duas compras simultâneas vendam mais do que o saldo.
- **Estoque mínimo:** cada produto tem um `estoque_minimo` (padrão 2). Saldo maior que zero e menor ou igual ao mínimo é "Estoque baixo"; saldo zero é "Esgotado".
- **Movimentações:** Entrada soma ao saldo; Saída subtrai (exige motivo e não pode passar do saldo); Ajuste define o novo saldo pela contagem física (exige motivo). O saldo de um produto já cadastrado só muda por movimentação, para tudo ficar no histórico.
- **Exclusão de produto:** é feita como desativação (`ativo = false`), porque pedidos antigos continuam apontando para o produto.
- **Carrinho:** fica salvo no `localStorage`, então os itens continuam lá depois do login. Ao recarregar a loja, o carrinho é conferido com o estoque atual da API.
- **Senhas:** guardadas com `scrypt` (algoritmo de hash de senha nativo do Node.js) com salt aleatório. Nunca em texto puro.

---

## Roteiro da apresentação

1. Navegar pela loja sem login, pesquisar ("perfume") e filtrar por categoria.
2. Adicionar itens ao carrinho, aumentar, diminuir e remover; mostrar o desconto acima de R$ 300.
3. Clicar em "Finalizar Compra" sem login: aparece o resumo e o sistema leva para o login.
4. Criar uma conta em "Cadastrar" (ou entrar com `cliente@teste.com`): o carrinho continua igual.
5. Finalizar a compra: aparece o número do pedido.
6. Mostrar que o estoque diminuiu no catálogo e abrir "Meus pedidos".
7. Sair e entrar como administrador: indicadores, cadastrar e editar produto, registrar entrada, saída e ajuste, consultar o histórico de movimentações e os pedidos de todos os clientes.
8. (Opcional) No pgAdmin, mostrar as tabelas `pedidos`, `itens_pedido` e `movimentacoes_estoque`.

---

## Onde estão os conceitos pedidos (para estudo da equipe)

| Conceito | Onde |
|---|---|
| Classes, atributos, objetos e métodos | `frontend/js/script.js`: `Produto` e `Carrinho` (o objeto `carrinho` e os objetos `Produto` criados com os dados da API); `frontend/js/api.js`: `ErroRequisicao`; `backend/src/utils/ErroApi.js` |
| `for` | Percorrer produtos e itens do carrinho (`exibirProdutos`, `atualizarCarrinho`, `subtotal`), montar tabelas do painel, validar itens do pedido no backend |
| `while` | `Carrinho.sincronizar` (percorre o carrinho removendo itens que ficaram sem estoque, sem pular posições) e `montarResumo` (texto do resumo da compra) |
| Arrow functions | `pesquisar`, `requisicao`, `trocarAba`, `arredondar` (backend) e callbacks de `filter`/`map`/`find` |
| Funções tradicionais | `carregarProdutos`, `adicionarProduto`, `finalizarCompra`, `validarFormularioCadastro` etc. |
| Condicionais | Regra de desconto, validações, controle de acesso (`exigirAdmin`), tipos de movimentação |
| DOM | `innerHTML`, `textContent`, `addEventListener`, `createElement` em todos os arquivos do frontend |
| Requisições à API | `requisicao()` em `frontend/js/api.js` (usa `fetch` com JSON) |
