import { useSyncExternalStore } from "react";
import { tocarEfeito } from "@/services/somService";

export type Acao = "microfone" | "audio" | "desligar";

export interface Preferencias {
    microfoneId: string;
    saidaId: string;
    mudo: boolean;
    surdo: boolean;
    teclas: Record<Acao, string>;
    // de 0 a 100, por id de usuário: vale só para mim
    volumes: Record<string, number>;
}

const CHAVE = "kova_preferencias";
const PADRAO: Preferencias = {
    microfoneId: "default",
    saidaId: "default",
    mudo: false,
    surdo: false,
    teclas: { microfone: "Alt+KeyM", audio: "Alt+KeyS", desligar: "" },
    volumes: {},
};

let atuais: Preferencias | undefined;
const ouvintes = new Set<() => void>();

export function lerPreferencias(): Preferencias {
    if (atuais) return atuais;
    try {
        const salvas = JSON.parse(localStorage.getItem(CHAVE) ?? "{}");
        atuais = { ...PADRAO, ...salvas, teclas: { ...PADRAO.teclas, ...salvas.teclas } };
    } catch {
        atuais = PADRAO;
    }
    return atuais!;
}

export function salvarPreferencias(novas: Partial<Preferencias>) {
    atuais = { ...lerPreferencias(), ...novas };
    localStorage.setItem(CHAVE, JSON.stringify(atuais));
    ouvintes.forEach((avisar) => avisar());
}

function ouvir(avisar: () => void) {
    ouvintes.add(avisar);
    return () => { ouvintes.delete(avisar); };
}

export function usePreferencias(): Preferencias {
    return useSyncExternalStore(ouvir, lerPreferencias, () => PADRAO);
}

export function alternarMicrofone() {
    const { mudo, surdo } = lerPreferencias();
    const ligar = mudo || surdo;
    // sem áudio o microfone também fica fechado: ligar um religa o outro
    salvarPreferencias(ligar ? { mudo: false, surdo: false } : { mudo: true });
    tocarEfeito(ligar ? "ligou" : "silenciou");
}

export function alternarAudio() {
    const surdo = !lerPreferencias().surdo;
    salvarPreferencias({ surdo });
    tocarEfeito(surdo ? "silenciou" : "ligou");
}
