const parametros = new URLSearchParams(window.location.search);
const retorno = parametros.get("retorno");

function destinoAposLogin(usuario) {

    if (retorno === "carrinho") {
        return "index.html#carrinho";
    }

    if (retorno === "pedidos") {
        return "meus-pedidos.html";
    }

    if (usuario.perfil === "ADMIN") {
        return "admin.html";
    }

    return "index.html";
}

function limparErros() {
    document.getElementById("erroEmail").textContent = "";
    document.getElementById("erroSenha").textContent = "";
    document.getElementById("erroGeral").textContent = "";
}

function validarFormularioLogin(email, senha) {

    let valido = true;

    if (email === "") {
        document.getElementById("erroEmail").textContent = "Informe seu e-mail.";
        valido = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        document.getElementById("erroEmail").textContent = "Informe um e-mail válido.";
        valido = false;
    }

    if (senha === "") {
        document.getElementById("erroSenha").textContent = "Informe sua senha.";
        valido = false;
    }

    return valido;
}

async function entrar(evento) {

    evento.preventDefault();
    limparErros();

    const email = document.getElementById("email").value.trim();
    const senha = document.getElementById("senha").value;

    if (!validarFormularioLogin(email, senha)) {
        return;
    }

    const botao = document.getElementById("botaoEntrar");
    botao.disabled = true;

    try {

        const dados = await requisicao("/auth/login", {
            metodo: "POST",
            corpo: { email: email, senha: senha }
        });

        salvarSessao(dados.token, dados.usuario);
        mostrarMensagem(dados.mensagem);

        setTimeout(() => {
            window.location.href = destinoAposLogin(dados.usuario);
        }, 700);

    } catch (erro) {
        document.getElementById("erroGeral").textContent = erro.message;
        botao.disabled = false;
    }
}

if (retorno === "carrinho") {
    document.getElementById("avisoRetorno").hidden = false;
}

if (retorno) {
    document.getElementById("linkCadastro").href = "cadastro.html?retorno=" + encodeURIComponent(retorno);
}

const sessaoAtual = usuarioLogado();

if (sessaoAtual) {
    window.location.href = destinoAposLogin(sessaoAtual);
}

document.getElementById("formLogin").addEventListener("submit", entrar);
