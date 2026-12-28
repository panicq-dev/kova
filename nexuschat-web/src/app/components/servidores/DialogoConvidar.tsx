"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import Avatar from "../Avatar";
import { chatPrivado } from "@/services/chatPrivadoService";
import { linkConvite, Membro, Servidor } from "@/services/servidorService";
import { contem } from "@/services/texto";
import { AmigoResponse } from "@/types/usuario";

const campo = "h-10 w-full rounded-lg border border-linha bg-fundo px-3 text-sm outline-none transition-colors placeholder:text-texto-3 focus:border-destaque";
const botao = "flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors";

export default function DialogoConvidar({ servidor, membros, amigos, onFechar }: {
    servidor: Servidor;
    membros: Membro[];
    amigos: AmigoResponse[];
    onFechar: () => void;
}) {
    const dialogo = useRef<HTMLDialogElement>(null);
    const [busca, setBusca] = useState("");
    const [enviandoId, setEnviandoId] = useState<string | null>(null);
    const [enviados, setEnviados] = useState<string[]>([]);
    const [copiado, setCopiado] = useState(false);
    const [erro, setErro] = useState("");
    const link = linkConvite(servidor.codigoConvite!);
    const achados = amigos.filter((a) => contem(a.nome, busca));

    useEffect(() => {
        if (!dialogo.current?.open) dialogo.current?.showModal();
        return () => { chatPrivado.disconnect(); };
    }, []);

    async function convidar(amigo: AmigoResponse) {
        setEnviandoId(amigo.id);
        setErro("");
        try {
            await chatPrivado.connect(`${process.env.NEXT_PUBLIC_API_URL}/chat`);
            await chatPrivado.sendMessage(amigo.id, `Vem para o servidor ${servidor.nome}: ${link}`);
            setEnviados((atuais) => [...atuais, amigo.id]);
        } catch {
            await chatPrivado.disconnect();
            setErro(`Não foi possível enviar o convite para ${amigo.nome}.`);
        } finally {
            setEnviandoId(null);
        }
    }

    async function copiar() {
        setErro("");
        try {
            await navigator.clipboard.writeText(link);
            setCopiado(true);
        } catch {
            setErro("Não foi possível copiar. Selecione o link e copie.");
        }
    }

    return (
        <dialog
            ref={dialogo}
            onClose={onFechar}
            aria-labelledby="titulo-convidar"
            className="m-auto w-[min(440px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
        >
            <div className="flex items-start gap-2">
                <h2 id="titulo-convidar" className="min-w-0 flex-1 break-words font-titulo text-xl font-medium">Convidar amigos para {servidor.nome}</h2>
                <button type="button" onClick={() => dialogo.current?.close()} aria-label="Fechar" title="Fechar" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto">
                    <X size={18} strokeWidth={1.5} />
                </button>
            </div>

            {amigos.length === 0 ? (
                <p className="mt-4 text-sm text-texto-2">Você ainda não tem amigos no Kova. Copie o link abaixo e mande para quem quiser.</p>
            ) : (
                <>
                    <input type="search" aria-label="Buscar amigo" placeholder="Buscar amigo" value={busca} onChange={(e) => setBusca(e.target.value)} autoComplete="off" className={`${campo} mt-4`} />
                    {achados.length === 0 && <p role="status" className="mt-3 text-sm text-texto-3">Nenhum amigo encontrado</p>}
                    <ul aria-label="Amigos" className="mt-2 max-h-72 overflow-y-auto">
                        {achados.map((amigo) => {
                            const enviado = enviados.includes(amigo.id);
                            return (
                                <li key={amigo.id} className="flex min-h-12 items-center gap-3">
                                    <Avatar nome={amigo.nome} status={amigo.status} />
                                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{amigo.nome}</span>
                                    {membros.some((m) => m.id === amigo.id) ? (
                                        <span className="text-xs text-texto-3">Já participa</span>
                                    ) : (
                                        <button
                                            type="button"
                                            aria-label={enviado ? `Convite enviado para ${amigo.nome}` : `Enviar convite para ${amigo.nome}`}
                                            disabled={enviado || !!enviandoId}
                                            onClick={() => convidar(amigo)}
                                            className={`${botao} ${enviado ? "text-online" : "bg-destaque text-white hover:bg-destaque-hover disabled:opacity-50"}`}
                                        >
                                            {enviado && <Check size={14} strokeWidth={2} />}
                                            {enviado ? "Enviado" : enviandoId === amigo.id ? "Enviando…" : "Enviar convite"}
                                        </button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </>
            )}

            {erro && <p role="alert" className="mt-3 text-sm text-erro">{erro}</p>}

            <div className="mt-4 border-t border-linha pt-4">
                <p className="mb-2 text-xs font-medium text-texto-3">Ou mande o link do convite</p>
                <div className="flex items-center gap-2">
                    <input readOnly aria-label="Link de convite" value={link} onFocus={(e) => e.target.select()} className={`${campo} min-w-0 flex-1`} />
                    <button type="button" onClick={copiar} className={`${botao} h-10! bg-elevado hover:bg-superficie`}>
                        {copiado ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}
                        <span role="status">{copiado ? "Copiado" : "Copiar"}</span>
                    </button>
                </div>
            </div>
        </dialog>
    );
}
