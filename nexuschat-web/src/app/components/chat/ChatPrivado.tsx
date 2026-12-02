"use client";

import { FormEvent, useEffect, useState } from "react";
import { chatPrivado } from "@/services/chatPrivadoService";
import {
    AtSign,
    Phone,
    Video,
    Pin,
    Search,
    Inbox,
    SmilePlus,
    Gift,
    ImagePlus,
    Plus,
    Sticker,
} from "lucide-react";

// ─── Tipos ───────────────────────────────────────────────────────────────────

export interface Mensagem {
    id: string;
    remetenteId: string;
    remetenteNome: string;
    texto: string;
    hora: string;
}

export interface ChatPrivadoProps {
    amigo: { id: string; nomeDeUsuario: string };
}

// ─── Componente ───────────────────────────────────────────────────────────────

export default function ChatPrivado({ amigo }: ChatPrivadoProps) {

    const tokenInfo = chatPrivado.getTokenInfo();

    const [texto, setTexto] = useState("");
    const [mensagens, setMensagens] = useState<Mensagem[]>([]);
    const [conectando, setConectando] = useState(false);
    const [conectado, setConectado] = useState(false);
    const [erroConexao, setErroConexao] = useState("");

    useEffect(() => {
        let cancelado = false;

        setMensagens([]);
        setConectado(false);
        setErroConexao("");

        const iniciarChat = async () => {
            setConectando(true);

            try {
                await chatPrivado.connect("https://localhost:7117/chat");

                if (cancelado) return;

                setConectado(true);
                setConectando(false);

                chatPrivado.onMessage((remetenteId, remetenteNome, mensagem) => {
                    if (cancelado) return;
                    if (remetenteId !== amigo.id && remetenteId !== tokenInfo.userId) return;

                    const horaAtual = new Date().toLocaleTimeString("pt-BR", {
                        hour: "2-digit",
                        minute: "2-digit",
                    });

                    setMensagens((prev) => [
                        ...prev,
                        {
                            id: crypto.randomUUID(),
                            remetenteId,
                            remetenteNome,
                            texto: mensagem,
                            hora: horaAtual,
                        },
                    ]);
                });

            } catch {
                if (cancelado) return;
                setConectado(false);
                setConectando(false);
                setErroConexao("Não foi possível conectar ao servidor.");
            }
        };

        iniciarChat();

        return () => {
            cancelado = true;
            chatPrivado.disconnect();
        };
    }, [amigo.id]);

    const handleEnviarMensagem = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!conectado || !texto.trim()) return;

        try {
            await chatPrivado.sendMessage(amigo.id, texto.trim());
            setTexto("");
        } catch {
            setErroConexao("Falha ao enviar a mensagem.");
        }
    };

    function iniciaGrupo(index: number): boolean {
        if (index === 0) return true;
        return mensagens[index].remetenteId !== mensagens[index - 1].remetenteId;
    }

    return (
        <div className="flex h-full flex-col bg-[#0f0d17]">

            {/* ── Header ── */}
            <header className="flex h-12 shrink-0 items-center justify-between border-b border-white/[0.06] px-4 shadow-sm">
                <div className="flex items-center gap-2">
                    <AtSign size={18} className="text-[#6b6480]" />
                    <span className="text-sm font-semibold text-[#e2dff0]">
                        {amigo.nomeDeUsuario}
                    </span>
                </div>

                <div className="flex items-center gap-1">
                    {[Phone, Video, Pin, Search, Inbox].map((Icon, i) => (
                        <button
                            key={i}
                            type="button"
                            className="flex h-8 w-8 items-center justify-center rounded text-[#6b6480] transition hover:bg-white/[0.06] hover:text-[#c4bedd]"
                        >
                            <Icon size={18} />
                        </button>
                    ))}
                </div>
            </header>

            {/* ── Área de mensagens ── */}
            <div className="flex-1 overflow-y-auto px-0 py-4">

                <div className="mb-6 px-4">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#7c5cbf] to-[#3b1f7a] text-2xl font-bold text-white shadow-lg">
                        {amigo.nomeDeUsuario.charAt(0).toUpperCase()}
                    </div>
                    <h2 className="text-2xl font-bold text-[#e2dff0]">
                        {amigo.nomeDeUsuario}
                    </h2>
                </div>

                {/* Erro de conexão */}
                {erroConexao && (
                    <p className="mb-4 px-4 text-xs text-red-400">{erroConexao}</p>
                )}

                <div className="flex flex-col">
                    {mensagens.length === 0 && !conectando && (
                        <p className="px-4 text-sm text-[#4a4460]">
                            Nenhuma mensagem ainda. Diga oi!
                        </p>
                    )}

                    {mensagens.map((msg, index) => {
                        const ehMeu = msg.remetenteId === tokenInfo.userId;
                        const grupo = iniciaGrupo(index);

                        return (
                            <div
                                key={msg.id}
                                className={`group relative flex px-4 py-0.5 transition hover:bg-white/[0.03] ${
                                    grupo ? "mt-4" : ""
                                }`}
                            >
                                <div className="mr-4 w-10 shrink-0">
                                    {grupo ? (
                                        <div
                                            className={`mt-0.5 flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white shadow ${
                                                ehMeu
                                                    ? "bg-gradient-to-br from-[#5a4a9b] to-[#2e1f63]"
                                                    : "bg-gradient-to-br from-[#7c5cbf] to-[#3b1f7a]"
                                            }`}
                                        >
                                            {msg.remetenteNome.charAt(0).toUpperCase()}
                                        </div>
                                    ) : (
                                        <span className="flex h-5 items-center justify-end text-[10px] text-[#4a4460] opacity-0 transition group-hover:opacity-100">
                                            {msg.hora}
                                        </span>
                                    )}
                                </div>

                                <div className="min-w-0 flex-1">
                                    {grupo && (
                                        <div className="mb-0.5 flex items-baseline gap-2">
                                            <span
                                                className={`text-sm font-semibold ${
                                                    ehMeu ? "text-[#b4a9e0]" : "text-[#c8bef0]"
                                                }`}
                                            >
                                                {msg.remetenteNome}
                                            </span>
                                            <span className="text-[11px] text-[#4a4460]">
                                                {msg.hora}
                                            </span>
                                        </div>
                                    )}
                                    <p className="text-sm leading-relaxed text-[#c4bedd]">
                                        {msg.texto}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ── Input ── */}
            <div className="shrink-0 px-4 pb-6">
                <form onSubmit={handleEnviarMensagem}>
                    <div className="flex items-center gap-2 rounded-lg bg-[#1a1626] px-2">
                        <button
                            type="button"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded text-[#6b6480] transition hover:text-[#9d87d4]"
                        >
                            <Plus size={20} />
                        </button>

                        <input
                            type="text"
                            value={texto}
                            onChange={(e) => setTexto(e.target.value)}
                            placeholder={
                                conectando
                                    ? "Conectando..."
                                    : `Conversar com @${amigo.nomeDeUsuario}`
                            }
                            disabled={!conectado}
                            autoComplete="off"
                            className="flex-1 bg-transparent py-2.5 text-sm text-[#e2dff0] outline-none placeholder:text-[#4a4460] disabled:cursor-not-allowed disabled:opacity-50"
                        />

                        <div className="flex items-center gap-1">
                            {[Gift, ImagePlus, Sticker, SmilePlus].map((Icon, i) => (
                                <button
                                    key={i}
                                    type="button"
                                    className="flex h-8 w-8 items-center justify-center rounded text-[#6b6480] transition hover:text-[#9d87d4]"
                                >
                                    <Icon size={18} />
                                </button>
                            ))}
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
