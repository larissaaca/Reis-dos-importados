function montarCardPedido(pedido, mostrarCliente) {

    let linhas = "";

    for (let i = 0; i < pedido.itens.length; i++) {

        const item = pedido.itens[i];

        linhas += `
            <tr>
                <td>${escaparHtml(item.nome)}</td>
                <td>${item.quantidade}</td>
                <td>R$ ${formatarPreco(item.precoUnitario)}</td>
                <td>R$ ${formatarPreco(item.subtotal)}</td>
            </tr>
        `;
    }

    return `
        <article class="pedido">

            <div class="pedido-cabecalho">
                <strong>Pedido nº ${pedido.id}</strong>
                <span>${formatarData(pedido.data)}</span>
                <span class="selo selo-ok">${escaparHtml(pedido.situacao)}</span>
            </div>

            ${mostrarCliente ? `<p class="pedido-cliente">Cliente: ${escaparHtml(pedido.cliente)} (${escaparHtml(pedido.email)})</p>` : ""}

            <div class="tabela-rolagem">
                <table class="tabela">
                    <thead>
                        <tr>
                            <th>Produto</th>
                            <th>Qtd.</th>
                            <th>Valor unitário</th>
                            <th>Subtotal</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${linhas}
                    </tbody>
                </table>
            </div>

            <div class="pedido-valores">
                <span>Subtotal: R$ ${formatarPreco(pedido.subtotal)}</span>
                <span>Desconto: R$ ${formatarPreco(pedido.desconto)}</span>
                <strong>Total: R$ ${formatarPreco(pedido.total)}</strong>
            </div>

        </article>
    `;
}

async function carregarMeusPedidos() {

    const container = document.getElementById("listaPedidos");

    if (!usuarioLogado()) {
        alert("Faça login para consultar seus pedidos.");
        window.location.href = "login.html?retorno=pedidos";
        return;
    }

    try {

        const pedidos = await requisicao("/pedidos/meus");

        if (pedidos.length === 0) {
            container.innerHTML = `
                <p class="sem-produto">
                    Você ainda não realizou nenhum pedido. <a href="index.html">Ver produtos</a>
                </p>
            `;
            return;
        }

        let html = "";

        for (let i = 0; i < pedidos.length; i++) {
            html += montarCardPedido(pedidos[i], false);
        }

        container.innerHTML = html;

    } catch (erro) {

        if (erro.status === 401) {
            alert(erro.message);
            window.location.href = "login.html?retorno=pedidos";
            return;
        }

        container.innerHTML = `<p class="sem-produto">${escaparHtml(erro.message)}</p>`;
    }
}

if (document.getElementById("listaPedidos")) {
    validarSessaoAtual().then(carregarMeusPedidos);
}
