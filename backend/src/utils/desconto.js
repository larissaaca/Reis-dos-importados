const VALOR_MINIMO_DESCONTO = 300;
const PERCENTUAL_DESCONTO = 0.10;

const arredondar = (valor) => Math.round(valor * 100) / 100;

function calcularDesconto(subtotal) {

    if (subtotal >= VALOR_MINIMO_DESCONTO) {
        return arredondar(subtotal * PERCENTUAL_DESCONTO);
    }

    return 0;
}

function calcularValores(subtotal) {
    const subtotalArredondado = arredondar(subtotal);
    const desconto = calcularDesconto(subtotalArredondado);

    return {
        subtotal: subtotalArredondado,
        desconto: desconto,
        total: arredondar(subtotalArredondado - desconto)
    };
}

module.exports = { calcularDesconto, calcularValores, arredondar };
