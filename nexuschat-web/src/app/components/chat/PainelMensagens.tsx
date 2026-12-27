"use client";

import { useEffect, useState } from "react";
import { PinOff, X } from "lucide-react";
import { resumo } from "@/services/anexoService";
import { chatPrivado, MensagemSalva } from "@/services/chatPrivadoService";
import { POR_PAGINA } from "@/services/historico";
import Avatar from "../Avatar";

const botao = "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto";

export default function PainelMensagens({ tipo, amigoId, versao, onIr, onDesafixar, onFechar }: {
    tipo: "buscar" | "fixadas";
    amigoId: string;
    /** muda quando a conversa ganha, perde ou fixa mensagens, para a lista vir de novo */
    versao: string;
    onIr: (mensagemId: string) => Promise<void>;
    onDesafixar: (mensagemId: string) => Promise<void>;
    onFechar: () => void;
}) {
    const [busca, setBusca] = useState("");
    const [resultado, setResultado] = useState<{ para: string; lista: MensagemSalva[] } | null>(null);
    const [erro, setErro] = useState("");
    const buscando = tipo === "buscar";
    const texto = busca.trim();
    const achadas = buscando && !texto ? [] : (resultado?.lista ?? []);
    const vazio = (!buscando || texto) && resultado?.para !== texto ? "Carregando…"
        : !buscando ? "Nenhuma mensagem fixada. Escolha uma mensagem e clique no alfinete."
        : texto ? "Nenhuma mensagem encontrada" : "Digite para buscar nesta conversa";

    useEffect(() => {
        if (buscando && !texto) return;
        let saiu = false;
        // espera a pessoa parar de digitar
        const espera = setTimeout(() => {
            (buscando ? chatPrivado.buscar(amigoId, texto) : chatPrivado.listarFixadas(amigoId))
                .then((lista) => { if (!saiu) { setResultado({ para: texto, lista: lista.toReversed() }); setErro(""); } })
                .catch((e) => { if (!saiu) setErro(e.message); });
        }, buscando ? 300 : 0);
        return () => { saiu = true; clearTimeout(espera); };
    }, [amigoId, buscando, texto, versao]);

    const tentar = (acao: Promise<void>) => acao.then(() => setErro(""), () => setErro("Não foi possível concluir. Tente de novo."));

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
                        maxLength={100}
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        autoComplete="off"
                        className="h-9 min-w-0 flex-1 rounded-lg border border-linha bg-fundo px-3 text-sm outline-none placeholder:text-texto-3 focus:border-destaque"
                    />
                ) : <h2 className="flex-1 pl-1 text-sm font-medium">Mensagens fixadas</h2>}
                <button type="button" autoFocus={!buscando} onClick={onFechar} aria-label="Fechar" title="Fechar" className={botao}><X size={16} strokeWidth={1.5} /></button>
            </div>
            {erro && <p role="alert" className="px-4 pt-3 text-sm text-erro">{erro}</p>}
            {achadas.length > 0 && (buscando || achadas.length === POR_PAGINA) && (
                <p role="status" className="px-4 pt-3 text-xs text-texto-3">
                    {achadas.length === 1 ? "1 mensagem" : achadas.length === POR_PAGINA ? `As ${POR_PAGINA} mais recentes` : `${achadas.length} mensagens`}
                </p>
            )}
            {erro && achadas.length === 0 ? <div className="pb-4" /> : achadas.length === 0 ? <p role="status" className="p-4 text-sm text-texto-3">{vazio}</p> : (
                <ul className="flex flex-col gap-0.5 overflow-y-auto p-2">
                    {achadas.map((m) => (
                        <li key={m.id} className="flex items-center rounded-lg pr-1 transition-colors hover:bg-superficie">
                            <button type="button" onClick={() => tentar(onIr(m.id))} className="flex min-w-0 flex-1 gap-3 p-2 text-left">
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
                                <button type="button" onClick={() => tentar(onDesafixar(m.id).then(() => setResultado((r) => r && { ...r, lista: r.lista.filter((x) => x.id !== m.id) })))} aria-label="Desafixar" title="Desafixar" className={botao}><PinOff size={16} strokeWidth={1.5} /></button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
