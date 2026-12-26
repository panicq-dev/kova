"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Phone } from "lucide-react";
import { tocarEmLoop } from "@/services/somService";
import Avatar from "./Avatar";

const botao = "flex h-14 w-14 items-center justify-center rounded-2xl text-white transition-opacity hover:opacity-90 disabled:opacity-50";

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
        <section aria-label="Chamada recebida" className="fixed left-1/2 top-1/2 z-50 flex w-60 -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-2xl border border-linha bg-fundo px-4 py-6 text-center shadow-2xl">
            <div role="alert" className="flex w-full flex-col items-center">
                <div className="relative">
                    <span className="absolute inset-0 animate-ping rounded-full bg-online/30 motion-reduce:animate-none" />
                    <Avatar nome={nome} tamanho={80} />
                </div>
                <p className="mt-4 w-full truncate text-lg font-medium text-texto">{nome}</p>
                <p className="text-sm text-texto-2">Chamada recebida…</p>
            </div>
            {erro && <p role="alert" className="mt-3 text-xs text-erro">{erro}</p>}
            <div className="mt-6 flex gap-4">
                <button type="button" onClick={onRecusar} aria-label="Recusar" title="Recusar" className={`${botao} bg-[#d22d39]`}>
                    <Phone size={22} fill="currentColor" strokeWidth={1} className="rotate-[135deg]" />
                </button>
                <button type="button" onClick={atender} disabled={atendendo} aria-label="Atender" title="Atender" className={`${botao} bg-online`}>
                    <Phone size={22} fill="currentColor" strokeWidth={1} />
                </button>
            </div>
        </section>
    );
}
