"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Phone, PhoneOff } from "lucide-react";
import Avatar from "./Avatar";

const botao = "flex h-10 flex-1 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50";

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
        const audio = new AudioContext();
        const tocar = () => {
            const tom = audio.createOscillator();
            const volume = audio.createGain();
            volume.gain.value = 0.1;
            tom.frequency.value = 520;
            tom.connect(volume).connect(audio.destination);
            tom.start();
            tom.stop(audio.currentTime + 0.4);
        };
        tocar();
        const intervalo = setInterval(tocar, 1500);
        return () => { clearInterval(intervalo); audio.close(); };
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
        <section aria-label="Chamada recebida" className="fixed right-4 top-4 z-50 w-72 rounded-2xl border border-linha bg-painel p-4 shadow-xl">
            <div role="alert" className="flex items-center gap-3">
                <Avatar nome={nome} tamanho={40} />
                <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-texto">{nome}</p>
                    <p className="text-xs text-texto-3">está ligando para você</p>
                </div>
            </div>
            {erro && <p role="alert" className="mt-3 text-xs text-erro">{erro}</p>}
            <div className="mt-4 flex gap-2">
                <button type="button" onClick={onRecusar} className={`${botao} bg-elevado text-erro`}>
                    <PhoneOff size={16} strokeWidth={1.5} /> Recusar
                </button>
                <button type="button" onClick={atender} disabled={atendendo} className={`${botao} bg-online text-fundo`}>
                    <Phone size={16} strokeWidth={1.5} /> Atender
                </button>
            </div>
        </section>
    );
}
