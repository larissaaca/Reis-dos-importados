class Produto {

    constructor(codigo, nome, categoria, preco, estoque, imagem) {
        this.codigo = codigo;
        this.nome = nome;
        this.categoria = categoria;
        this.preco = preco;
        this.estoque = estoque;
        this.imagem = imagem;
    }

    estaDisponivel() {
        return this.estoque > 0;
    }
}


class Carrinho {

    constructor(chave) {
        this.chave = chave;
        this.itens = [];
    }

    salvar() {

        const dados = [];

        for (let i = 0; i < this.itens.length; i++) {
            dados.push({
                codigo: this.itens[i].produto.codigo,
                quantidade: this.itens[i].quantidade
            });
        }

        localStorage.setItem(this.chave, JSON.stringify(dados));
    }

    lerSalvos() {

        try {
            const dados = JSON.parse(localStorage.getItem(this.chave));
            return Array.isArray(dados) ? dados : [];
        } catch (erro) {
            return [];
        }
    }

    sincronizar(listaProdutos) {

        const avisos = [];

        if (this.itens.length === 0) {

            const salvos = this.lerSalvos();

            for (let i = 0; i < salvos.length; i++) {

                const produto = listaProdutos.find(
                    p => p.codigo === salvos[i].codigo
                );

                if (produto) {
                    this.itens.push({
                        produto: produto,
                        quantidade: Number(salvos[i].quantidade) || 1
                    });
                } else {
                    avisos.push("Um produto do seu carrinho não está mais disponível e foi removido.");
                }
            }
        }

        let i = 0;

        while (i < this.itens.length) {

            const item = this.itens[i];

            const atualizado = listaProdutos.find(
                p => p.codigo === item.produto.codigo
            );

            if (!atualizado || !atualizado.estaDisponivel()) {

                avisos.push(`"${item.produto.nome}" ficou indisponível e foi removido do carrinho.`);
                this.itens.splice(i, 1);

            } else {

                if (item.quantidade > atualizado.estoque) {
                    avisos.push(`A quantidade de "${atualizado.nome}" foi ajustada para ${atualizado.estoque}, conforme o estoque atual.`);
                    item.quantidade = atualizado.estoque;
                }

                item.produto = atualizado;
                i++;
            }
        }

        this.salvar();

        return avisos;
    }

    adicionar(produto) {

        if (!produto.estaDisponivel()) {
            mostrarMensagem("Este produto está indisponível.", "erro");
            return;
        }

        let encontrado = false;

        for (let i = 0; i < this.itens.length; i++) {

            if (this.itens[i].produto.codigo === produto.codigo) {

                encontrado = true;

                if (this.itens[i].quantidade < produto.estoque) {
                    this.itens[i].quantidade++;
                    mostrarMensagem("Quantidade atualizada no carrinho.");
                } else {
                    mostrarMensagem("Estoque insuficiente.", "erro");
                }

                break;
            }
        }

        if (!encontrado) {

            this.itens.push({
                produto: produto,
                quantidade: 1
            });

            mostrarMensagem("Produto adicionado ao carrinho.");
        }

        atualizarCarrinho();
    }

    remover(codigo) {

        this.itens = this.itens.filter(
            item => item.produto.codigo !== codigo
        );

        mostrarMensagem("Produto removido do carrinho.", "aviso");

        atualizarCarrinho();
    }

    aumentar(codigo) {

        for (let i = 0; i < this.itens.length; i++) {

            if (this.itens[i].produto.codigo === codigo) {

                if (
                    this.itens[i].quantidade <
                    this.itens[i].produto.estoque
                ) {

                    this.itens[i].quantidade++;

                } else {

                    mostrarMensagem("Limite de estoque atingido.", "erro");
                }

                break;
            }
        }

        atualizarCarrinho();
    }

    diminuir(codigo) {

        for (let i = 0; i < this.itens.length; i++) {

            if (this.itens[i].produto.codigo === codigo) {

                this.itens[i].quantidade--;

                if (this.itens[i].quantidade <= 0) {
                    this.remover(codigo);
                    return;
                }

                break;
            }
        }

        atualizarCarrinho();
    }

    quantidadeTotal() {

        let quantidade = 0;

        for (let i = 0; i < this.itens.length; i++) {
            quantidade += this.itens[i].quantidade;
        }

        return quantidade;
    }

    subtotal() {

        let valor = 0;

        for (let i = 0; i < this.itens.length; i++) {

            valor +=
                this.itens[i].produto.preco *
                this.itens[i].quantidade;
        }

        return Math.round(valor * 100) / 100;
    }

    calcularDesconto() {

        let valorSubtotal = this.subtotal();

        if (valorSubtotal >= 300) {
            return Math.round(valorSubtotal * 0.10 * 100) / 100;
        }

        return 0;
    }

    total() {

        return this.subtotal() - this.calcularDesconto();
    }

    paraPedido() {

        return this.itens.map(item => ({
            produtoId: item.produto.codigo,
            quantidade: item.quantidade
        }));
    }

    limpar() {

        this.itens = [];

        atualizarCarrinho();
    }
}


let produtos = [];

const carrinho = new Carrinho("reis_carrinho");


async function carregarCategorias() {

    const select = document.getElementById("categoria");

    try {
        const categorias = await requisicao("/categorias");

        for (let i = 0; i < categorias.length; i++) {

            const opcao = document.createElement("option");
            opcao.value = categorias[i].nome;
            opcao.textContent = categorias[i].nome;
            select.appendChild(opcao);
        }
    } catch (erro) {
        mostrarMensagem("Não foi possível carregar as categorias. " + erro.message, "erro");
    }
}


async function carregarProdutos() {

    const container = document.getElementById("produtos");

    try {
        const dados = await requisicao("/produtos");

        produtos = dados.map(p => new Produto(
            p.codigo,
            p.nome,
            p.categoria,
            p.preco,
            p.estoque,
            p.imagem
        ));

        const avisos = carrinho.sincronizar(produtos);

        for (let i = 0; i < avisos.length; i++) {
            mostrarMensagem(avisos[i], "aviso");
        }

        atualizarCarrinho();

    } catch (erro) {

        container.innerHTML = `
            <div class="sem-produto">
                ${escaparHtml(erro.message)}
            </div>
        `;
    }
}


function exibirProdutos(lista) {

    const container = document.getElementById("produtos");

    container.innerHTML = "";

    if (lista.length === 0) {

        container.innerHTML = `
            <div class="sem-produto">
                Nenhum produto encontrado.
            </div>
        `;

        return;
    }

    for (let i = 0; i < lista.length; i++) {

        const produto = lista[i];

        const itemCarrinho = carrinho.itens.find(
            item => item.produto.codigo === produto.codigo
        );

        const quantidadeNoCarrinho = itemCarrinho
            ? itemCarrinho.quantidade
            : 0;

        const estoqueDisponivel =
            produto.estoque - quantidadeNoCarrinho;

        const disponivel = estoqueDisponivel > 0;

        let textoDisponibilidade = "Indisponível";

        if (!produto.estaDisponivel()) {
            textoDisponibilidade = "Esgotado";
        } else if (disponivel) {
            textoDisponibilidade = "Disponível: " + estoqueDisponivel + " unidades";
        } else {
            textoDisponibilidade = "Todo o estoque já está no seu carrinho";
        }

        container.innerHTML += `

            <div class="card">

                <img
                    src="${escaparHtml(produto.imagem)}"
                    alt="${escaparHtml(produto.nome)}"
                >

                <div class="card-body">

                    <p class="codigo-produto">Código: ${produto.codigo}</p>

                    <h3>
                        ${escaparHtml(produto.nome)}
                    </h3>

                    <p class="categoria-produto">
                        ${escaparHtml(produto.categoria)}
                    </p>

                    <p class="preco">
                        R$ ${formatarPreco(produto.preco)}
                    </p>

                    <p class="${disponivel ? "disponivel" : "indisponivel"}">
                        ${textoDisponibilidade}
                    </p>

                    <button
                        class="btn"
                        ${!disponivel ? "disabled" : ""}
                        onclick="adicionarProduto(${produto.codigo})"
                    >
                        ${disponivel ? "Adicionar ao Carrinho" : "Indisponível"}
                    </button>

                </div>

            </div>

        `;
    }
}


function adicionarProduto(codigo) {

    const produto = produtos.find(
        produto => produto.codigo === codigo
    );

    if (produto) {
        carrinho.adicionar(produto);
    } else {
        mostrarMensagem("Produto não encontrado.", "erro");
    }
}


function atualizarCarrinho() {

    carrinho.salvar();

    const container =
        document.getElementById("itensCarrinho");

    container.innerHTML = "";

    if (carrinho.itens.length === 0) {

        container.innerHTML = `
            <p>
                Seu carrinho está vazio.
            </p>
        `;

    } else {

        for (let i = 0; i < carrinho.itens.length; i++) {

            const item = carrinho.itens[i];

            const subtotalItem =
                item.produto.preco *
                item.quantidade;

            container.innerHTML += `

                <div class="itemCarrinho">

                    <strong>
                        ${escaparHtml(item.produto.nome)}
                    </strong>

                    <br>

                    Preço unitário:
                    R$ ${formatarPreco(item.produto.preco)}

                    <br>

                    Quantidade:
                    ${item.quantidade}

                    <br>

                    Subtotal:
                    R$ ${formatarPreco(subtotalItem)}

                    <br>

                    <button
                        onclick="carrinho.aumentar(${item.produto.codigo})"
                    >
                        +
                    </button>

                    <button
                        onclick="carrinho.diminuir(${item.produto.codigo})"
                    >
                        -
                    </button>

                    <button
                        onclick="carrinho.remover(${item.produto.codigo})"
                    >
                        Remover
                    </button>

                </div>

            `;
        }
    }

    document.getElementById("totalItens")
        .textContent = carrinho.quantidadeTotal();

    document.getElementById("subtotal")
        .textContent = formatarPreco(carrinho.subtotal());

    document.getElementById("desconto")
        .textContent = formatarPreco(carrinho.calcularDesconto());

    document.getElementById("total")
        .textContent = formatarPreco(carrinho.total());

    document.getElementById("avisoDesconto")
        .textContent = carrinho.calcularDesconto() > 0
            ? "Desconto de 10% aplicado (compras a partir de R$ 300,00)."
            : "Compras a partir de R$ 300,00 ganham 10% de desconto.";

    pesquisar();
}


function montarResumo() {

    let resumo = "Resumo da Compra\n\n";

    let i = 0;

    while (i < carrinho.itens.length) {

        const item = carrinho.itens[i];

        resumo +=
            item.produto.nome +
            " - " +
            item.quantidade +
            " unidade(s) x R$ " +
            formatarPreco(item.produto.preco) +
            "\n";

        i++;
    }

    resumo +=
        "\nSubtotal: R$ " +
        formatarPreco(carrinho.subtotal());

    resumo +=
        "\nDesconto: R$ " +
        formatarPreco(carrinho.calcularDesconto());

    resumo +=
        "\nTotal: R$ " +
        formatarPreco(carrinho.total());

    return resumo;
}


async function finalizarCompra() {

    if (carrinho.itens.length === 0) {

        alert(
            "Não é possível finalizar uma compra com o carrinho vazio."
        );

        return;
    }

    const resumo = montarResumo();

    if (!usuarioLogado()) {

        alert(
            resumo +
            "\n\nPara finalizar a compra é necessário fazer login. " +
            "Seus produtos continuarão no carrinho."
        );

        window.location.href = "login.html?retorno=carrinho";
        return;
    }

    const confirmou = confirm(resumo + "\n\nConfirmar a compra?");

    if (!confirmou) {
        mostrarMensagem("Compra cancelada.", "aviso");
        return;
    }

    const botao = document.getElementById("botaoFinalizar");
    botao.disabled = true;
    botao.textContent = "Processando...";

    try {

        const resposta = await requisicao("/pedidos", {
            metodo: "POST",
            corpo: { itens: carrinho.paraPedido() }
        });

        carrinho.limpar();

        await carregarProdutos();

        alert(
            "Compra concluída com sucesso!\n\n" +
            "Número do pedido: " + resposta.pedido.id + "\n" +
            "Subtotal: R$ " + formatarPreco(resposta.pedido.subtotal) + "\n" +
            "Desconto: R$ " + formatarPreco(resposta.pedido.desconto) + "\n" +
            "Total pago: R$ " + formatarPreco(resposta.pedido.total)
        );

    } catch (erro) {

        if (erro.status === 401) {
            alert("Sua sessão expirou. Faça login novamente para concluir a compra.");
            window.location.href = "login.html?retorno=carrinho";
            return;
        }

        alert("Não foi possível concluir a compra.\n\n" + erro.message);

        if (erro.status === 409 || erro.status === 400) {
            await carregarProdutos();
        }

    } finally {
        botao.disabled = false;
        botao.textContent = "Finalizar Compra";
    }
}


const pesquisar = () => {

    const texto =
        document.getElementById("pesquisa")
            .value
            .trim()
            .toLowerCase();

    const categoria =
        document.getElementById("categoria")
            .value;

    const filtrados =
        produtos.filter(produto => {

            const nomeCorresponde =
                produto.nome
                    .toLowerCase()
                    .includes(texto);

            const categoriaCorresponde =
                categoria === "Todos" ||
                produto.categoria === categoria;

            return nomeCorresponde &&
                categoriaCorresponde;
        });

    exibirProdutos(filtrados);
};


document
    .getElementById("pesquisa")
    .addEventListener("input", pesquisar);


document
    .getElementById("categoria")
    .addEventListener("change", pesquisar);


async function iniciarLoja() {

    await validarSessaoAtual();
    await carregarCategorias();
    await carregarProdutos();
}

iniciarLoja();
