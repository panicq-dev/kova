"use client";

import { FormEvent, useRef, useState } from "react";
import { Check, Link2, MoreHorizontal, Pencil, Tag } from "lucide-react";
import { Permissao, pode, renomearServidor, Servidor } from "@/services/servidorService";
import DialogoCargos from "./DialogoCargos";

// Três pontinhos no topo do servidor aberto.
export default function MenuServidor({
    servidor,
    codigoConvite,
    onRenomear,
    onMudarCargos,
}: {
    servidor: Servidor;
    codigoConvite: string;
    onRenomear: (servidor: Servidor) => void;
    onMudarCargos: () => Promise<void>;
}) {
    const [aberto, setAberto] = useState(false);
    const [verCargos, setVerCargos] = useState(false);
    const [resultado, setResultado] = useState<"copiado" | "erro" | null>(null);
    const [nome, setNome] = useState("");
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const dialogo = useRef<HTMLDialogElement>(null);

    const linkConvite = () => `${window.location.origin}/convite/${codigoConvite}`;

    function alternar() {
        setResultado(null);
        setAberto(!aberto);
    }

    function abrirRenomear() {
        setNome(servidor.nome);
        setErro("");
        setAberto(false);
        dialogo.current?.showModal();
    }

    async function renomear(e: FormEvent) {
        e.preventDefault();
        if (!nome.trim() || salvando) return;

        setSalvando(true);
        setErro("");
        try {
            onRenomear(await renomearServidor(servidor.id, nome.trim()));
            dialogo.current?.close();
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível renomear o servidor.");
        } finally {
            setSalvando(false);
        }
    }

    async function copiar() {
        try {
            await navigator.clipboard.writeText(linkConvite());
            setResultado("copiado");
        } catch {
            setResultado("erro");
        }
    }

    return (
        <div
            className="relative shrink-0"
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setAberto(false); }}
            onKeyDown={(e) => { if (e.key === "Escape") setAberto(false); }}
        >
            <button
                type="button"
                aria-label="Opções do servidor"
                title="Opções do servidor"
                aria-expanded={aberto}
                onClick={alternar}
                className="flex h-8 w-8 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto"
            >
                <MoreHorizontal size={18} strokeWidth={1.5} />
            </button>

            {aberto && (
                <div className="absolute right-0 top-9 z-10 w-52 rounded-lg border border-linha bg-elevado p-1">
                    <button
                        type="button"
                        onClick={copiar}
                        className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm transition-colors hover:bg-destaque hover:text-white"
                    >
                        {resultado === "copiado" ? <Check size={16} strokeWidth={1.5} /> : <Link2 size={16} strokeWidth={1.5} />}
                        <span role="status">{resultado === "copiado" ? "Link copiado" : "Copiar link de convite"}</span>
                    </button>
                    {pode(servidor, Permissao.GerenciarServidor) && (
                        <button
                            type="button"
                            onClick={abrirRenomear}
                            className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm transition-colors hover:bg-destaque hover:text-white"
                        >
                            <Pencil size={16} strokeWidth={1.5} />
                            Renomear servidor
                        </button>
                    )}
                    {pode(servidor, Permissao.GerenciarCargos) && (
                        <button
                            type="button"
                            onClick={() => { setAberto(false); setVerCargos(true); }}
                            className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm transition-colors hover:bg-destaque hover:text-white"
                        >
                            <Tag size={16} strokeWidth={1.5} />
                            Cargos
                        </button>
                    )}
                    {resultado === "erro" && (
                        <p role="alert" className="break-all px-2 py-1 text-xs text-texto-2">
                            Não foi possível copiar. O link é {linkConvite()}
                        </p>
                    )}
                </div>
            )}

            {verCargos && <DialogoCargos servidor={servidor} onMudar={onMudarCargos} onFechar={() => setVerCargos(false)} />}

            <dialog
                ref={dialogo}
                aria-labelledby="titulo-renomear-servidor"
                className="m-auto w-[min(360px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
            >
                <form onSubmit={renomear} className="flex flex-col gap-4">
                    <h2 id="titulo-renomear-servidor" className="font-titulo text-xl font-medium">Renomear servidor</h2>

                    <input
                        type="text"
                        aria-label="Nome do servidor"
                        placeholder="Nome do servidor"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        maxLength={50}
                        autoComplete="off"
                        autoFocus
                        className="h-11 w-full rounded-lg border border-linha bg-fundo px-3 text-sm outline-none focus:border-destaque"
                    />

                    {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}

                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => dialogo.current?.close()}
                            className="h-10 rounded-lg px-4 text-sm font-medium text-texto-2 transition-colors hover:bg-elevado hover:text-texto"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={!nome.trim() || salvando}
                            className="h-10 rounded-lg bg-destaque px-4 text-sm font-medium text-white transition-colors hover:bg-destaque-hover disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {salvando ? "Salvando…" : "Salvar"}
                        </button>
                    </div>
                </form>
            </dialog>
        </div>
    );
}
