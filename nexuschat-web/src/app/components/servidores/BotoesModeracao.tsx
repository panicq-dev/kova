"use client";

import { useState } from "react";
import { Ban, Mic, MicOff, UserX } from "lucide-react";
import { banirMembro, expulsarMembro, Membro, Servidor, silenciarMembro } from "@/services/servidorService";

const botao = "flex h-8 items-center gap-2 whitespace-nowrap rounded-md bg-superficie px-2.5 text-xs font-medium text-texto-2 transition-colors disabled:opacity-50";

export default function BotoesModeracao({ servidor, membro, onMudar }: {
    servidor: Servidor;
    membro: Membro;
    onMudar: (saiu: boolean) => void;
}) {
    const [confirmando, setConfirmando] = useState("");
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");

    const acoes = [
        { rotulo: membro.silenciado ? "Liberar voz" : "Silenciar", dica: "Vale para todos, nos canais de voz deste servidor", Icon: membro.silenciado ? Mic : MicOff, tira: false, acao: () => silenciarMembro(servidor.id, membro.id, !membro.silenciado) },
        { rotulo: "Expulsar", dica: "Sai do servidor, mas pode voltar com um convite", Icon: UserX, tira: true, acao: () => expulsarMembro(servidor.id, membro.id) },
        { rotulo: "Banir", dica: "Sai do servidor e não consegue voltar", Icon: Ban, tira: true, acao: () => banirMembro(servidor.id, membro.id) },
    ];

    async function fazer({ rotulo, tira, acao }: (typeof acoes)[number]) {
        if (tira && confirmando !== rotulo) return setConfirmando(rotulo);
        setSalvando(true);
        setErro("");
        try {
            await acao();
            onMudar(tira);
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível salvar.");
        } finally {
            setConfirmando("");
            setSalvando(false);
        }
    }

    return (
        <div role="group" aria-label={`Moderar ${membro.nome}`} className="flex flex-wrap gap-1.5">
            {acoes.map((a) => (
                <button
                    key={a.rotulo}
                    type="button"
                    title={a.dica}
                    aria-label={`${a.rotulo} ${membro.nome}`}
                    disabled={salvando}
                    onClick={() => fazer(a)}
                    onBlur={() => setConfirmando("")}
                    className={`${botao} ${confirmando === a.rotulo ? "bg-red-600! text-white!" : a.tira ? "hover:bg-red-600 hover:text-white" : "hover:bg-elevado hover:text-texto"}`}
                >
                    <a.Icon size={14} strokeWidth={1.5} />
                    {confirmando === a.rotulo ? `${a.rotulo} mesmo?` : a.rotulo}
                </button>
            ))}
            {erro && <p role="alert" className="w-full text-sm text-erro">{erro}</p>}
        </div>
    );
}
