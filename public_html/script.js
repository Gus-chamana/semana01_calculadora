const pantalla = document.getElementById('pantalla');
const expresionEl = document.getElementById('expresion');
const operadorBadge = document.getElementById('operador-badge');
const historialLista = document.getElementById('historial-lista');
const btnTema = document.getElementById('btn-tema');

let valorActual = '0';
let primerNumero = '';
let operadorActual = '';
let esperandoSegundoNumero = false;
let estadoError = false;
let historial = [];

const SIMBOLOS_OP = {
    '+': '+',
    '-': '−',
    '*': '×',
    '/': '÷'
};

function formatearNumero(valorStr) {
    if (valorStr === '' || valorStr === '-') return valorStr || '0';
    if (valorStr.includes('Error') || valorStr === 'No se puede ÷ 0') return valorStr;

    if (valorStr.includes('e')) {
        return valorStr;
    }

    const partes = valorStr.split('.');
    const enteroNum = Number(partes[0]);
    if (Number.isNaN(enteroNum)) return valorStr;

    const signo = partes[0].startsWith('-') && enteroNum === 0 ? '-' : '';
    const enteroFormateado = signo + Math.abs(enteroNum).toLocaleString('en-US');

    if (partes.length > 1) {
        return `${enteroFormateado}.${partes[1]}`;
    }
    return enteroFormateado;
}

function actualizarVisor(animar = false) {
    pantalla.classList.toggle('error', estadoError);
    pantalla.value = estadoError ? valorActual : formatearNumero(valorActual);

    if (operadorActual && primerNumero !== '') {
        const simbolo = SIMBOLOS_OP[operadorActual] || operadorActual;
        expresionEl.textContent = `${formatearNumero(primerNumero)} ${simbolo}`;
        operadorBadge.textContent = simbolo;
        operadorBadge.classList.add('visible');
    } else {
        operadorBadge.classList.remove('visible');
    }

    document.querySelectorAll('.tecla--op').forEach((btn) => {
        const activa = btn.dataset.op === operadorActual && esperandoSegundoNumero;
        btn.classList.toggle('activa', activa);
    });

    if (animar) {
        pantalla.classList.remove('pop');
        void pantalla.offsetWidth;
        pantalla.classList.add('pop');
    }
}

function reiniciarErrorSiNecesario() {
    if (estadoError) {
        estadoError = false;
        valorActual = '0';
        primerNumero = '';
        operadorActual = '';
        esperandoSegundoNumero = false;
        expresionEl.textContent = '';
    }
}

function agregarNumero(numero) {
    reiniciarErrorSiNecesario();

    if (esperandoSegundoNumero) {
        valorActual = numero === '.' ? '0.' : numero;
        esperandoSegundoNumero = false;
        actualizarVisor();
        return;
    }

    if (numero === '.') {
        if (!valorActual.includes('.')) {
            valorActual += '.';
        }
        actualizarVisor();
        return;
    }

    const digitosSinFormato = valorActual.replace(/[-.]/g, '');
    if (digitosSinFormato.length >= 12) {
        return;
    }

    if (valorActual === '0') {
        valorActual = numero;
    } else {
        valorActual += numero;
    }

    actualizarVisor();
}

function ejecutarOperacion(a, b, operador) {
    const numA = parseFloat(a);
    const numB = parseFloat(b);

    if (Number.isNaN(numA) || Number.isNaN(numB)) return null;

    let resultado = 0;
    switch (operador) {
        case '+':
            resultado = numA + numB;
            break;
        case '-':
            resultado = numA - numB;
            break;
        case '*':
            resultado = numA * numB;
            break;
        case '/':
            if (numB === 0) {
                return 'DIV_ZERO';
            }
            resultado = numA / numB;
            break;
        default:
            return numB;
    }

    // Evitar imprecisiones de punto flotante (ej. 0.1 + 0.2)
    const redondeado = Number(Math.round(Number(resultado + 'e10')) + 'e-10');
    const resultadoFinal = Number.isNaN(redondeado) ? resultado : redondeado;

    if (!Number.isFinite(resultadoFinal)) {
        return 'OVERFLOW';
    }

    const str = String(resultadoFinal);
    if (str.replace(/[-.]/g, '').length > 12) {
        return resultadoFinal.toPrecision(8);
    }
    return str;
}

function agregarOperador(operador) {
    if (!operador) return;
    reiniciarErrorSiNecesario();

    if (operadorActual && !esperandoSegundoNumero && primerNumero !== '') {
        const parcial = ejecutarOperacion(primerNumero, valorActual, operadorActual);
        if (parcial === 'DIV_ZERO') {
            mostrarError('No se puede ÷ 0');
            return;
        }
        if (parcial === 'OVERFLOW' || parcial === null) {
            mostrarError('Error numérico');
            return;
        }
        valorActual = parcial;
        primerNumero = parcial;
    } else {
        primerNumero = valorActual;
    }

    operadorActual = operador;
    esperandoSegundoNumero = true;
    actualizarVisor();
}

function calcular() {
    if (estadoError) {
        limpiarPantalla();
        return;
    }

    if (!operadorActual || primerNumero === '') {
        actualizarVisor(true);
        return;
    }

    const segundoNumero = valorActual;
    const simbolo = SIMBOLOS_OP[operadorActual] || operadorActual;
    const resultado = ejecutarOperacion(primerNumero, segundoNumero, operadorActual);

    if (resultado === 'DIV_ZERO') {
        mostrarError('No se puede ÷ 0');
        return;
    }

    if (resultado === 'OVERFLOW' || resultado === null) {
        mostrarError('Error numérico');
        return;
    }

    const textoExpresion = `${formatearNumero(primerNumero)} ${simbolo} ${formatearNumero(segundoNumero)} =`;
    registrarHistorial(textoExpresion, resultado);

    valorActual = resultado;
    primerNumero = '';
    operadorActual = '';
    esperandoSegundoNumero = true;

    actualizarVisor(true);
    expresionEl.textContent = textoExpresion;
}

// Alias de compatibilidad por si se invoca con el nombre anterior
const calular = calcular;
const agregarNúmero = agregarNumero;

function mostrarError(mensaje) {
    estadoError = true;
    valorActual = mensaje;
    primerNumero = '';
    operadorActual = '';
    esperandoSegundoNumero = false;
    expresionEl.textContent = 'Operación inválida';
    actualizarVisor();
}

function limpiarPantalla() {
    estadoError = false;
    valorActual = '0';
    primerNumero = '';
    operadorActual = '';
    esperandoSegundoNumero = false;
    expresionEl.textContent = '';
    actualizarVisor(true);
}

function borrarUltimo() {
    if (estadoError) {
        limpiarPantalla();
        return;
    }

    if (esperandoSegundoNumero) {
        return;
    }

    if (valorActual.length <= 1 || (valorActual.length === 2 && valorActual.startsWith('-'))) {
        valorActual = '0';
    } else {
        valorActual = valorActual.slice(0, -1);
    }

    actualizarVisor();
}

function calcularPorcentaje() {
    reiniciarErrorSiNecesario();
    const actual = parseFloat(valorActual);
    if (Number.isNaN(actual)) return;

    let resultado;
    if (primerNumero !== '' && (operadorActual === '+' || operadorActual === '-')) {
        resultado = (parseFloat(primerNumero) * actual) / 100;
    } else {
        resultado = actual / 100;
    }

    const redondeado = Number(Math.round(Number(resultado + 'e10')) + 'e-10');
    valorActual = String(Number.isNaN(redondeado) ? resultado : redondeado);
    esperandoSegundoNumero = false;
    actualizarVisor(true);
}

function registrarHistorial(expresionTexto, resultadoCrudo) {
    historial.unshift({
        expresion: expresionTexto,
        resultado: resultadoCrudo
    });

    if (historial.length > 6) {
        historial.pop();
    }

    renderizarHistorial();
}

function renderizarHistorial() {
    historialLista.innerHTML = '';

    if (historial.length === 0) {
        const vacio = document.createElement('li');
        vacio.className = 'historial-vacio';
        vacio.textContent = 'Sin operaciones recientes';
        historialLista.appendChild(vacio);
        return;
    }

    historial.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'historial-item';
        li.title = 'Haz clic para reutilizar este resultado';

        const expSpan = document.createElement('span');
        expSpan.className = 'hist-exp';
        expSpan.textContent = item.expresion;

        const resSpan = document.createElement('span');
        resSpan.className = 'hist-res';
        resSpan.textContent = formatearNumero(item.resultado);

        li.appendChild(expSpan);
        li.appendChild(resSpan);

        li.addEventListener('click', () => {
            estadoError = false;
            valorActual = item.resultado;
            esperandoSegundoNumero = false;
            actualizarVisor(true);
        });

        historialLista.appendChild(li);
    });
}

function limpiarHistorial() {
    historial = [];
    renderizarHistorial();
}

function alternarTema() {
    const esOscuro = document.documentElement.getAttribute('data-theme') === 'dark';
    const nuevoTema = esOscuro ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', nuevoTema);
    btnTema.textContent = nuevoTema === 'dark' ? 'Modo claro' : 'Modo oscuro';
}

function animarTeclaFisica(key) {
    const boton = document.querySelector(`button.tecla[data-key="${CSS.escape(key)}"]`);
    if (!boton) return;
    boton.classList.add('pressed');
    setTimeout(() => boton.classList.remove('pressed'), 110);
}

document.addEventListener('keydown', (e) => {
    const { key } = e;

    if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        animarTeclaFisica(key);
        agregarNumero(key);
    } else if (key === '.' || key === ',') {
        e.preventDefault();
        animarTeclaFisica('.');
        agregarNumero('.');
    } else if (['+', '-', '*', '/'].includes(key)) {
        e.preventDefault();
        animarTeclaFisica(key);
        agregarOperador(key);
    } else if (key === 'Enter' || key === '=') {
        e.preventDefault();
        animarTeclaFisica('Enter');
        calcular();
    } else if (key === 'Backspace') {
        e.preventDefault();
        animarTeclaFisica('Backspace');
        borrarUltimo();
    } else if (key === 'Escape' || key.toLowerCase() === 'c') {
        e.preventDefault();
        animarTeclaFisica('Escape');
        limpiarPantalla();
    } else if (key === '%') {
        e.preventDefault();
        animarTeclaFisica('%');
        calcularPorcentaje();
    }
});

actualizarVisor();
