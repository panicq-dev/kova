"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocalParticipant, useParticipants } from "@livekit/components-react";
import { MonitorX, PhoneOff } from "lucide-react";
import { Microfone } from "./ChamadaDeVoz";
import { Participante } from "./PalcoDaChamada";

type ComJanela = { documentPictureInPicture?: { requestWindow: (tamanho: { width: number; height: number }) => Promise<Window> } };

const botao = "flex h-9 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors";

function trocarDeAba(acao: (() => void) | null) {
    try {
        navigator.mediaSession.setActionHandler("enterpictureinpicture" as MediaSessionAction, acao);
    } catch {
        // o navegador não abre a janela sozinho ao trocar de aba
    }
}

// Janela sempre por cima das outras (Chrome e Edge). Nos demais navegadores, `abrir` fica indefinido.
export function useJanelaFlutuante() {
    const { isScreenShareEnabled: compartilhando, localParticipant } = useLocalParticipant();
    const [escolhendo, setEscolhendo] = useState(false);
    const [janela, setJanela] = useState<Window | null>(null);
    const atual = useRef<Window | null>(null);
    const ativo = useRef(false);

    const abrir = useCallback(async () => {
        const api = (window as unknown as ComJanela).documentPictureInPicture;
        if (!api || atual.current) return;
        try {
            const nova = await api.requestWindow({ width: 340, height: 260 });
            if (!ativo.current) return nova.close();
            nova.document.documentElement.className = document.documentElement.className;
            nova.document.documentElement.lang = document.documentElement.lang;
            nova.document.title = "Kova";
            document.querySelectorAll("style, link[rel=stylesheet]").forEach((estilo) => nova.document.head.append(estilo.cloneNode(true)));
            nova.addEventListener("pagehide", () => { atual.current = null; setJanela(null); });
            atual.current = nova;
            setJanela(nova);
        } catch {
            // o navegador recusou: sobram o botão e a troca de aba
        }
    }, []);

    const fechar = useCallback(() => {
        ativo.current = false;
        atual.current?.close();
    }, []);

    async function alternarTela() {
        const pedido = localParticipant.setScreenShareEnabled(!compartilhando, { audio: true });
        if (!compartilhando) {
            // logo após o pedido, no mesmo clique: abrir gasta o clique, que venceria enquanto a pessoa escolhe a tela
            ativo.current = true;
            abrir();
        }
        setEscolhendo(true);
        try {
            await pedido;
        } catch (erro) {
            console.error(erro);
            if (!compartilhando) fechar();
        } finally {
            setEscolhendo(false);
        }
    }

    useEffect(() => fechar, [fechar]);

    useEffect(() => {
        if (!compartilhando) return;
        trocarDeAba(abrir);
        return () => {
            trocarDeAba(null);
            fechar();
        };
    }, [compartilhando, abrir, fechar]);

    const podeAbrir = compartilhando && !janela && "documentPictureInPicture" in window;
    return { janela, abrir: podeAbrir ? abrir : undefined, alternarTela, escolhendo };
}

export default function JanelaFlutuante({ onSair }: { onSair: () => void }) {
    const { isScreenShareEnabled: compartilhando, localParticipant } = useLocalParticipant();
    const participantes = useParticipants().filter((p) => p.name);

    return (
        <section aria-label="Chamada" className="flex h-dvh flex-col bg-fundo p-3 text-texto">
            <p className="flex items-center gap-2 text-sm font-medium">
                <span className="h-2 w-2 shrink-0 rounded-full bg-ocupado" />
                {compartilhando ? "Você está compartilhando a tela" : "Escolha o que compartilhar"}
            </p>
            <ul aria-label="Na chamada" className="flex min-h-0 flex-1 flex-wrap content-center items-center justify-center gap-3 overflow-y-auto p-2">
                {participantes.map((p) => <Participante key={p.identity} participante={p} compacto />)}
            </ul>
            <div className="flex items-center justify-center gap-2">
                <Microfone className="flex h-9 w-10 items-center justify-center rounded-lg bg-superficie transition-colors hover:bg-elevado" />
                <button type="button" disabled={!compartilhando} onClick={() => localParticipant.setScreenShareEnabled(false).catch(console.error)} className={`${botao} bg-superficie hover:bg-elevado disabled:opacity-50`}>
                    <MonitorX size={16} strokeWidth={1.5} />
                    Parar de compartilhar
                </button>
                <button type="button" onClick={onSair} aria-label="Sair da chamada" title="Sair da chamada" className={`${botao} bg-[#d22d39] text-white hover:bg-[#b42831]`}>
                    <PhoneOff size={16} strokeWidth={1.5} />
                </button>
            </div>
        </section>
    );
}
