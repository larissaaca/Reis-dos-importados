const ErroApi = require('./ErroApi');

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const textoLimpo = (valor) => (typeof valor === 'string' ? valor.trim() : '');

function converterInteiro(valor) {

    if (valor === null || valor === undefined || String(valor).trim() === '') {
        return NaN;
    }

    const numero = Number(valor);

    return Number.isInteger(numero) ? numero : NaN;
}

function validarId(valor, nome = 'código') {
    const id = converterInteiro(valor);

    if (Number.isNaN(id) || id <= 0) {
        throw new ErroApi(400, `O ${nome} informado é inválido.`);
    }

    return id;
}

function validarEmail(email) {
    return REGEX_EMAIL.test(email);
}

function validarCadastroUsuario(corpo) {
    const nome = textoLimpo(corpo.nome);
    const email = textoLimpo(corpo.email).toLowerCase();
    const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
    const confirmacaoSenha = typeof corpo.confirmacaoSenha === 'string' ? corpo.confirmacaoSenha : '';
    const erros = [];

    if (nome.length < 3 || !nome.includes(' ')) {
        erros.push('Informe o nome completo (nome e sobrenome).');
    }

    if (!validarEmail(email)) {
        erros.push('Informe um e-mail válido.');
    }

    if (senha.length < 6) {
        erros.push('A senha deve ter pelo menos 6 caracteres.');
    }

    if (senha !== confirmacaoSenha) {
        erros.push('A confirmação da senha não confere.');
    }

    if (erros.length > 0) {
        throw new ErroApi(400, erros.join(' '), erros);
    }

    return { nome, email, senha };
}

function validarProduto(corpo, ehCadastro) {
    const nome = textoLimpo(corpo.nome);
    const imagem = textoLimpo(corpo.imagem);
    const categoriaId = converterInteiro(corpo.categoriaId);
    const preco = Number(corpo.preco);
    const estoqueMinimo = converterInteiro(corpo.estoqueMinimo);
    const estoque = ehCadastro ? converterInteiro(corpo.estoque) : null;
    const erros = [];

    if (nome.length < 3 || nome.length > 150) {
        erros.push('O nome do produto deve ter entre 3 e 150 caracteres.');
    }

    if (Number.isNaN(categoriaId) || categoriaId <= 0) {
        erros.push('Selecione uma categoria válida.');
    }

    if (corpo.preco === '' || corpo.preco === null || !Number.isFinite(preco) || preco <= 0) {
        erros.push('O preço deve ser um número maior que zero.');
    }

    if (Number.isNaN(estoqueMinimo) || estoqueMinimo < 0) {
        erros.push('O estoque mínimo deve ser um número inteiro maior ou igual a zero.');
    }

    if (ehCadastro && (Number.isNaN(estoque) || estoque < 0)) {
        erros.push('O estoque inicial deve ser um número inteiro maior ou igual a zero.');
    }

    if (imagem.length === 0 || imagem.length > 255) {
        erros.push('Informe o caminho ou URL da imagem do produto.');
    }

    if (erros.length > 0) {
        throw new ErroApi(400, erros.join(' '), erros);
    }

    return {
        nome,
        imagem,
        categoriaId,
        preco: Math.round(preco * 100) / 100,
        estoqueMinimo,
        estoque
    };
}

module.exports = {
    converterInteiro,
    validarId,
    validarEmail,
    validarCadastroUsuario,
    validarProduto,
    textoLimpo
};
