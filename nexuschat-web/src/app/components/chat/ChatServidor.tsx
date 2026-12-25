"use client";

import { FormEvent, ReactNode, useEffect, useRef, useState } from "react";
import { Hash, SendHorizontal } from "lucide-react";
import { chatService } from "@/services/chatGeralService";
import { chatPrivado, MensagemSalva } from "@/services/chatPrivadoService";
import { Chat, Membro } from "@/services/servidorService";
import AvisoResposta from "./AvisoResposta";
import CampoComMencoes from "./CampoComMencoes";
import ListaMensagens from "./ListaMensagens";
import { AbrirPerfil } from "../PerfilUsuario";

type Status = "conectando" | "conectado" | "offline";

export default function ChatServidor({ chat, membros, boasVindas, onAbrirPerfil }: {
    chat: Chat;
    membros: Membro[];
    boasVindas: ReactNode; // no lugar de "Nenhuma mensagem ainda"
    onAbrirPerfil: AbrirPerfil;
}) {
    const { id: chatId, nome } = chat;
    const [status, setStatus] = useState<Status>("conectando");
    const [mensagens, setMensagens] = useState<MensagemSalva[]>([]);
    const [meuNome] = useState(() => localStorage.getItem("nexus_username") ?? "");
    const [meuId] = useState(() => chatPrivado.getTokenInfo().userId);
    const [texto, setTexto] = useState("");
    const [erroEnvio, setErroEnvio] = useState("");
    const [respondendo, setRespondendo] = useState<MensagemSalva | null>(null);
    const formulario = useRef<HTMLFormElement>(null);

    function responder(mensagem: MensagemSalva) {
        setRespondendo(mensagem);
        formulario.current?.querySelector("input")?.focus();
    }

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
                    setMensagens((atuais) => atuais.some((x) => x.id === m.id) ? atuais : [...atuais, m]);
                });
                chatService.onMudar((m) => {
                    if (!cancelado) setMensagens((atuais) => atuais.map((x) => (x.id === m.id ? m : x)));
                });
                await chatService.entrar(chatId);

                const historico = await chatService.getHistorico(chatId);
                if (cancelado) return;
                const ids = new Set(historico.map((m) => m.id));
                setMensagens((aoVivo) => [...historico, ...aoVivo.filter((m) => !ids.has(m.id))]);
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
            await chatService.sendMessage(chatId, texto.trim(), respondendo?.id);
            setRespondendo(null);
            setTexto("");
        } catch {
            setErroEnvio("Falha ao enviar a mensagem.");
        }
    }

    return (
        <div className="flex h-full flex-col bg-fundo">
            <header className="flex h-12 shrink-0 items-center gap-2 border-b border-linha px-4">
                <Hash size={18} strokeWidth={1.5} className="text-texto-3" />
                <span className="text-sm font-medium">{nome}</span>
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
                    {status === "conectado" && mensagens.length === 0 && (boasVindas ||
                        <p className="mt-1 px-4 text-sm text-texto-3">Nenhuma mensagem ainda</p>
                    )}
                    <ListaMensagens mensagens={mensagens} membros={membros} meuNome={meuNome} meuId={meuId} onReagir={chatService.reagir} onEditar={chatService.editar} onResponder={responder} onAbrirPerfil={onAbrirPerfil} />
                </div>
            </div>

            <form ref={formulario} className="shrink-0 px-4 pb-6" onSubmit={enviar}>
                {respondendo && <AvisoResposta mensagem={respondendo} onCancelar={() => setRespondendo(null)} />}
                {erroEnvio && <p role="alert" className="mb-2 text-sm text-erro">{erroEnvio}</p>}
                <div className="flex h-12 items-center rounded-lg border border-linha bg-superficie px-3 transition-colors focus-within:border-destaque">
                    <CampoComMencoes
                        texto={texto}
                        onMudar={setTexto}
                        membros={membros}
                        placeholder={`Conversar em #${nome}`}
                        disabled={status !== "conectado"}
                    />
                    <button
                        type="submit"
                        aria-label="Enviar"
                        title="Enviar"
                        disabled={status !== "conectado" || !texto.trim()}
                        className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-destaque-texto transition-colors hover:bg-elevado disabled:text-texto-3 disabled:hover:bg-transparent"
                    >
                        <SendHorizontal size={18} strokeWidth={1.5} />
                    </button>
                </div>
            </form>
        </div>
    );
}
