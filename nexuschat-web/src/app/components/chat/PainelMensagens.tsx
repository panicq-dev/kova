"use client";

import { useState } from "react";
import { PinOff, X } from "lucide-react";
import { resumo } from "@/services/anexoService";
import { MensagemSalva } from "@/services/chatPrivadoService";
import { contem } from "@/services/texto";
import Avatar from "../Avatar";

const botao = "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto";

export default function PainelMensagens({ tipo, mensagens, onIr, onDesafixar, onFechar }: {
    tipo: "buscar" | "fixadas";
    mensagens: MensagemSalva[];
    onIr: (mensagemId: string) => void;
    onDesafixar: (mensagemId: string) => void;
    onFechar: () => void;
}) {
    const [busca, setBusca] = useState("");
    const buscando = tipo === "buscar";
    const achadas = (buscando ? mensagens.filter((m) => busca.trim() && contem(resumo(m), busca)) : mensagens).toReversed();
    const vazio = !buscando ? "Nenhuma mensagem fixada. Passe o mouse em uma mensagem e clique no alfinete."
        : busca.trim() ? "Nenhuma mensagem encontrada" : "Digite para buscar nesta conversa";

    return (
        <section
            aria-label={buscando ? "Buscar na conversa" : "Mensagens fixadas"}
            onKeyDown={(e) => { if (e.key === "Escape") onFechar(); }}
            className="absolute right-4 top-14 z-20 flex max-h-[min(480px,calc(100%-72px))] w-[min(380px,calc(100%-32px))] flex-col rounded-2xl border border-linha bg-painel shadow-[0_12px_40px_rgb(0_0_0/0.6)]"
        >
            <div className="flex shrink-0 items-center gap-2 border-b border-linha p-3">
                {buscando ? (
                    <input
                        autoFocus
                        type="text"
                        aria-label="Buscar na conversa"
                        placeholder="Buscar na conversa"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        autoComplete="off"
                        className="h-9 min-w-0 flex-1 rounded-lg border border-linha bg-fundo px-3 text-sm outline-none placeholder:text-texto-3 focus:border-destaque"
                    />
                ) : <h2 className="flex-1 pl-1 text-sm font-medium">Mensagens fixadas</h2>}
                <button type="button" autoFocus={!buscando} onClick={onFechar} aria-label="Fechar" title="Fechar" className={botao}><X size={16} strokeWidth={1.5} /></button>
            </div>
            {buscando && busca.trim() && achadas.length > 0 && (
                <p role="status" className="px-4 pt-3 text-xs text-texto-3">{achadas.length === 1 ? "1 mensagem" : `${achadas.length} mensagens`}</p>
            )}
            {achadas.length === 0 ? <p role="status" className="p-4 text-sm text-texto-3">{vazio}</p> : (
                <ul className="flex flex-col gap-0.5 overflow-y-auto p-2">
                    {achadas.map((m) => (
                        <li key={m.id} className="flex items-center rounded-lg pr-1 transition-colors hover:bg-superficie">
                            <button type="button" onClick={() => onIr(m.id)} className="flex min-w-0 flex-1 gap-3 p-2 text-left">
                                <Avatar nome={m.remetenteNome} tamanho={32} />
                                <span className="min-w-0 flex-1">
                                    <span className="flex items-baseline gap-2">
                                        <span className="truncate text-sm font-medium text-texto">{m.remetenteNome}</span>
                                        <span className="shrink-0 text-xs tabular-nums text-texto-3">{new Date(m.enviadaEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span>
                                    </span>
                                    <span className="line-clamp-3 break-words text-sm text-texto-2">{resumo(m)}</span>
                                </span>
                            </button>
                            {!buscando && (
                                <button type="button" onClick={() => onDesafixar(m.id)} aria-label="Desafixar" title="Desafixar" className={botao}><PinOff size={16} strokeWidth={1.5} /></button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
