class ErroApi extends Error {

    constructor(status, mensagem, detalhes = null) {
        super(mensagem);
        this.status = status;
        this.detalhes = detalhes;
    }

    paraJson() {
        const corpo = { erro: this.message };

        if (this.detalhes) {
            corpo.detalhes = this.detalhes;
        }

        return corpo;
    }
}

module.exports = ErroApi;
