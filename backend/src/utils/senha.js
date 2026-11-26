const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const TAMANHO_HASH = 64;

async function gerarHash(senha) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = await scrypt(senha, salt, TAMANHO_HASH);
    return `${salt}:${hash.toString('hex')}`;
}

async function verificarSenha(senha, senhaArmazenada) {
    const [salt, hashHex] = String(senhaArmazenada).split(':');

    if (!salt || !hashHex) {
        return false;
    }

    const hashOriginal = Buffer.from(hashHex, 'hex');
    const hashInformado = await scrypt(senha, salt, TAMANHO_HASH);

    return hashOriginal.length === hashInformado.length &&
        crypto.timingSafeEqual(hashOriginal, hashInformado);
}

function gerarToken() {
    return crypto.randomBytes(32).toString('hex');
}

module.exports = { gerarHash, verificarSenha, gerarToken };
