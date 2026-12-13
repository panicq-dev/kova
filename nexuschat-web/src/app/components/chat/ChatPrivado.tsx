"use client";

import { FormEvent, useEffect, useState } from "react";
import { chatPrivado, MensagemSalva } from "@/services/chatPrivadoService";
import Avatar, { corDoNome } from "../Avatar";
import {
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

function paraTela(m: MensagemSalva): Mensagem {
    return {
        id: m.id,
        remetenteId: m.remetenteId,
        remetenteNome: m.remetenteNome,
        texto: m.texto,
        hora: new Date(m.enviadaEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };
}

export interface ChatPrivadoProps {
    amigo: { id: string; nomeDeUsuario: string };
}

// ─── Componente ───────────────────────────────────────────────────────────────

export default function ChatPrivado({ amigo }: ChatPrivadoProps) {

    const [texto, setTexto] = useState("");
    const [mensagens, setMensagens] = useState<Mensagem[]>([]);
    const [conectando, setConectando] = useState(false);
    const [conectado, setConectado] = useState(false);
    const [erroConexao, setErroConexao] = useState("");

    useEffect(() => {
        let cancelado = false;
        let meuId: string;
        try {
            meuId = chatPrivado.getTokenInfo().userId;
        } catch {
            return;
        }

        setMensagens([]);
        setConectado(false);
        setErroConexao("");

        const iniciarChat = async () => {
            setConectando(true);

            try {
                await chatPrivado.connect(`${process.env.NEXT_PUBLIC_API_URL}/chat`);

                if (cancelado) return;

                // Verifica o historico
                chatPrivado.onMessage((m) => {
                    if (cancelado) return;
                    const dessaConversa =
                        m.remetenteId === amigo.id ||
                        (m.remetenteId === meuId && m.destinatarioId === amigo.id);
                    if (!dessaConversa) return;

                    setMensagens((prev) =>
                        prev.some((x) => x.id === m.id) ? prev : [...prev, paraTela(m)]
                    );
                });

                const historico = await chatPrivado.getHistorico(amigo.id);
                if (cancelado) return;

                // historico primeiro
                setMensagens((aoVivo) => {
                    const ids = new Set(historico.map((m) => m.id));
                    return [...historico.map(paraTela), ...aoVivo.filter((m) => !ids.has(m.id))];
                });

                setConectado(true);
                setConectando(false);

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

    const acoesTopo = [
        { Icon: Phone, rotulo: "Ligar" },
        { Icon: Video, rotulo: "Chamada de vídeo" },
        { Icon: Pin, rotulo: "Mensagens fixadas" },
        { Icon: Search, rotulo: "Buscar" },
        { Icon: Inbox, rotulo: "Caixa de entrada" },
    ];
    const acoesCampo = [
        { Icon: Gift, rotulo: "Presente" },
        { Icon: ImagePlus, rotulo: "Imagem" },
        { Icon: Sticker, rotulo: "Figurinha" },
        { Icon: SmilePlus, rotulo: "Emoji" },
    ];
    const icone = "flex h-8 w-8 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto";

    return (
        <div className="flex h-full flex-col bg-fundo">

            {/* ── Topo ── */}
            <header className="flex h-12 shrink-0 items-center justify-between border-b border-linha px-4">
                <div className="flex items-center gap-2">
                    <Avatar nome={amigo.nomeDeUsuario} tamanho={24} online borda="var(--color-fundo)" />
                    <span className="text-sm font-medium text-texto">{amigo.nomeDeUsuario}</span>
                </div>

                <div className="flex items-center gap-1">
                    {acoesTopo.map(({ Icon, rotulo }) => (
                        <button key={rotulo} type="button" aria-label={rotulo} title={rotulo} className={icone}>
                            <Icon size={18} strokeWidth={1.5} />
                        </button>
                    ))}
                </div>
            </header>

            {/* ── Mensagens ── */}
            <div className="flex-1 overflow-y-auto py-4">

                <div className="mb-6 px-4">
                    <Avatar nome={amigo.nomeDeUsuario} tamanho={64} />
                    <h2 className="mt-4 font-titulo text-2xl font-medium text-texto">{amigo.nomeDeUsuario}</h2>
                    <p className="mt-1 text-sm text-texto-3">
                        Começo da sua conversa com @{amigo.nomeDeUsuario}
                    </p>
                </div>

                {erroConexao && (
                    <p role="alert" className="mx-4 mb-4 rounded-lg border border-erro/30 bg-erro/10 px-3 py-2 text-sm text-erro">
                        {erroConexao}
                    </p>
                )}

                <div className="flex flex-col">
                    {mensagens.length === 0 && !conectando && (
                        <p className="px-4 text-sm text-texto-3">Nenhuma mensagem ainda</p>
                    )}

                    {mensagens.map((msg, index) => {
                        const grupo = iniciaGrupo(index);

                        return (
                            <div
                                key={msg.id}
                                className={`group flex gap-4 px-4 py-0.5 transition-colors hover:bg-painel ${grupo ? "mt-4" : ""}`}
                            >
                                <div className="w-10 shrink-0">
                                    {grupo ? (
                                        <Avatar nome={msg.remetenteNome} tamanho={40} />
                                    ) : (
                                        <span className="flex h-6 items-center justify-end text-[11px] tabular-nums text-texto-3 opacity-0 transition-opacity group-hover:opacity-100">
                                            {msg.hora}
                                        </span>
                                    )}
                                </div>

                                <div className="min-w-0 flex-1">
                                    {grupo && (
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-sm font-medium" style={{ color: corDoNome(msg.remetenteNome) }}>
                                                {msg.remetenteNome}
                                            </span>
                                            <span className="text-xs tabular-nums text-texto-3">{msg.hora}</span>
                                        </div>
                                    )}
                                    <p className="break-words text-sm leading-6 text-texto">{msg.texto}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ── Campo de mensagem ── */}
            <div className="shrink-0 px-4 pb-6">
                <form onSubmit={handleEnviarMensagem}>
                    <div className="flex h-12 items-center gap-2 rounded-lg border border-linha bg-superficie px-2 transition-colors focus-within:border-destaque">
                        <button type="button" aria-label="Anexar" className={icone}>
                            <Plus size={18} strokeWidth={1.5} />
                        </button>

                        <input
                            type="text"
                            value={texto}
                            onChange={(e) => setTexto(e.target.value)}
                            placeholder={conectando ? "Conectando…" : `Conversar com @${amigo.nomeDeUsuario}`}
                            disabled={!conectado}
                            autoComplete="off"
                            className="min-w-0 flex-1 bg-transparent text-sm text-texto outline-none placeholder:text-texto-3 disabled:cursor-not-allowed disabled:opacity-50"
                        />

                        <div className="flex items-center gap-1">
                            {acoesCampo.map(({ Icon, rotulo }) => (
                                <button key={rotulo} type="button" aria-label={rotulo} title={rotulo} className={icone}>
                                    <Icon size={18} strokeWidth={1.5} />
                                </button>
                            ))}
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
