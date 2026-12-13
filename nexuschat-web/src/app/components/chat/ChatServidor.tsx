"use client";

import { useEffect, useState } from "react";
import { Hash } from "lucide-react";
import { chatService } from "@/services/chatGeralService";

type Status = "conectando" | "conectado" | "offline";

const STATUS = {
    conectando: { texto: "Conectando…", ponto: "bg-texto-3" },
    conectado: { texto: "Conectado", ponto: "bg-online" },
    offline: { texto: "Offline", ponto: "bg-erro" },
};

export default function ChatServidor({ nome }: { nome: string }) {
    const [status, setStatus] = useState<Status>("conectando");

    useEffect(() => {
        let cancelado = false;
        const atualizar = (novo: Status) => {
            if (!cancelado) setStatus(novo);
        };

        chatService
            .connect(`${process.env.NEXT_PUBLIC_API_URL}/chat`, atualizar)
            .then(() => atualizar("conectado"))
            .catch(() => atualizar("offline"));

        return () => {
            cancelado = true;
            chatService.disconnect();
        };
    }, []);

    return (
        <div className="flex h-full flex-col bg-fundo">
            <header className="flex h-12 shrink-0 items-center justify-between border-b border-linha px-4">
                <div className="flex items-center gap-2">
                    <Hash size={18} strokeWidth={1.5} className="text-texto-3" />
                    <span className="text-sm font-medium">{nome}</span>
                </div>
                <p role="status" className="flex items-center gap-2 text-xs text-texto-3">
                    <span className={`h-2 w-2 rounded-full ${STATUS[status].ponto}`} />
                    {STATUS[status].texto}
                </p>
            </header>

            {status === "offline" && (
                <p role="alert" className="mx-4 mt-4 rounded-lg border border-erro/30 bg-erro/10 px-3 py-2 text-sm text-erro">
                    Não foi possível conectar ao chat. Verifique se o servidor está ativo.
                </p>
            )}

            <div className="flex flex-1 flex-col justify-end overflow-y-auto px-4 py-4">
                <h2 className="font-titulo text-2xl font-medium">#{nome}</h2>
                <p className="mt-1 text-sm text-texto-3">Nenhuma mensagem ainda</p>
            </div>

            {/* Envio ainda não ligado: por enquanto a tela só conecta. */}
            <form className="shrink-0 px-4 pb-6" onSubmit={(e) => e.preventDefault()}>
                <div className="flex h-12 items-center rounded-lg border border-linha bg-superficie px-3 transition-colors focus-within:border-destaque">
                    <input
                        type="text"
                        aria-label="Mensagem"
                        placeholder={`Conversar em #${nome}`}
                        disabled={status !== "conectado"}
                        autoComplete="off"
                        className="min-w-0 flex-1 bg-transparent text-sm text-texto outline-none placeholder:text-texto-3 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                </div>
            </form>
        </div>
    );
}
