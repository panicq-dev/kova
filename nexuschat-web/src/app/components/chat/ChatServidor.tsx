"use client";

import { FormEvent, useEffect, useState } from "react";
import { Hash } from "lucide-react";
import { chatService } from "@/services/chatGeralService";
import { Chat } from "@/services/servidorService";
import ListaMensagens, { Mensagem, paraTela } from "./ListaMensagens";

type Status = "conectando" | "conectado" | "offline";

const STATUS = {
    conectando: { texto: "Conectando…", ponto: "bg-texto-3" },
    conectado: { texto: "Conectado", ponto: "bg-online" },
    offline: { texto: "Offline", ponto: "bg-erro" },
};

export default function ChatServidor({ chat }: { chat: Chat }) {
    const { id: chatId, nome } = chat;
    const [status, setStatus] = useState<Status>("conectando");
    const [mensagens, setMensagens] = useState<Mensagem[]>([]);
    const [texto, setTexto] = useState("");
    const [erroEnvio, setErroEnvio] = useState("");

    useEffect(() => {
        let cancelado = false;
        const atualizar = (novo: Status) => {
            if (!cancelado) setStatus(novo);
        };

        // Roda ao conectar e ao reconectar, para buscar o que chegou enquanto estava sem conexão.
        const abrirChat = async () => {
            if (cancelado) return;
            try {
                chatService.onMessage((m) => {
                    if (cancelado) return;
                    setMensagens((atuais) => atuais.some((x) => x.id === m.id) ? atuais : [...atuais, paraTela(m)]);
                });
                await chatService.entrar(chatId);

                const historico = await chatService.getHistorico(chatId);
                if (cancelado) return;
                const ids = new Set(historico.map((m) => m.id));
                setMensagens((aoVivo) => [...historico.map(paraTela), ...aoVivo.filter((m) => !ids.has(m.id))]);
                atualizar("conectado");
            } catch {
                atualizar("offline");
            }
        };

        chatService
            .connect(`${process.env.NEXT_PUBLIC_API_URL}/chat`, atualizar, abrirChat)
            .then(abrirChat)
            .catch(() => atualizar("offline"));

        return () => {
            cancelado = true;
            chatService.disconnect();
        };
    }, [chatId]);

    async function enviar(e: FormEvent) {
        e.preventDefault();
        if (status !== "conectado" || !texto.trim()) return;

        setErroEnvio("");
        try {
            await chatService.sendMessage(chatId, texto.trim());
            setTexto("");
        } catch {
            setErroEnvio("Falha ao enviar a mensagem.");
        }
    }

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

            {/* flex-col-reverse: o chat abre e se mantém na mensagem mais nova. */}
            <div className="flex flex-1 flex-col-reverse overflow-y-auto">
                <div className="py-4">
                    <h2 className="px-4 font-titulo text-2xl font-medium">#{nome}</h2>
                    {status === "conectado" && mensagens.length === 0 && (
                        <p className="mt-1 px-4 text-sm text-texto-3">Nenhuma mensagem ainda</p>
                    )}
                    <ListaMensagens mensagens={mensagens} />
                </div>
            </div>

            <form className="shrink-0 px-4 pb-6" onSubmit={enviar}>
                {erroEnvio && <p role="alert" className="mb-2 text-sm text-erro">{erroEnvio}</p>}
                <div className="flex h-12 items-center rounded-lg border border-linha bg-superficie px-3 transition-colors focus-within:border-destaque">
                    <input
                        type="text"
                        value={texto}
                        onChange={(e) => setTexto(e.target.value)}
                        maxLength={2000}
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
