"use client";

import { Fragment, useContext, useState } from "react";
import { Pencil, Reply, SmilePlus } from "lucide-react";
import { MensagemSalva } from "@/services/chatPrivadoService";
import { Membro } from "@/services/servidorService";
import Avatar, { corDoNome, Visuais } from "../Avatar";
import { AbrirPerfil } from "../PerfilUsuario";
import { enderecoDoLink, separarLinks } from "./links";
import { menciona, separarMencoes } from "./mencoes";

// Mesma lista da API (Models/Reacao.cs).
const EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🎉"];
const acao = "flex h-7 w-7 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-white/10 hover:text-texto";

const horaDe = (m: MensagemSalva) => new Date(m.enviadaEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const diaDe = (m: MensagemSalva) => new Date(m.enviadaEm).toDateString();

function nomeDoDia(dia: string): string {
    const ontem = new Date();
    ontem.setDate(ontem.getDate() - 1);
    if (dia === new Date().toDateString()) return "Hoje";
    if (dia === ontem.toDateString()) return "Ontem";
    return new Date(dia).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
}

// Mensagens seguidas da mesma pessoa no mesmo dia ficam agrupadas. Usada no chat privado e no de servidor.
// No servidor (com membros), o nome tem a cor do cargo mais alto; sem cargo, a cor normal do texto.
// Lá também valem as menções, e a mensagem que menciona meuNome fica destacada.
export default function ListaMensagens({ mensagens, membros, meuNome = "", meuId, onAbrirPerfil, onReagir, onEditar, onResponder }: {
    mensagens: MensagemSalva[];
    membros?: Membro[];
    meuNome?: string;
    meuId: string;
    onAbrirPerfil: AbrirPerfil;
    onReagir: (mensagemId: string, emoji: string) => Promise<void>;
    onEditar: (mensagemId: string, texto: string) => Promise<void>;
    onResponder: (mensagem: MensagemSalva) => void;
}) {
    const [reagindoId, setReagindoId] = useState<string | null>(null);
    const [edicao, setEdicao] = useState<{ id: string; texto: string } | null>(null);
    const [erro, setErro] = useState<{ id: string; texto: string } | null>(null);
    const visuais = useContext(Visuais);
    const cargos = new Map(membros?.map((m) => [m.id, m.cargos[0]]));
    const nomes = membros?.map((m) => m.nome) ?? [];

    async function reagir(id: string, emoji: string) {
        setReagindoId(null);
        setErro(null);
        await onReagir(id, emoji).catch(() => setErro({ id, texto: "Não foi possível reagir." }));
    }

    async function salvarEdicao(original: MensagemSalva) {
        const texto = edicao?.texto.trim();
        if (!texto) return;
        setErro(null);
        try {
            if (texto !== original.texto) await onEditar(original.id, texto);
            setEdicao(null);
        } catch {
            setErro({ id: original.id, texto: "Não foi possível editar a mensagem." });
        }
    }

    return (
        <>
            {mensagens.map((msg, index) => {
                const hora = horaDe(msg);
                const novoDia = index === 0 || diaDe(msg) !== diaDe(mensagens[index - 1]);
                const grupo = novoDia || !!msg.respostaAId || msg.remetenteId !== mensagens[index - 1].remetenteId;
                const original = msg.respostaAId ? mensagens.find((m) => m.id === msg.respostaAId) : undefined;
                const contagem = EMOJIS.map((emoji) => ({ emoji, ids: msg.reacoes.filter((r) => r.emoji === emoji).map((r) => r.usuarioId) })).filter((r) => r.ids.length > 0);
                const partes = separarLinks(msg.texto);
                const autor = { id: msg.remetenteId, nome: msg.remetenteNome };
                const paraMim = partes.some((parte, i) => i % 2 === 0 && menciona(parte, meuNome));

                return (
                    <Fragment key={msg.id}>
                    {novoDia && (
                        <div className="mx-4 mt-6 flex items-center gap-3 text-xs font-medium text-texto-3">
                            <span className="h-px flex-1 bg-linha" />
                            <h3>{nomeDoDia(diaDe(msg))}</h3>
                            <span className="h-px flex-1 bg-linha" />
                        </div>
                    )}
                    <div
                        className={`group relative flex gap-4 px-4 py-0.5 transition-colors ${paraMim ? "bg-mencao/10 shadow-[inset_2px_0_0_var(--color-mencao)] hover:bg-mencao/15" : "hover:bg-painel"} ${grupo ? "mt-4" : ""}`}
                    >
                        <div className="w-10 shrink-0">
                            {grupo ? (
                                // Fora do Tab: o nome ao lado abre o mesmo perfil.
                                <button type="button" tabIndex={-1} aria-hidden onClick={(e) => onAbrirPerfil(autor, e.currentTarget)} className="block rounded-full">
                                    <Avatar nome={msg.remetenteNome} tamanho={40} />
                                </button>
                            ) : (
                                <span className="flex h-6 items-center justify-end text-[11px] tabular-nums text-texto-3 opacity-0 transition-opacity group-hover:opacity-100">
                                    {hora}
                                </span>
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            {original && (
                                <p className="flex items-center gap-1 text-xs text-texto-3">
                                    <Reply size={12} strokeWidth={1.5} aria-label="Em resposta a" className="shrink-0" />
                                    <span className="shrink-0 font-medium text-texto-2">{original.remetenteNome}</span>
                                    <span className="truncate">{original.texto}</span>
                                </p>
                            )}
                            {grupo && (
                                <div className="flex items-baseline gap-2">
                                    <button
                                        type="button"
                                        onClick={(e) => onAbrirPerfil(autor, e.currentTarget)}
                                        className="text-sm font-medium hover:underline"
                                        style={{ color: membros ? cargos.get(msg.remetenteId)?.cor : `oklch(from ${visuais.get(msg.remetenteNome)?.cor ?? corDoNome(msg.remetenteNome)} max(l, 0.7) c h)` }}
                                    >
                                        {msg.remetenteNome} {cargos.get(msg.remetenteId)?.icone}
                                    </button>
                                    <span className="text-xs tabular-nums text-texto-3">{hora}</span>
                                </div>
                            )}
                            {edicao?.id === msg.id ? (
                                <form onSubmit={(e) => { e.preventDefault(); salvarEdicao(msg); }} className="py-1">
                                    <input
                                        autoFocus
                                        aria-label="Editar mensagem"
                                        value={edicao.texto}
                                        onChange={(e) => setEdicao({ id: msg.id, texto: e.target.value })}
                                        onKeyDown={(e) => { if (e.key === "Escape") setEdicao(null); }}
                                        maxLength={2000}
                                        autoComplete="off"
                                        className="h-10 w-full rounded-lg border border-linha bg-superficie px-3 text-sm outline-none focus:border-destaque"
                                    />
                                    <div className="mt-1 flex gap-3 text-xs font-medium">
                                        <button type="submit" disabled={!edicao.texto.trim()} className="text-destaque-texto hover:underline disabled:opacity-50">Salvar</button>
                                        <button type="button" onClick={() => setEdicao(null)} className="text-texto-2 hover:underline">Cancelar</button>
                                    </div>
                                </form>
                            ) : (
                            <p className="break-words text-sm leading-6 text-texto">
                                {partes.map((parte, i) =>
                                    i % 2 === 1 ? (
                                        <a
                                            key={i}
                                            href={enderecoDoLink(parte)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="break-all text-destaque-texto underline underline-offset-2 transition-colors hover:text-texto"
                                        >
                                            {parte}
                                        </a>
                                    ) : (
                                        separarMencoes(parte, nomes).map((pedaco, j) =>
                                            j % 2 === 1 ? (
                                                <span key={j} className="rounded bg-destaque/25 px-1 font-medium text-destaque-texto">{pedaco}</span>
                                            ) : (
                                                pedaco
                                            ),
                                        )
                                    ),
                                )}
                                {msg.editadaEm && <span className="ml-1 text-[11px] text-texto-3">(editada)</span>}
                            </p>
                            )}
                            {contagem.length > 0 && (
                                <div className="mb-1 mt-1 flex flex-wrap gap-1">
                                    {contagem.map(({ emoji, ids }) => (
                                        <button
                                            key={emoji}
                                            type="button"
                                            aria-pressed={ids.includes(meuId)}
                                            aria-label={`${emoji} ${ids.length}`}
                                            onClick={() => reagir(msg.id, emoji)}
                                            className="flex h-6 items-center gap-1 rounded-lg border border-linha bg-superficie px-2 text-xs tabular-nums text-texto-2 transition-colors hover:border-texto-3 aria-pressed:border-destaque aria-pressed:bg-destaque/25 aria-pressed:text-texto"
                                        >
                                            {emoji} {ids.length}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {erro?.id === msg.id && <p role="alert" className="text-xs text-erro">{erro.texto}</p>}
                        </div>

                        {/* Aparecem com o mouse em cima ou pelo teclado; em tela de toque ficam sempre visíveis. */}
                        {edicao?.id !== msg.id && (
                            <div
                                onMouseLeave={() => setReagindoId(null)}
                                onKeyDown={(e) => { if (e.key === "Escape") setReagindoId(null); }}
                                className="absolute -top-4 right-4 z-10 flex rounded-lg border border-linha bg-elevado p-0.5 focus-within:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-within:opacity-100"
                            >
                                {reagindoId === msg.id && EMOJIS.map((emoji) => (
                                    <button key={emoji} type="button" aria-label={`Reagir com ${emoji}`} onClick={() => reagir(msg.id, emoji)} className={acao}>
                                        {emoji}
                                    </button>
                                ))}
                                <button type="button" aria-label="Reagir" title="Reagir" aria-expanded={reagindoId === msg.id} onClick={() => setReagindoId(reagindoId === msg.id ? null : msg.id)} className={acao}>
                                    <SmilePlus size={16} strokeWidth={1.5} />
                                </button>
                                <button type="button" aria-label="Responder" title="Responder" onClick={() => onResponder(msg)} className={acao}>
                                    <Reply size={16} strokeWidth={1.5} />
                                </button>
                                {msg.remetenteId === meuId && (
                                    <button type="button" aria-label="Editar mensagem" title="Editar mensagem" onClick={() => { setErro(null); setEdicao({ id: msg.id, texto: msg.texto }); }} className={acao}>
                                        <Pencil size={16} strokeWidth={1.5} />
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                    </Fragment>
                );
            })}
        </>
    );
}
