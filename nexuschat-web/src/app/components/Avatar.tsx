"use client";

import { createContext, useContext } from "react";
import { Status, STATUS, Visual } from "@/types/usuario";
import { degrade } from "./Capa";
import IconeStatus from "./IconeStatus";

// Cada amigo tem sempre a mesma cor, derivada do nome.
const CORES = ["#e0856b", "#6bb5a6", "#c99bd9", "#d9b45f", "#7fa7e0", "#9cc27a"];

export function corDoNome(nome: string) {
    let h = 0;
    for (const c of nome) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return CORES[h % CORES.length];
}

// Por nome de usuário, que é único: o avatar sai igual em qualquer tela sem passar as cores por todas elas.
export const Visuais = createContext<Map<string, Visual>>(new Map());

export default function Avatar({
    nome,
    visual,
    tamanho = 32,
    status,
    borda = "var(--color-painel)",
}: {
    nome: string;
    visual?: Visual; // sem valor, usa o de Visuais
    tamanho?: number;
    status?: Status; // sem valor, não mostra a bolinha
    borda?: string;
}) {
    const salvo = useContext(Visuais).get(nome);
    const { cor, corSecundaria, icone } = visual ?? salvo ?? { cor: null, corSecundaria: null, icone: null };
    const bolinha = Math.max(9, Math.round(tamanho * 0.25));
    const canto = Math.max(-3, tamanho * 0.146 - bolinha / 2 - 2); // mantém a bolinha sobre a borda do círculo
    return (
        <div className="relative shrink-0" style={{ width: tamanho, height: tamanho }}>
            <div
                className="flex h-full w-full items-center justify-center rounded-full font-medium text-fundo"
                style={{ backgroundImage: degrade(cor ?? corDoNome(nome), corSecundaria), fontSize: tamanho * (icone ? 0.55 : 0.4) }}
            >
                {icone ?? nome.charAt(0).toUpperCase()}
            </div>
            {status !== undefined && (
                <span
                    role="img"
                    aria-label={STATUS[status].nome}
                    title={STATUS[status].nome}
                    className="absolute rounded-full p-0.5"
                    style={{ backgroundColor: borda, right: canto, bottom: canto }}
                >
                    <IconeStatus status={status} tamanho={bolinha} />
                </span>
            )}
        </div>
    );
}
