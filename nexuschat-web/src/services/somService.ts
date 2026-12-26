type Nota = [frequencia: number, inicio: number, duracao: number];

const SONS = {
    saiu: [[659, 0, 0.16], [440, 0.1, 0.3]],
    silenciou: [[520, 0, 0.09], [370, 0.07, 0.14]],
    ligou: [[370, 0, 0.09], [520, 0.07, 0.14]],
} satisfies Record<string, Nota[]>;

type Som = keyof typeof SONS | "entrou";

let audio: AudioContext | undefined;

function tocar(som: keyof typeof SONS) {
    const contexto = (audio ??= new AudioContext());
    const saida = contexto.createGain();
    saida.gain.value = 0.12;

    contexto.resume().then(() => {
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
}

function tocarEntrada() {
    const som = new Audio("/sons/entrada-som.mp3");
    // este mp3 foi gravado bem mais alto que o de ligação
    som.volume = 0.5;
    som.play().catch(console.error);
}

let ultimo: { som: Som; quando: number } | undefined;

export function tocarEfeito(som: Som) {
    const quando = performance.now();
    // a mesma saída chega pela sala e pelo aviso do servidor, quase juntas
    if (ultimo?.som === som && quando - ultimo.quando < 500) return;
    ultimo = { som, quando };
    if (som === "entrou") tocarEntrada();
    else tocar(som);
}

export function tocarToque(): () => void {
    const som = new Audio("/sons/ligando-som.mp3");
    som.loop = true;
    // sem nenhum clique na página o navegador recusa o som: tenta de novo no primeiro
    const tentar = () => { som.play().catch(() => {}); };
    tentar();
    document.addEventListener("pointerdown", tentar);
    return () => { document.removeEventListener("pointerdown", tentar); som.pause(); };
}
