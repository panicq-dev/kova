import { lerPreferencias } from "@/services/preferenciasService";

type Nota = [frequencia: number, inicio: number, duracao: number];

const SONS = {
    silenciou: [[520, 0, 0.09], [370, 0.07, 0.14]],
    ligou: [[370, 0, 0.09], [520, 0.07, 0.14]],
} satisfies Record<string, Nota[]>;

// os volumes igualam a altura com o mp3 de ligação, que foi gravado mais baixo
const ARQUIVOS = {
    entrou: { nome: "entrada-som", volume: 0.5 },
    saiu: { nome: "saida-som", volume: 0.22 },
};

type Som = keyof typeof SONS | keyof typeof ARQUIVOS;

let audio: AudioContext | undefined;

function tocar(som: keyof typeof SONS) {
    const contexto = (audio ??= new AudioContext());
    const saida = contexto.createGain();
    saida.gain.value = 0.12;

    // nem todo navegador deixa trocar a saída por aqui
    const comSaida = contexto as AudioContext & { setSinkId?: (id: string) => Promise<void> };
    const { saidaId } = lerPreferencias();
    Promise.resolve(comSaida.setSinkId?.(saidaId === "default" ? "" : saidaId)).catch(() => {}).then(() => contexto.resume()).then(() => {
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

function naSaidaEscolhida(som: HTMLAudioElement) {
    const { saidaId } = lerPreferencias();
    // aparelho desconectado: segue na saída padrão
    if (saidaId !== "default") som.setSinkId?.(saidaId).catch(() => {});
    return som;
}

function tocarArquivo(som: keyof typeof ARQUIVOS) {
    const arquivo = naSaidaEscolhida(new Audio(`/sons/${ARQUIVOS[som].nome}.mp3`));
    arquivo.volume = ARQUIVOS[som].volume;
    arquivo.play().catch(console.error);
}

let ultimo: { som: Som; quando: number } | undefined;

export function tocarEfeito(som: Som) {
    const quando = performance.now();
    // a mesma saída chega pela sala e pelo aviso do servidor, quase juntas
    if (ultimo?.som === som && quando - ultimo.quando < 500) return;
    ultimo = { som, quando };
    if (som === "entrou" || som === "saiu") tocarArquivo(som);
    else tocar(som);
}

export function tocarToque(): () => void {
    const som = naSaidaEscolhida(new Audio("/sons/ligando-som.mp3"));
    som.loop = true;
    // sem nenhuma interação com a página o navegador recusa o som: tenta de novo na primeira
    const tentar = () => { som.play().catch(() => {}); };
    tentar();
    const gestos = ["pointerdown", "keydown"];
    gestos.forEach((g) => document.addEventListener(g, tentar));
    return () => { gestos.forEach((g) => document.removeEventListener(g, tentar)); som.pause(); };
}
