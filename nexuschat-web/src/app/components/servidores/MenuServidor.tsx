"use client";

import { FormEvent, useRef, useState } from "react";
import { Check, CirclePlus, FolderPlus, MoreHorizontal, Settings, Shield, UserPlus } from "lucide-react";
import { Permissao, pode, renomearServidor, Servidor } from "@/services/servidorService";
import DialogoCargos from "./DialogoCargos";

const item = "flex h-9 w-full items-center gap-3 rounded-md px-2 text-left text-sm font-medium text-texto-2 transition-colors hover:bg-destaque hover:text-white";

// Três pontinhos no topo do servidor aberto.
export default function MenuServidor({
    servidor,
    codigoConvite,
    onRenomear,
    onMudarCargos,
    onCriar,
}: {
    servidor: Servidor;
    codigoConvite: string;
    onRenomear: (servidor: Servidor) => void;
    onMudarCargos: () => Promise<void>;
    onCriar: (tipo: "chat" | "categoria") => void;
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

    function abrirConfig() {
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
                <div className="absolute right-0 top-9 z-10 w-56 rounded-lg border border-linha bg-elevado p-1.5">
                    <button type="button" onClick={copiar} className={item}>
                        {resultado === "copiado" ? <Check size={18} strokeWidth={1.5} /> : <UserPlus size={18} strokeWidth={1.5} />}
                        <span role="status">{resultado === "copiado" ? "Link copiado" : "Convidar para o servidor"}</span>
                    </button>
                    {resultado === "erro" && (
                        <p role="alert" className="break-all px-2 py-1 text-xs text-texto-2">
                            Não foi possível copiar. O link é {linkConvite()}
                        </p>
                    )}
                    {pode(servidor, Permissao.GerenciarServidor) && (
                        <button type="button" onClick={abrirConfig} className={item}>
                            <Settings size={18} strokeWidth={1.5} />
                            Config. do servidor
                        </button>
                    )}
                    {pode(servidor, Permissao.GerenciarCargos) && (
                        <button type="button" onClick={() => { setAberto(false); setVerCargos(true); }} className={item}>
                            <Shield size={18} strokeWidth={1.5} />
                            Cargos
                        </button>
                    )}
                    {pode(servidor, Permissao.GerenciarChats) && (
                        <>
                            <div className="mx-2 my-1.5 h-px bg-linha" />
                            <button type="button" onClick={() => { setAberto(false); onCriar("chat"); }} className={item}>
                                <CirclePlus size={18} strokeWidth={1.5} />
                                Criar chat
                            </button>
                            <button type="button" onClick={() => { setAberto(false); onCriar("categoria"); }} className={item}>
                                <FolderPlus size={18} strokeWidth={1.5} />
                                Criar categoria
                            </button>
                        </>
                    )}
                </div>
            )}

            {verCargos && <DialogoCargos servidor={servidor} onMudar={onMudarCargos} onFechar={() => setVerCargos(false)} />}

            <dialog
                ref={dialogo}
                aria-labelledby="titulo-config-servidor"
                className="m-auto w-[min(360px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
            >
                <form onSubmit={renomear} className="flex flex-col gap-4">
                    <h2 id="titulo-config-servidor" className="font-titulo text-xl font-medium">Configurações do servidor</h2>

                    <label htmlFor="nome-servidor" className="-mb-2 text-xs font-medium text-texto-3">Nome do servidor</label>
                    <input
                        id="nome-servidor"
                        type="text"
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
