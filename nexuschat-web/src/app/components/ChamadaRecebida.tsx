"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Phone } from "lucide-react";
import { tocarToque } from "@/services/somService";
import Avatar from "./Avatar";
import Capa, { ESTAMPAS } from "./Capa";

const DURACAO = 30000;
const AURORA = ESTAMPAS.findIndex((e) => e.nome === "Aurora");
const botao = "flex h-10 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-medium transition active:scale-95 motion-reduce:transform-none disabled:opacity-50";

export default function ChamadaRecebida({ nome, som, onAtender, onRecusar }: {
    nome: string;
    som: boolean;
    onAtender: () => Promise<void>;
    onRecusar: () => void;
}) {
    const [atendendo, setAtendendo] = useState(false);
    const [erro, setErro] = useState("");
    const desistir = useEffectEvent(onRecusar);

    useEffect(() => {
        const limite = setTimeout(() => desistir(), DURACAO);
        return () => clearTimeout(limite);
    }, []);

    useEffect(() => {
        if (!som) return;
        return tocarToque();
    }, [som]);

    async function atender() {
        setAtendendo(true);
        try {
            await onAtender();
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível atender.");
            setAtendendo(false);
        }
    }

    return (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
            <section
                aria-label="Chamada recebida"
                className="surgir-cartao pointer-events-auto w-72 max-w-full overflow-hidden rounded-2xl border border-linha bg-painel text-center shadow-[0_16px_48px_rgb(0_0_0/0.6)]"
            >
                <Capa cor="var(--color-destaque)" corSecundaria="var(--color-destaque-hover)" estampa={AURORA} className="h-24" />
                <div className="flex flex-col items-center px-4 pb-4">
                    <div role="alert" className="flex w-full flex-col items-center">
                        <div className="relative -mt-12 rounded-full bg-painel p-2">
                            {[0, 1].map((onda) => (
                                <span key={onda} aria-hidden className="onda-chamada absolute inset-0 rounded-full bg-destaque" style={{ animationDelay: `${onda}s` }} />
                            ))}
                            <div className="relative rounded-full bg-painel p-1.5">
                                <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 -rotate-90 fill-none stroke-destaque-texto">
                                    <circle cx="50" cy="50" r="48" pathLength={1} strokeWidth="3" strokeLinecap="round" strokeDasharray="1" className="tempo-chamada" style={{ animationDuration: `${DURACAO}ms` }} />
                                </svg>
                                <Avatar nome={nome} tamanho={84} />
                            </div>
                        </div>
                        <p title={nome} className="mt-2 w-full truncate font-titulo text-xl font-medium text-texto">{nome}</p>
                        <p className="mt-1 flex items-center gap-2 text-sm text-destaque-texto">
                            <span aria-hidden className="flex h-3 items-center gap-0.5">
                                {[0, 0.3, 0.15, 0.45].map((atraso) => (
                                    <span key={atraso} className="barra-som h-full w-0.5 rounded-full bg-current" style={{ animationDelay: `-${atraso}s` }} />
                                ))}
                            </span>
                            {atendendo ? "Conectando…" : "está te ligando"}
                        </p>
                    </div>
                    {erro && <p role="alert" className="mt-3 text-xs text-erro">{erro}</p>}
                    <div className="mt-6 flex w-full gap-2">
                        <button type="button" onClick={onRecusar} className={`${botao} bg-elevado text-erro hover:bg-erro/20`}>
                            <Phone size={18} fill="currentColor" strokeWidth={1} className="rotate-[135deg]" /> Recusar
                        </button>
                        <button type="button" onClick={atender} disabled={atendendo} className={`${botao} bg-destaque text-white hover:bg-destaque-hover`}>
                            <Phone size={18} fill="currentColor" strokeWidth={1} className={atendendo ? "" : "telefone-tocando"} /> Atender
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
}
