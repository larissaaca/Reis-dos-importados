const parametrosCadastro = new URLSearchParams(window.location.search);
const retornoCadastro = parametrosCadastro.get("retorno");

const camposCadastro = {
    nome: "erroNome",
    email: "erroEmail",
    senha: "erroSenha",
    confirmacaoSenha: "erroConfirmacao"
};

function limparErrosCadastro() {

    const ids = Object.values(camposCadastro);

    for (let i = 0; i < ids.length; i++) {
        document.getElementById(ids[i]).textContent = "";
    }

    document.getElementById("erroGeral").textContent = "";
}

function validarFormularioCadastro(dados) {

    const erros = {};

    if (dados.nome.length < 3 || !dados.nome.includes(" ")) {
        erros.nome = "Informe seu nome completo (nome e sobrenome).";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(dados.email)) {
        erros.email = "Informe um e-mail válido.";
    }

    if (dados.senha.length < 6) {
        erros.senha = "A senha deve ter pelo menos 6 caracteres.";
    }

    if (dados.confirmacaoSenha === "") {
        erros.confirmacaoSenha = "Confirme sua senha.";
    } else if (dados.senha !== dados.confirmacaoSenha) {
        erros.confirmacaoSenha = "As senhas não conferem.";
    }

    const campos = Object.keys(erros);

    for (let i = 0; i < campos.length; i++) {
        document.getElementById(camposCadastro[campos[i]]).textContent = erros[campos[i]];
    }

    return campos.length === 0;
}

async function cadastrar(evento) {

    evento.preventDefault();
    limparErrosCadastro();

    const dados = {
        nome: document.getElementById("nome").value.trim(),
        email: document.getElementById("email").value.trim(),
        senha: document.getElementById("senha").value,
        confirmacaoSenha: document.getElementById("confirmacaoSenha").value
    };

    if (!validarFormularioCadastro(dados)) {
        return;
    }

    const botao = document.getElementById("botaoCadastrar");
    botao.disabled = true;

    try {

        const cadastro = await requisicao("/auth/cadastro", {
            metodo: "POST",
            corpo: dados
        });

        mostrarMensagem(cadastro.mensagem);

        const login = await requisicao("/auth/login", {
            metodo: "POST",
            corpo: { email: dados.email, senha: dados.senha }
        });

        salvarSessao(login.token, login.usuario);

        setTimeout(() => {
            window.location.href = retornoCadastro === "carrinho"
                ? "index.html#carrinho"
                : "index.html";
        }, 900);

    } catch (erro) {
        document.getElementById("erroGeral").textContent = erro.message;
        botao.disabled = false;
    }
}

if (retornoCadastro) {
    document.getElementById("linkLogin").href = "login.html?retorno=" + encodeURIComponent(retornoCadastro);
}

document.getElementById("formCadastro").addEventListener("submit", cadastrar);
