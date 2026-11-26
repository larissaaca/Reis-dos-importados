let produtosAdmin = [];
let categoriasAdmin = [];

const NOMES_TIPOS = {
    ENTRADA: "Entrada",
    SAIDA: "Saída",
    AJUSTE: "Ajuste"
};

const NOMES_SITUACAO_ESTOQUE = {
    NORMAL: "Normal",
    BAIXO: "Estoque baixo",
    ESGOTADO: "Esgotado"
};

function tratarErroAdmin(erro, mensagemJaExibida = false) {

    if (erro.status === 401) {
        alert(erro.message);
        window.location.href = "login.html";
        return;
    }

    if (erro.status === 403) {
        mostrarAcessoNegado(erro.message);
        return;
    }

    if (!mensagemJaExibida) {
        mostrarMensagem(erro.message, "erro");
    }
}

function mostrarAcessoNegado(texto) {

    document.getElementById("painel").hidden = true;

    const aviso = document.getElementById("acessoNegado");
    aviso.hidden = false;
    aviso.innerHTML = `${escaparHtml(texto)} <br><br><a href="index.html">Voltar para a loja</a>`;
}

const trocarAba = (idAba) => {

    const abas = document.querySelectorAll(".aba");
    const paineis = document.querySelectorAll(".painel-aba");

    for (let i = 0; i < abas.length; i++) {
        abas[i].classList.toggle("ativa", abas[i].dataset.aba === idAba);
    }

    for (let i = 0; i < paineis.length; i++) {
        paineis[i].hidden = paineis[i].id !== idAba;
    }
};

async function carregarIndicadores() {

    try {
        const dados = await requisicao("/admin/indicadores");

        const cartoes = [
            { titulo: "Produtos ativos", valor: dados.produtosAtivos },
            { titulo: "Produtos desativados", valor: dados.produtosInativos },
            { titulo: "Estoque baixo", valor: dados.estoqueBaixo, classe: "alerta" },
            { titulo: "Esgotados", valor: dados.esgotados, classe: "perigo" },
            { titulo: "Pedidos registrados", valor: dados.totalPedidos },
            { titulo: "Clientes cadastrados", valor: dados.totalClientes },
            { titulo: "Faturamento", valor: "R$ " + formatarPreco(dados.faturamento) }
        ];

        let html = "";

        for (let i = 0; i < cartoes.length; i++) {
            html += `
                <div class="indicador ${cartoes[i].classe || ""}">
                    <span>${cartoes[i].titulo}</span>
                    <strong>${cartoes[i].valor}</strong>
                </div>
            `;
        }

        document.getElementById("indicadores").innerHTML = html;

    } catch (erro) {
        tratarErroAdmin(erro);
    }
}

async function carregarCategoriasAdmin() {

    try {
        categoriasAdmin = await requisicao("/categorias");

        let opcoes = "";

        for (let i = 0; i < categoriasAdmin.length; i++) {
            opcoes += `<option value="${categoriasAdmin[i].id}">${escaparHtml(categoriasAdmin[i].nome)}</option>`;
        }

        document.getElementById("produtoCategoria").innerHTML = opcoes;

    } catch (erro) {
        tratarErroAdmin(erro);
    }
}

function preencherSelectsProdutos() {

    const selectMov = document.getElementById("movProduto");
    const selectFiltro = document.getElementById("filtroMovProduto");
    const filtroAtual = selectFiltro.value;
    const movAtual = selectMov.value;

    let opcoesMov = "";
    let opcoesFiltro = '<option value="">Todos os produtos</option>';

    for (let i = 0; i < produtosAdmin.length; i++) {

        const produto = produtosAdmin[i];
        const nome = escaparHtml(produto.codigo + " - " + produto.nome);

        opcoesMov += `<option value="${produto.codigo}">${nome}${produto.ativo ? "" : " (desativado)"}</option>`;
        opcoesFiltro += `<option value="${produto.codigo}">${nome}</option>`;
    }

    selectMov.innerHTML = opcoesMov;
    selectFiltro.innerHTML = opcoesFiltro;

    selectFiltro.value = filtroAtual;

    if (movAtual) {
        selectMov.value = movAtual;
    }

    mostrarSaldoAtual();
}

async function carregarProdutosAdmin() {

    try {
        produtosAdmin = await requisicao("/admin/produtos");

        let linhas = "";

        for (let i = 0; i < produtosAdmin.length; i++) {

            const produto = produtosAdmin[i];

            linhas += `
                <tr class="${produto.ativo ? "" : "linha-inativa"}">
                    <td>${produto.codigo}</td>
                    <td><img src="${escaparHtml(produto.imagem)}" alt="" class="miniatura"></td>
                    <td>${escaparHtml(produto.nome)}</td>
                    <td>${escaparHtml(produto.categoria)}</td>
                    <td>R$ ${formatarPreco(produto.preco)}</td>
                    <td>${produto.estoque}</td>
                    <td>${produto.ativo ? '<span class="selo selo-ok">Ativo</span>' : '<span class="selo selo-inativo">Desativado</span>'}</td>
                    <td class="acoes-tabela">
                        <button type="button" onclick="editarProduto(${produto.codigo})">Editar</button>
                        ${produto.ativo
                            ? `<button type="button" onclick="desativarProduto(${produto.codigo})">Desativar</button>`
                            : `<button type="button" onclick="reativarProduto(${produto.codigo})">Reativar</button>`}
                    </td>
                </tr>
            `;
        }

        document.getElementById("tabelaProdutos").innerHTML = linhas;

        preencherSelectsProdutos();

    } catch (erro) {
        tratarErroAdmin(erro);
    }
}

function lerFormularioProduto() {

    return {
        nome: document.getElementById("produtoNome").value.trim(),
        categoriaId: document.getElementById("produtoCategoria").value,
        preco: document.getElementById("produtoPreco").value,
        estoque: document.getElementById("produtoEstoque").value,
        estoqueMinimo: document.getElementById("produtoEstoqueMinimo").value,
        imagem: document.getElementById("produtoImagem").value.trim()
    };
}

function validarFormularioProduto(dados, ehCadastro) {

    const erros = [];

    if (dados.nome.length < 3) {
        erros.push("Informe um nome com pelo menos 3 caracteres.");
    }

    if (!dados.categoriaId) {
        erros.push("Selecione uma categoria.");
    }

    if (dados.preco === "" || Number(dados.preco) <= 0) {
        erros.push("Informe um preço maior que zero.");
    }

    if (ehCadastro && (dados.estoque === "" || !Number.isInteger(Number(dados.estoque)) || Number(dados.estoque) < 0)) {
        erros.push("O estoque inicial deve ser um número inteiro maior ou igual a zero.");
    }

    if (dados.estoqueMinimo === "" || !Number.isInteger(Number(dados.estoqueMinimo)) || Number(dados.estoqueMinimo) < 0) {
        erros.push("O estoque mínimo deve ser um número inteiro maior ou igual a zero.");
    }

    if (dados.imagem === "") {
        erros.push("Informe o caminho ou URL da imagem.");
    }

    document.getElementById("erroProduto").textContent = erros.join(" ");

    return erros.length === 0;
}

function limparFormularioProduto() {

    document.getElementById("formProduto").reset();
    document.getElementById("produtoId").value = "";
    document.getElementById("produtoEstoque").disabled = false;
    document.getElementById("obsEstoque").hidden = true;
    document.getElementById("tituloFormProduto").textContent = "Cadastrar produto";
    document.getElementById("botaoSalvarProduto").textContent = "Cadastrar produto";
    document.getElementById("botaoCancelarEdicao").hidden = true;
    document.getElementById("erroProduto").textContent = "";
}

function editarProduto(codigo) {

    const produto = produtosAdmin.find(p => p.codigo === codigo);

    if (!produto) {
        mostrarMensagem("Produto não encontrado.", "erro");
        return;
    }

    document.getElementById("produtoId").value = produto.codigo;
    document.getElementById("produtoNome").value = produto.nome;
    document.getElementById("produtoCategoria").value = produto.categoriaId;
    document.getElementById("produtoPreco").value = produto.preco;
    document.getElementById("produtoEstoque").value = produto.estoque;
    document.getElementById("produtoEstoque").disabled = true;
    document.getElementById("produtoEstoqueMinimo").value = produto.estoqueMinimo;
    document.getElementById("produtoImagem").value = produto.imagem;
    document.getElementById("obsEstoque").hidden = false;
    document.getElementById("tituloFormProduto").textContent = "Editar produto nº " + produto.codigo;
    document.getElementById("botaoSalvarProduto").textContent = "Salvar alterações";
    document.getElementById("botaoCancelarEdicao").hidden = false;
    document.getElementById("erroProduto").textContent = "";

    document.getElementById("formProduto").scrollIntoView({ behavior: "smooth" });
}

async function salvarProduto(evento) {

    evento.preventDefault();

    const id = document.getElementById("produtoId").value;
    const ehCadastro = id === "";
    const dados = lerFormularioProduto();

    if (!validarFormularioProduto(dados, ehCadastro)) {
        return;
    }

    try {

        const resposta = await requisicao(
            ehCadastro ? "/produtos" : "/produtos/" + id,
            { metodo: ehCadastro ? "POST" : "PUT", corpo: dados }
        );

        mostrarMensagem(resposta.mensagem);
        limparFormularioProduto();
        await atualizarPainel();

    } catch (erro) {
        document.getElementById("erroProduto").textContent = erro.message;
        tratarErroAdmin(erro, true);
    }
}

async function desativarProduto(codigo) {

    if (!confirm("Deseja desativar o produto nº " + codigo + "? Ele deixará de aparecer no catálogo.")) {
        return;
    }

    try {
        const resposta = await requisicao("/produtos/" + codigo, { metodo: "DELETE" });
        mostrarMensagem(resposta.mensagem);
        await atualizarPainel();
    } catch (erro) {
        tratarErroAdmin(erro);
    }
}

async function reativarProduto(codigo) {

    try {
        const resposta = await requisicao("/produtos/" + codigo + "/reativar", { metodo: "PATCH" });
        mostrarMensagem(resposta.mensagem);
        await atualizarPainel();
    } catch (erro) {
        tratarErroAdmin(erro);
    }
}

async function salvarCategoria(evento) {

    evento.preventDefault();

    const campo = document.getElementById("categoriaNome");
    const nome = campo.value.trim();

    if (nome.length < 2) {
        mostrarMensagem("Informe o nome da categoria (mínimo 2 caracteres).", "erro");
        return;
    }

    try {
        const resposta = await requisicao("/categorias", { metodo: "POST", corpo: { nome: nome } });
        mostrarMensagem(resposta.mensagem);
        campo.value = "";
        await carregarCategoriasAdmin();
    } catch (erro) {
        tratarErroAdmin(erro);
    }
}

async function carregarEstoque() {

    try {
        const lista = await requisicao("/estoque");

        let linhas = "";

        for (let i = 0; i < lista.length; i++) {

            const item = lista[i];
            const classe = item.situacao === "ESGOTADO"
                ? "selo-perigo"
                : item.situacao === "BAIXO" ? "selo-alerta" : "selo-ok";

            linhas += `
                <tr class="${item.ativo ? "" : "linha-inativa"}">
                    <td>${item.codigo}</td>
                    <td>${escaparHtml(item.nome)}</td>
                    <td>${escaparHtml(item.categoria)}</td>
                    <td><strong>${item.estoque}</strong></td>
                    <td>${item.estoqueMinimo}</td>
                    <td><span class="selo ${classe}">${NOMES_SITUACAO_ESTOQUE[item.situacao]}</span></td>
                </tr>
            `;
        }

        document.getElementById("tabelaEstoque").innerHTML = linhas;

    } catch (erro) {
        tratarErroAdmin(erro);
    }
}

function mostrarSaldoAtual() {

    const codigo = Number(document.getElementById("movProduto").value);
    const produto = produtosAdmin.find(p => p.codigo === codigo);

    document.getElementById("saldoAtual").textContent = produto
        ? "Saldo atual: " + produto.estoque + " unidade(s)."
        : "";
}

function ajustarCamposMovimentacao() {

    const tipo = document.getElementById("movTipo").value;

    document.getElementById("rotuloQuantidade").textContent =
        tipo === "AJUSTE" ? "Novo saldo (contagem física)" : "Quantidade";

    document.getElementById("rotuloMotivo").textContent =
        tipo === "ENTRADA" ? "Motivo (opcional)" : "Motivo (obrigatório)";
}

function validarFormularioMovimentacao(dados) {

    const valor = Number(dados.quantidade);

    if (dados.quantidade === "" || !Number.isInteger(valor)) {
        return "Informe um número inteiro.";
    }

    if (dados.tipo !== "AJUSTE" && valor <= 0) {
        return "A quantidade deve ser maior que zero.";
    }

    if (dados.tipo === "AJUSTE" && valor < 0) {
        return "O novo saldo não pode ser negativo.";
    }

    if (dados.tipo !== "ENTRADA" && dados.motivo.length < 3) {
        return "Informe o motivo da saída ou do ajuste.";
    }

    return "";
}

async function registrarMovimentacao(evento) {

    evento.preventDefault();

    const dados = {
        produtoId: document.getElementById("movProduto").value,
        tipo: document.getElementById("movTipo").value,
        quantidade: document.getElementById("movQuantidade").value,
        motivo: document.getElementById("movMotivo").value.trim()
    };

    const erro = validarFormularioMovimentacao(dados);
    document.getElementById("erroMovimentacao").textContent = erro;

    if (erro) {
        return;
    }

    try {
        const resposta = await requisicao("/estoque/movimentacoes", { metodo: "POST", corpo: dados });
        mostrarMensagem(resposta.mensagem);
        document.getElementById("movQuantidade").value = "";
        document.getElementById("movMotivo").value = "";
        await atualizarPainel();
    } catch (erroApi) {
        document.getElementById("erroMovimentacao").textContent = erroApi.message;
        tratarErroAdmin(erroApi, true);
    }
}

async function carregarMovimentacoes() {

    const parametros = new URLSearchParams();
    const produtoId = document.getElementById("filtroMovProduto").value;
    const tipo = document.getElementById("filtroMovTipo").value;

    if (produtoId) {
        parametros.set("produtoId", produtoId);
    }

    if (tipo) {
        parametros.set("tipo", tipo);
    }

    try {
        const lista = await requisicao("/estoque/movimentacoes?" + parametros.toString());

        if (lista.length === 0) {
            document.getElementById("tabelaMovimentacoes").innerHTML =
                '<tr><td colspan="8">Nenhuma movimentação encontrada.</td></tr>';
            return;
        }

        let linhas = "";

        for (let i = 0; i < lista.length; i++) {

            const mov = lista[i];
            const quantidade = mov.tipo === "SAIDA"
                ? "-" + mov.quantidade
                : (mov.quantidade > 0 ? "+" + mov.quantidade : mov.quantidade);

            linhas += `
                <tr>
                    <td>${formatarData(mov.data)}</td>
                    <td>${escaparHtml(mov.produto)}</td>
                    <td><span class="selo tipo-${mov.tipo.toLowerCase()}">${NOMES_TIPOS[mov.tipo]}</span></td>
                    <td>${quantidade}</td>
                    <td>${mov.saldoAnterior}</td>
                    <td>${mov.saldoResultante}</td>
                    <td>${mov.usuario ? escaparHtml(mov.usuario) : "-"}</td>
                    <td>${mov.motivo ? escaparHtml(mov.motivo) : "-"}</td>
                </tr>
            `;
        }

        document.getElementById("tabelaMovimentacoes").innerHTML = linhas;

    } catch (erro) {
        tratarErroAdmin(erro);
    }
}

async function carregarPedidosAdmin() {

    const container = document.getElementById("listaPedidosAdmin");

    try {
        const pedidos = await requisicao("/pedidos");

        if (pedidos.length === 0) {
            container.innerHTML = '<p class="sem-produto">Nenhum pedido registrado.</p>';
            return;
        }

        let html = "";

        for (let i = 0; i < pedidos.length; i++) {
            html += montarCardPedido(pedidos[i], true);
        }

        container.innerHTML = html;

    } catch (erro) {
        tratarErroAdmin(erro);
    }
}

async function atualizarPainel() {

    await carregarProdutosAdmin();

    await Promise.all([
        carregarIndicadores(),
        carregarEstoque(),
        carregarMovimentacoes(),
        carregarPedidosAdmin()
    ]);
}

async function iniciarPainel() {

    const usuario = await validarSessaoAtual();

    if (!usuario) {
        alert("Faça login como administrador para acessar o painel.");
        window.location.href = "login.html";
        return;
    }

    if (usuario.perfil !== "ADMIN") {
        mostrarAcessoNegado("Acesso negado. Esta área é exclusiva para administradores.");
        return;
    }

    document.getElementById("painel").hidden = false;

    const abas = document.querySelectorAll(".aba");

    for (let i = 0; i < abas.length; i++) {
        abas[i].addEventListener("click", () => trocarAba(abas[i].dataset.aba));
    }

    document.getElementById("formProduto").addEventListener("submit", salvarProduto);
    document.getElementById("botaoCancelarEdicao").addEventListener("click", limparFormularioProduto);
    document.getElementById("formCategoria").addEventListener("submit", salvarCategoria);
    document.getElementById("formMovimentacao").addEventListener("submit", registrarMovimentacao);
    document.getElementById("movTipo").addEventListener("change", ajustarCamposMovimentacao);
    document.getElementById("movProduto").addEventListener("change", mostrarSaldoAtual);
    document.getElementById("filtroMovProduto").addEventListener("change", carregarMovimentacoes);
    document.getElementById("filtroMovTipo").addEventListener("change", carregarMovimentacoes);

    await carregarCategoriasAdmin();
    await atualizarPainel();
}

iniciarPainel();
