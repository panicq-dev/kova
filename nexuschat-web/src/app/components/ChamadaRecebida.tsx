"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { createPortal } from "react-dom";
import { Phone } from "lucide-react";
import { tocarToque } from "@/services/somService";
import Avatar from "./Avatar";

const DURACAO = 30000;
const botao = "flex items-center justify-center gap-2 text-sm font-medium text-white transition active:scale-95 motion-reduce:transform-none disabled:opacity-50";
const atenderCor = "bg-destaque hover:bg-destaque-hover";
const recusarCor = "bg-[#d22d39] hover:bg-[#b42831]";

export default function ChamadaRecebida({ nome, som, palco, onAtender, onRecusar }: {
    nome: string;
    som: boolean;
    palco: HTMLElement | null;
    onAtender: () => Promise<void>;
    onRecusar: () => void;
}) {
    const [inicio] = useState(() => performance.now());
    const [aberta, setAberta] = useState(false);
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

    const telefone = <Phone size={18} fill="currentColor" strokeWidth={1} className={atendendo ? "" : "telefone-tocando"} />;
    const desligar = <Phone size={18} fill="currentColor" strokeWidth={1} className="rotate-[135deg]" />;

    if (palco) return createPortal(
        <section aria-label="Chamada recebida" className="flex flex-col items-center gap-3 bg-black px-4 pb-4 pt-6">
            <div className="flex items-center gap-4">
                <AvatarTocando nome={nome} tamanho={80} inicio={inicio} />
                <div aria-hidden className="opacity-40"><Avatar nome={localStorage.getItem("nexus_username") || "Você"} tamanho={80} /></div>
            </div>
            <p role="alert" className="flex max-w-full items-center gap-2 text-sm text-texto-2">
                <span className="truncate"><span className="font-medium text-texto">{nome}</span> {atendendo ? "— conectando…" : "está te ligando"}</span>
                <BarrasDeSom />
            </p>
            {erro && <p role="alert" className="text-xs text-erro">{erro}</p>}
            <div className="flex gap-3">
                <button type="button" onClick={atender} disabled={atendendo} className={`${botao} ${atenderCor} h-12 rounded-xl px-6`}>{telefone} Entrar na chamada</button>
                <button type="button" onClick={onRecusar} aria-label="Recusar" title="Recusar" className={`${botao} ${recusarCor} h-12 w-16 rounded-xl`}>{desligar}</button>
            </div>
        </section>,
        palco,
    );

    const mostrar = aberta || atendendo || !!erro;
    return (
        <section
            aria-label="Chamada recebida"
            onMouseEnter={() => setAberta(true)}
            onMouseLeave={() => setAberta(false)}
            onFocus={() => setAberta(true)}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setAberta(false); }}
            className={`surgir-cartao fixed bottom-24 right-6 z-50 flex max-w-[calc(100vw-48px)] items-center rounded-full border p-1.5 transition-colors duration-200 ${mostrar ? "border-linha bg-painel shadow-[0_12px_40px_rgb(0_0_0/0.6)]" : "border-transparent"}`}
        >
            <span role="alert" className="sr-only">{nome} está te ligando</span>
            <div inert={!mostrar} className={`overflow-hidden transition-[max-width,opacity] duration-200 motion-reduce:transition-none ${mostrar ? "max-w-64" : "max-w-0 opacity-0"}`}>
                <div className="flex w-max items-center gap-2">
                    <div className="max-w-36 pl-4 pr-2">
                        <p title={nome} className="truncate text-sm font-medium text-texto">{nome}</p>
                        {erro
                            ? <p role="alert" className="text-xs text-erro">{erro}</p>
                            : <p className="whitespace-nowrap text-xs text-destaque-texto">{atendendo ? "Conectando…" : "está te ligando"}</p>}
                    </div>
                    <button type="button" onClick={onRecusar} aria-label="Recusar" title="Recusar" className={`${botao} ${recusarCor} h-10 w-10 shrink-0 rounded-full`}>{desligar}</button>
                    <button type="button" onClick={atender} disabled={atendendo} aria-label="Atender" title="Atender" className={`${botao} ${atenderCor} mr-3 h-10 w-10 shrink-0 rounded-full`}>{telefone}</button>
                </div>
            </div>
            <button type="button" onClick={() => setAberta(true)} aria-expanded={mostrar} aria-label={`${nome} está te ligando`} className="relative shrink-0 rounded-full">
                <AvatarTocando nome={nome} tamanho={56} inicio={inicio} />
                <span aria-hidden className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-fundo bg-destaque text-white">
                    <Phone size={11} fill="currentColor" strokeWidth={1} className="telefone-tocando" />
                </span>
            </button>
        </section>
    );
}

function AvatarTocando({ nome, tamanho, inicio }: { nome: string; tamanho: number; inicio: number }) {
    // ao trocar de formato no meio do toque, o anel continua de onde estava
    const [passado] = useState(() => performance.now() - inicio);
    return (
        <div className="relative rounded-full">
            {[0, 1].map((onda) => (
                <span key={onda} aria-hidden className="onda-chamada absolute inset-0 rounded-full bg-destaque" style={{ animationDelay: `${onda}s` }} />
            ))}
            <div className="relative rounded-full bg-fundo p-1.5">
                <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 -rotate-90 fill-none stroke-destaque-texto">
                    <circle cx="50" cy="50" r="48" pathLength={1} strokeWidth="3" strokeLinecap="round" strokeDasharray="1" className="tempo-chamada" style={{ animationDuration: `${DURACAO}ms`, animationDelay: `-${passado}ms` }} />
                </svg>
                <Avatar nome={nome} tamanho={tamanho} />
            </div>
        </div>
    );
}

function BarrasDeSom() {
    return (
        <span aria-hidden className="flex h-3 shrink-0 items-center gap-0.5 text-destaque-texto">
            {[0, 0.3, 0.15, 0.45].map((atraso) => (
                <span key={atraso} className="barra-som h-full w-0.5 rounded-full bg-current" style={{ animationDelay: `-${atraso}s` }} />
            ))}
        </span>
    );
}
