"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { chatService } from "@/services/chatIndividualService";
import { UsuarioResponse } from "@/types/usuario";

interface Mensagem {
    remetenteId: string;
    usuario: string;
    texto: string;
    hora: string;
}

interface ChatPrivadoProps {
    amigo: UsuarioResponse; // { id, nomeDeUsuario } do amigo selecionado
}

export default function ChatPrivado({ amigo }: ChatPrivadoProps) {
    const [mensagens, setMensagens] = useState<Mensagem[]>([]);
    const [texto, setTexto] = useState("");
    const [meuId, setMeuId] = useState<string>("");
    const [usuarioAtual, setUsuarioAtual] = useState<string>("");
    const [conectado, setConectado] = useState(false);
    const [conectando, setConectando] = useState(true);
    const [erroConexao, setErroConexao] = useState("");
    const [enviando, setEnviando] = useState(false);

    const fimMensagensRef = useRef<HTMLDivElement | null>(null);

    // 1. Conecta ao SignalR uma única vez ao montar
    useEffect(() => {
        const username = localStorage.getItem("nexus_username") || "Usuário";
        const userId = localStorage.getItem("nexus_user_id") || "";
        const token = localStorage.getItem("token") || "";

        setUsuarioAtual(username);
        setMeuId(userId);

        const iniciarChat = async () => {
            setConectando(true);
            setErroConexao("");

            try {
                await chatService.connect("https://localhost:5000/chat", token);
                setConectado(true);
            } catch {
                setConectado(false);
                setErroConexao("Não foi possível conectar ao chat. Verifique se o servidor está ativo.");
            } finally {
                setConectando(false);
            }
        };

        iniciarChat();

        return () => {
            chatService.disconnect();
        };
    }, []);

    // atualiza o ouvinte
    useEffect(() => {
        setMensagens([]);

        chatService.onMessage((remetenteId: string, usuario: string, textoRecebido: string) => {
            // apenas msg dessa conversa
            const ehDestaConversa =
                remetenteId === amigo.id || (meuId && remetenteId === meuId);

            if (!ehDestaConversa) return;

            const horaAtual = new Date().toLocaleTimeString("pt-BR", {
                hour: "2-digit",
                minute: "2-digit",
            });

            setMensagens((prev) => [
                ...prev,
                { remetenteId, usuario, texto: textoRecebido, hora: horaAtual },
            ]);
        });
    }, [amigo.id, meuId]);

    // rola para ultima msg
    useEffect(() => {
        fimMensagensRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [mensagens]);

    async function handleEnviarMensagem(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!texto.trim() || !conectado || enviando) return;

        setEnviando(true);
        try {
            await chatService.sendMessage(amigo.id, texto.trim());
            setTexto("");
        } catch {
            setErroConexao("Falha ao enviar a mensagem.");
        } finally {
            setEnviando(false);
        }
    }

    return (
        <section className="flex h-[600px] w-full max-w-2xl flex-col rounded-2xl border border-white/[0.08] bg-[#1d1929] p-5 sm:p-6 shadow-xl">
            {/* Header com dados do amigo */}
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-4">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8b6cf0] to-[#5a3ab8] text-sm font-bold text-white shadow-md">
                        {amigo.nomeDeUsuario.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-[#ece9f5]">
                            {amigo.nomeDeUsuario}
                        </h2>
                        <p className="text-xs text-[#9891a9]">
                            Mensagem direta • NexusChat
                        </p>
                    </div>
                </div>

                {/* Status de Conexão */}
                {conectando ? (
                    <div className="flex shrink-0 items-center gap-2 rounded-lg border border-white/[0.08] bg-[#15121f] px-3 py-1.5 text-xs text-[#9891a9]">
                        <span className="h-3 w-3 animate-spin rounded-full border-2 border-[#8b6cf0]/30 border-t-[#8b6cf0]" />
                        <span>Conectando...</span>
                    </div>
                ) : conectado ? (
                    <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
                        <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        <span>Conectado</span>
                    </div>
                ) : (
                    <div className="flex shrink-0 items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-400/[0.08] px-3 py-1.5 text-xs font-medium text-[#f0838f]">
                        <span className="h-2 w-2 rounded-full bg-red-400" />
                        <span>Offline</span>
                    </div>
                )}
            </div>

            {/* Alerta de erro */}
            {erroConexao && (
                <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-400/[0.08] px-3.5 py-2.5 text-xs text-[#f0838f]">
                    <svg className="h-4 w-4 shrink-0 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>{erroConexao}</span>
                </div>
            )}

            {/* Área de mensagens */}
            <div className="my-4 flex-1 space-y-3 overflow-y-auto rounded-xl border border-white/[0.07] bg-[#15121f] p-4">
                {mensagens.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                        <p className="text-sm text-[#817990]">
                            Nenhuma mensagem com {amigo.nomeDeUsuario} ainda.
                        </p>
                        <p className="mt-1 text-xs text-[#706980]">
                            Envie um oi para iniciar a conversa privada.
                        </p>
                    </div>
                ) : (
                    mensagens.map((msg, index) => {
                        const ehProprioUsuario =
                            (meuId && msg.remetenteId === meuId) ||
                            (usuarioAtual && msg.usuario.toLowerCase() === usuarioAtual.toLowerCase());

                        return (
                            <div
                                key={index}
                                className="flex items-start gap-3 rounded-xl border border-white/[0.05] bg-[#1d1929]/70 p-3 transition hover:border-white/[0.1]"
                            >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8b6cf0] to-[#5a3ab8] text-xs font-bold text-white shadow-md">
                                    {msg.usuario.charAt(0).toUpperCase()}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-[#ece9f5]">
                      {msg.usuario}
                    </span>

                                        {ehProprioUsuario && (
                                            <span className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-[#b4aecb]">
                        Você
                      </span>
                                        )}

                                        <span className="text-[11px] text-[#706980]">
                      {msg.hora}
                    </span>
                                    </div>

                                    <p className="mt-1 break-words text-sm leading-relaxed text-[#d8d2e5]">
                                        {msg.texto}
                                    </p>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={fimMensagensRef} />
            </div>

            {/* Formulário de envio */}
            <form onSubmit={handleEnviarMensagem} className="flex flex-col gap-3 sm:flex-row">
                <input
                    type="text"
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    placeholder={
                        conectado
                            ? `Conversar com ${amigo.nomeDeUsuario}...`
                            : "Aguardando conexão com o servidor..."
                    }
                    disabled={!conectado}
                    autoComplete="off"
                    className="h-11 min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-[#15121f] px-4 text-sm text-[#ece9f5] outline-none transition placeholder:text-[#706980] focus:border-[#8b6cf0] focus:ring-2 focus:ring-[#8b6cf0]/20 disabled:cursor-not-allowed disabled:opacity-50"
                />

                <button
                    type="submit"
                    disabled={!conectado || enviando || !texto.trim()}
                    className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#8b6cf0] px-6 text-sm font-semibold text-white transition hover:bg-[#7a5bdc] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {enviando ? (
                        <>
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                            <span>Enviando...</span>
                        </>
                    ) : (
                        <>
                            <span>Enviar</span>
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                            </svg>
                        </>
                    )}
                </button>
            </form>
        </section>
    );
}