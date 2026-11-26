const CHAVE_SESSAO = "reis_sessao";

class ErroRequisicao extends Error {

    constructor(mensagem, status, dados) {
        super(mensagem);
        this.status = status;
        this.dados = dados;
    }
}

function obterSessao() {

    try {
        return JSON.parse(localStorage.getItem(CHAVE_SESSAO));
    } catch (erro) {
        return null;
    }
}

function salvarSessao(token, usuario) {
    localStorage.setItem(
        CHAVE_SESSAO,
        JSON.stringify({ token: token, usuario: usuario })
    );
}

function limparSessao() {
    localStorage.removeItem(CHAVE_SESSAO);
}

function usuarioLogado() {
    const sessao = obterSessao();

    return sessao ? sessao.usuario : null;
}

const requisicao = async (caminho, opcoes = {}) => {

    const sessao = obterSessao();

    const cabecalhos = {
        "Content-Type": "application/json"
    };

    if (sessao && sessao.token) {
        cabecalhos.Authorization = "Bearer " + sessao.token;
    }

    let resposta;

    try {
        resposta = await fetch("/api" + caminho, {
            method: opcoes.metodo || "GET",
            headers: cabecalhos,
            body: opcoes.corpo ? JSON.stringify(opcoes.corpo) : undefined
        });
    } catch (erro) {
        throw new ErroRequisicao(
            "Não foi possível se comunicar com o servidor. Verifique sua conexão e se o backend está em execução.",
            0,
            null
        );
    }

    const dados = await resposta.json().catch(() => ({}));

    if (resposta.status === 401 && sessao) {
        limparSessao();
    }

    if (!resposta.ok) {
        throw new ErroRequisicao(
            dados.erro || "Ocorreu um erro inesperado. Tente novamente.",
            resposta.status,
            dados
        );
    }

    return dados;
};

function formatarPreco(valor) {
    return Number(valor).toFixed(2).replace(".", ",");
}

function formatarData(dataIso) {
    return new Date(dataIso).toLocaleString("pt-BR", {
        dateStyle: "short",
        timeStyle: "short"
    });
}

function escaparHtml(texto) {
    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function mostrarMensagem(texto, tipo = "sucesso") {

    let area = document.getElementById("areaMensagens");

    if (!area) {
        area = document.createElement("div");
        area.id = "areaMensagens";
        document.body.appendChild(area);
    }

    const mensagem = document.createElement("div");
    mensagem.className = "mensagem mensagem-" + tipo;
    mensagem.textContent = texto;

    area.appendChild(mensagem);

    setTimeout(() => mensagem.remove(), 5000);
}

async function sair() {

    try {
        await requisicao("/auth/logout", { metodo: "POST" });
    } catch (erro) {
        console.warn(erro.message);
    }

    limparSessao();
    window.location.href = "index.html";
}

function montarAreaUsuario() {

    const area = document.getElementById("areaUsuario");

    if (!area) {
        return;
    }

    const usuario = usuarioLogado();

    if (!usuario) {
        area.innerHTML = `
            <a href="login.html" class="link-topo">Entrar</a>
            <a href="cadastro.html" class="link-topo">Cadastrar</a>
        `;
        return;
    }

    area.innerHTML = `
        <span class="saudacao">Olá, ${escaparHtml(usuario.nome)} (${usuario.perfil === "ADMIN" ? "Administrador" : "Cliente"})</span>
        <a href="meus-pedidos.html" class="link-topo">Meus pedidos</a>
        ${usuario.perfil === "ADMIN" ? '<a href="admin.html" class="link-topo">Painel admin</a>' : ""}
        <button type="button" class="link-topo botao-sair" id="botaoSair">Sair</button>
    `;

    document.getElementById("botaoSair").addEventListener("click", sair);
}

async function validarSessaoAtual() {

    if (!obterSessao()) {
        return null;
    }

    try {
        const dados = await requisicao("/auth/me");
        const sessao = obterSessao();
        salvarSessao(sessao.token, dados.usuario);
        return dados.usuario;
    } catch (erro) {

        if (erro.status === 401) {
            mostrarMensagem("Sua sessão expirou. Faça login novamente.", "aviso");
        }

        return usuarioLogado();
    } finally {
        montarAreaUsuario();
    }
}

montarAreaUsuario();
