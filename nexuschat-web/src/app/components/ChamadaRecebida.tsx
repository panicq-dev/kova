"use client";

import { CSSProperties, useContext, useEffect, useEffectEvent, useState } from "react";
import { Phone } from "lucide-react";
import { tocarEmLoop } from "@/services/somService";
import Avatar, { corDoNome, Visuais } from "./Avatar";

const botao = "flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg transition group-hover:scale-105 group-hover:brightness-110 group-active:scale-95 motion-reduce:transform-none";

export default function ChamadaRecebida({ nome, som, onAtender, onRecusar }: {
    nome: string;
    som: boolean;
    onAtender: () => Promise<void>;
    onRecusar: () => void;
}) {
    const visual = useContext(Visuais).get(nome);
    const cor = visual?.cor ?? corDoNome(nome);
    const [atendendo, setAtendendo] = useState(false);
    const [erro, setErro] = useState("");
    const desistir = useEffectEvent(onRecusar);

    useEffect(() => {
        const limite = setTimeout(() => desistir(), 30000);
        return () => clearTimeout(limite);
    }, []);

    useEffect(() => {
        if (!som) return;
        return tocarEmLoop("recebendo");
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
        <div className="surgir-fundo fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <section
                aria-label="Chamada recebida"
                style={{ "--cor-servidor": cor, "--cor-2": visual?.corSecundaria ?? cor } as CSSProperties}
                className="cartao-chamada surgir-cartao flex w-80 max-w-full flex-col items-center rounded-3xl border border-linha px-6 pb-7 pt-12 text-center shadow-2xl"
            >
                <div role="alert" className="flex w-full flex-col items-center">
                    <div className="relative">
                        {[0, 1].map((onda) => (
                            <span key={onda} aria-hidden className="onda-chamada absolute inset-0 rounded-full" style={{ backgroundColor: cor, animationDelay: `${onda}s` }} />
                        ))}
                        <Avatar nome={nome} tamanho={112} />
                    </div>
                    <p title={nome} className="mt-7 w-full truncate font-titulo text-2xl font-medium text-texto">{nome}</p>
                    <p className="mt-1 text-sm text-texto-2">{atendendo ? "Conectando…" : "está te ligando"}</p>
                </div>
                {erro && <p role="alert" className="mt-3 text-xs text-erro">{erro}</p>}
                <div className="mt-10 flex w-full justify-around">
                    <button type="button" onClick={onRecusar} className="group flex flex-col items-center gap-2 text-xs text-texto-2">
                        <span className={`${botao} bg-[#d22d39]`}><Phone size={26} fill="currentColor" strokeWidth={1} className="rotate-[135deg]" /></span>
                        Recusar
                    </button>
                    <button type="button" onClick={atender} disabled={atendendo} className="group flex flex-col items-center gap-2 text-xs text-texto-2 disabled:opacity-50">
                        <span className={`${botao} bg-online`}><Phone size={26} fill="currentColor" strokeWidth={1} className={atendendo ? "" : "telefone-tocando"} /></span>
                        Atender
                    </button>
                </div>
            </section>
        </div>
    );
}
