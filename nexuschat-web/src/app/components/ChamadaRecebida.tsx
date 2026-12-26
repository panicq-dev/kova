"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Phone } from "lucide-react";
import { tocarToque } from "@/services/somService";
import Avatar from "./Avatar";

const botao = "flex h-10 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50";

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
        const limite = setTimeout(() => desistir(), 30000);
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
                className="surgir-cartao pointer-events-auto flex w-72 max-w-full flex-col items-center rounded-lg border border-linha bg-elevado p-4 pt-8 text-center shadow-[0_16px_48px_rgb(0_0_0/0.6)]"
            >
                <div role="alert" className="flex w-full flex-col items-center">
                    <div className="relative">
                        <span aria-hidden className="onda-chamada absolute inset-0 rounded-full bg-online" />
                        <div className="relative rounded-full ring-2 ring-online ring-offset-4 ring-offset-elevado"><Avatar nome={nome} tamanho={80} /></div>
                    </div>
                    <p title={nome} className="mt-5 w-full truncate text-xl font-semibold text-texto">{nome}</p>
                    <p className="mt-0.5 text-sm text-texto-2">{atendendo ? "Conectando…" : "Chamada recebida…"}</p>
                </div>
                {erro && <p role="alert" className="mt-3 text-xs text-erro">{erro}</p>}
                <div className="mt-7 flex w-full gap-2">
                    <button type="button" onClick={onRecusar} className={`${botao} bg-[#d22d39] hover:bg-[#b42831]`}>
                        <Phone size={18} fill="currentColor" strokeWidth={1} className="rotate-[135deg]" /> Recusar
                    </button>
                    <button type="button" onClick={atender} disabled={atendendo} className={`${botao} bg-[#1f8b4c] hover:bg-[#19733f]`}>
                        <Phone size={18} fill="currentColor" strokeWidth={1} /> Atender
                    </button>
                </div>
            </section>
        </div>
    );
}
