type Nota = [frequencia: number, inicio: number, duracao: number];

const SONS = {
    entrou: [[440, 0, 0.16], [659, 0.1, 0.3]],
    saiu: [[659, 0, 0.16], [440, 0.1, 0.3]],
    silenciou: [[520, 0, 0.09], [370, 0.07, 0.14]],
    ligou: [[370, 0, 0.09], [520, 0.07, 0.14]],
    recebendo: [
        [587, 0, 0.3], [880, 0.16, 0.3], [784, 0.32, 0.3], [1175, 0.48, 0.5],
        [587, 0.96, 0.3], [880, 1.12, 0.3], [988, 1.28, 0.3], [784, 1.44, 0.6],
    ],
    chamando: [[392, 0, 0.4], [587, 0.2, 0.4], [494, 0.4, 0.7]],
} satisfies Record<string, Nota[]>;

type Som = keyof typeof SONS;

let audio: AudioContext | undefined;

function tocar(som: Som): () => void {
    const contexto = (audio ??= new AudioContext());
    const saida = contexto.createGain();
    saida.gain.value = 0.12;
    let parado = false;

    contexto.resume().then(() => {
        if (parado) return;
        saida.connect(contexto.destination);
        for (const [frequencia, inicio, duracao] of SONS[som]) {
            // o harmônico curto por cima dá o ataque de marimba
            for (const [multiplo, forca, fim] of [[1, 1, duracao], [4, 0.2, duracao / 4]]) {
                const quando = contexto.currentTime + inicio;
                const tom = contexto.createOscillator();
                const volume = contexto.createGain();
                tom.frequency.value = frequencia * multiplo;
                volume.gain.setValueAtTime(0.0001, quando);
                volume.gain.exponentialRampToValueAtTime(forca, quando + 0.01);
                volume.gain.exponentialRampToValueAtTime(0.0001, quando + fim);
                tom.connect(volume).connect(saida);
                tom.start(quando);
                tom.stop(quando + fim);
            }
        }
    }).catch(console.error);

    return () => { parado = true; saida.disconnect(); };
}

let ultimo: { som: Som; quando: number } | undefined;

export function tocarEfeito(som: Som) {
    const quando = performance.now();
    // a mesma saída chega pela sala e pelo aviso do servidor, quase juntas
    if (ultimo?.som === som && quando - ultimo.quando < 500) return;
    ultimo = { som, quando };
    tocar(som);
}

export function tocarEmLoop(som: "recebendo" | "chamando"): () => void {
    let parar = tocar(som);
    const intervalo = setInterval(() => { parar(); parar = tocar(som); }, som === "recebendo" ? 2600 : 2400);
    return () => { clearInterval(intervalo); parar(); };
}
