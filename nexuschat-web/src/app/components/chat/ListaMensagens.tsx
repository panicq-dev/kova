"use client";

import { Fragment, MouseEvent, TouchEvent, useContext, useRef, useState } from "react";
import { PhoneMissed, Pencil, Pin, PinOff, Reply, SmilePlus, Trash2 } from "lucide-react";
import { resumo } from "@/services/anexoService";
import { MensagemSalva } from "@/services/chatPrivadoService";
import { Membro } from "@/services/servidorService";
import Avatar, { corDoNome, Visuais } from "../Avatar";
import { AbrirPerfil } from "../PerfilUsuario";
import AnexosDaMensagem from "./Anexos";
import { enderecoDoLink, separarLinks } from "./links";
import { menciona, separarMencoes } from "./mencoes";

// Mesma lista da API (Models/Reacao.cs).
const EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🎉"];
const acao = "flex h-7 w-7 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-white/10 hover:text-texto";

export type Aviso = { id: string; amigoId: string; texto: string; quando: string };

const ARRASTO = 56;
// dois cliques nestes já têm outro sentido
const emControle = (e: MouseEvent) => !!(e.target as Element).closest("button, a, input, textarea, video, audio, dialog");

const horaDe = (quando: string) => new Date(quando).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const diaDe = (quando: string) => new Date(quando).toDateString();

function nomeDoDia(dia: string): string {
    const ontem = new Date();
    ontem.setDate(ontem.getDate() - 1);
    if (dia === new Date().toDateString()) return "Hoje";
    if (dia === ontem.toDateString()) return "Ontem";
    return new Date(dia).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
}

export default function ListaMensagens({ mensagens, membros, meuNome = "", meuId, onAbrirPerfil, onReagir, onEditar, onApagar, onResponder, onFixar, podeModerar = false, avisos = [] }: {
    mensagens: MensagemSalva[];
    membros?: Membro[];
    meuNome?: string;
    meuId: string;
    onAbrirPerfil: AbrirPerfil;
    onReagir: (mensagemId: string, emoji: string) => Promise<void>;
    onEditar: (mensagemId: string, texto: string) => Promise<void>;
    onApagar: (mensagemId: string) => Promise<void>;
    onResponder: (mensagem: MensagemSalva) => void;
    onFixar?: (mensagemId: string) => Promise<void>;
    podeModerar?: boolean;
    avisos?: Aviso[];
}) {
    const [reagindoId, setReagindoId] = useState<string | null>(null);
    const [apagandoId, setApagandoId] = useState<string | null>(null);
    const [tocadaId, setTocadaId] = useState<string | null>(null);
    const [edicao, setEdicao] = useState<{ id: string; texto: string } | null>(null);
    const [erro, setErro] = useState<{ id: string; texto: string } | null>(null);
    const visuais = useContext(Visuais);
    const cargos = new Map(membros?.map((m) => [m.id, m.cargos[0]]));
    const nomes = membros?.map((m) => m.nome) ?? [];

    const toque = useRef<{ x: number; y: number } | null>(null);

    // deslocamento para a direita, ou zero se o dedo foi mais para cima ou para baixo
    function arrasto(e: TouchEvent) {
        const dedo = e.changedTouches[0];
        if (!toque.current) return 0;
        const dx = dedo.clientX - toque.current.x;
        return dx > Math.abs(dedo.clientY - toque.current.y) * 1.5 ? dx : 0;
    }

    function soltar(e: TouchEvent<HTMLElement>, msg?: MensagemSalva) {
        if (msg && arrasto(e) >= ARRASTO) onResponder(msg);
        toque.current = null;
        e.currentTarget.style.translate = "";
    }

    async function tentar(id: string, acao: Promise<void>, falha: string) {
        setReagindoId(null);
        setApagandoId(null);
        setErro(null);
        await acao.catch(() => setErro({ id, texto: falha }));
    }

    const reagir = (id: string, emoji: string) => tentar(id, onReagir(id, emoji), "Não foi possível reagir.");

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

    const avisosEntre = (antes: MensagemSalva | undefined, depois: MensagemSalva | undefined) => avisos.filter((a) => {
        const quando = Date.parse(a.quando);
        return (!antes || quando >= Date.parse(antes.enviadaEm)) && (!depois || quando < Date.parse(depois.enviadaEm));
    });

    return (
        <>
            {mensagens.map((msg, index) => {
                const hora = horaDe(msg.enviadaEm);
                const antes = avisosEntre(mensagens[index - 1], msg);
                const novoDia = index === 0 || diaDe(msg.enviadaEm) !== diaDe(mensagens[index - 1].enviadaEm);
                const grupo = novoDia || antes.length > 0 || !!msg.respostaAId || msg.remetenteId !== mensagens[index - 1].remetenteId;
                const carregada = msg.respostaAId ? mensagens.find((m) => m.id === msg.respostaAId) : undefined;
                const original = msg.respostaAId && {
                    nome: carregada?.remetenteNome ?? msg.respostaANome,
                    texto: carregada ? resumo(carregada) : msg.respostaATexto || "📎 Anexo",
                };
                const contagem = EMOJIS.map((emoji) => ({ emoji, ids: msg.reacoes.filter((r) => r.emoji === emoji).map((r) => r.usuarioId) })).filter((r) => r.ids.length > 0);
                const partes = separarLinks(msg.texto);
                const autor = { id: msg.remetenteId, nome: msg.remetenteNome };
                const paraMim = partes.some((parte, i) => i % 2 === 0 && menciona(parte, meuNome));

                return (
                    <Fragment key={msg.id}>
                    {antes.filter((a) => diaDe(a.quando) !== diaDe(msg.enviadaEm)).map((a) => <LinhaDeAviso key={a.id} aviso={a} />)}
                    {novoDia && (
                        <div className="mx-4 mt-6 flex items-center gap-3 text-xs font-medium text-texto-3">
                            <span className="h-px flex-1 bg-linha" />
                            <h3>{nomeDoDia(diaDe(msg.enviadaEm))}</h3>
                            <span className="h-px flex-1 bg-linha" />
                        </div>
                    )}
                    {antes.filter((a) => diaDe(a.quando) === diaDe(msg.enviadaEm)).map((a) => <LinhaDeAviso key={a.id} aviso={a} />)}
                    <div
                        id={`mensagem-${msg.id}`}
                        onClick={() => setTocadaId(msg.id)}
                        // sem isto, o segundo clique também seleciona a palavra
                        onMouseDown={(e) => { if (e.detail === 2 && !emControle(e)) e.preventDefault(); }}
                        onDoubleClick={(e) => { if (edicao?.id !== msg.id && !emControle(e)) onResponder(msg); }}
                        onTouchStart={(e) => { toque.current = edicao?.id !== msg.id && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }}
                        onTouchMove={(e) => { e.currentTarget.style.translate = `${Math.min(arrasto(e), ARRASTO + 16)}px`; }}
                        onTouchEnd={(e) => soltar(e, msg)}
                        onTouchCancel={(e) => soltar(e)}
                        className={`group relative flex touch-pan-y touch-pinch-zoom gap-4 px-4 py-0.5 transition-colors ${paraMim ? "bg-mencao/10 shadow-[inset_2px_0_0_var(--color-mencao)] hover:bg-mencao/15" : "hover:bg-painel"} ${grupo ? "mt-4" : ""}`}
                    >
                        <div className="w-10 shrink-0">
                            {grupo ? (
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
                                    <span className="shrink-0 font-medium text-texto-2">{original.nome}</span>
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
                                {msg.fixada && <Pin size={12} strokeWidth={1.5} role="img" aria-label="Fixada" className="ml-1 inline text-destaque-texto" />}
                            </p>
                            )}
                            {msg.anexos.length > 0 && <AnexosDaMensagem anexos={msg.anexos} />}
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

                        {edicao?.id !== msg.id && (
                            <div
                                onMouseLeave={() => { setReagindoId(null); setApagandoId(null); }}
                                onKeyDown={(e) => { if (e.key === "Escape") { setReagindoId(null); setApagandoId(null); } }}
                                className={`absolute -top-4 right-4 z-10 flex rounded-lg border border-linha bg-elevado p-0.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-within:opacity-100 ${tocadaId === msg.id ? "" : "[@media(hover:none)]:hidden"}`}
                            >
                                {reagindoId === msg.id && EMOJIS.map((emoji) => (
                                    <button key={emoji} type="button" aria-label={`Reagir com ${emoji}`} onClick={() => reagir(msg.id, emoji)} className={acao}>
                                        {emoji}
                                    </button>
                                ))}
                                <button type="button" aria-label="Reagir" title="Reagir" aria-expanded={reagindoId === msg.id} onClick={() => setReagindoId(reagindoId === msg.id ? null : msg.id)} className={acao}>
                                    <SmilePlus size={16} strokeWidth={1.5} />
                                </button>
                                <button type="button" aria-label="Responder" title="Responder (ou dois cliques na mensagem)" onClick={() => onResponder(msg)} className={acao}>
                                    <Reply size={16} strokeWidth={1.5} />
                                </button>
                                {onFixar && (
                                    <button type="button" aria-label={msg.fixada ? "Desafixar mensagem" : "Fixar mensagem"} title={msg.fixada ? "Desafixar mensagem" : "Fixar mensagem"} onClick={() => tentar(msg.id, onFixar(msg.id), "Não foi possível fixar a mensagem.")} className={acao}>
                                        {msg.fixada ? <PinOff size={16} strokeWidth={1.5} /> : <Pin size={16} strokeWidth={1.5} />}
                                    </button>
                                )}
                                {msg.remetenteId === meuId && (
                                    <button type="button" aria-label="Editar mensagem" title="Editar mensagem" onClick={() => { setErro(null); setEdicao({ id: msg.id, texto: msg.texto }); }} className={acao}>
                                        <Pencil size={16} strokeWidth={1.5} />
                                    </button>
                                )}
                                {(msg.remetenteId === meuId || podeModerar) && (apagandoId === msg.id ? (
                                    <button type="button" onClick={() => tentar(msg.id, onApagar(msg.id), "Não foi possível apagar a mensagem.")} className="h-7 whitespace-nowrap rounded-md bg-red-600 px-2 text-xs font-medium text-white transition-colors hover:bg-red-700">
                                        Apagar mesmo?
                                    </button>
                                ) : (
                                    <button type="button" aria-label="Apagar mensagem" title="Apagar mensagem" onClick={() => { setReagindoId(null); setApagandoId(msg.id); }} className={`${acao} hover:text-erro`}>
                                        <Trash2 size={16} strokeWidth={1.5} />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    </Fragment>
                );
            })}
            {avisosEntre(mensagens.at(-1), undefined).map((a) => <LinhaDeAviso key={a.id} aviso={a} />)}
        </>
    );
}

function LinhaDeAviso({ aviso }: { aviso: Aviso }) {
    return (
        <div role="status" className="mt-4 flex gap-4 px-4 py-0.5">
            <span className="flex w-10 shrink-0 justify-center pt-0.5 text-texto-3"><PhoneMissed size={18} strokeWidth={1.5} aria-hidden /></span>
            <div className="min-w-0 flex-1">
                <p className="break-words text-sm leading-6 text-texto-2">
                    {aviso.texto} <span className="ml-1 text-xs tabular-nums text-texto-3">{horaDe(aviso.quando)}</span>
                </p>
                <p className="text-xs text-texto-3">Só você vê este aviso</p>
            </div>
        </div>
    );
}
