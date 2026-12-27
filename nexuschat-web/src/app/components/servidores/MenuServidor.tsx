"use client";

import { useState } from "react";
import { Check, CirclePlus, FolderPlus, LogOut, MoreHorizontal, Settings, UserPlus } from "lucide-react";
import { linkConvite, Membro, Permissao, pode, sairDoServidor, Servidor } from "@/services/servidorService";
import ConfigServidor, { abasDe } from "./ConfigServidor";

const item = "flex h-9 w-full items-center gap-3 rounded-md px-2 text-left text-sm font-medium text-texto-2 transition-colors hover:bg-destaque hover:text-white";

export default function MenuServidor({
    servidor,
    membros,
    codigoConvite,
    configurando,
    onConfigurar,
    onEditar,
    onExcluir,
    onSair,
    onMudarMembros,
    onCriar,
}: {
    servidor: Servidor;
    membros: Membro[];
    codigoConvite: string;
    configurando: boolean;
    onConfigurar: (aberto: boolean) => void;
    onEditar: (servidor: Servidor) => void;
    onExcluir: (servidorId: string) => void;
    onSair: (servidorId: string) => void;
    onMudarMembros: () => Promise<void>;
    onCriar: (tipo: "chat" | "categoria") => void;
}) {
    const [aberto, setAberto] = useState(false);
    const [resultado, setResultado] = useState<"copiado" | "erro" | null>(null);

    const [saindo, setSaindo] = useState(false);
    const [erroAoSair, setErroAoSair] = useState("");

    async function sair() {
        if (!saindo) return setSaindo(true);
        setErroAoSair("");
        try {
            await sairDoServidor(servidor.id);
            onSair(servidor.id);
        } catch (err) {
            setErroAoSair(err instanceof Error ? err.message : "Não foi possível sair do servidor.");
        }
    }

    function alternar() {
        setSaindo(false);
        setErroAoSair("");
        setResultado(null);
        setAberto(!aberto);
    }

    async function copiar() {
        try {
            await navigator.clipboard.writeText(linkConvite(codigoConvite));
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
                className="flex h-8 w-8 items-center justify-center rounded-md text-texto/80 transition-colors hover:bg-elevado hover:text-texto"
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
                            Não foi possível copiar. O link é {linkConvite(codigoConvite)}
                        </p>
                    )}
                    {abasDe(servidor).length > 0 && (
                        <button type="button" onClick={() => { setAberto(false); onConfigurar(true); }} className={item}>
                            <Settings size={18} strokeWidth={1.5} />
                            Config. do servidor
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
                    {!servidor.souDono && (
                        <>
                            <div className="mx-2 my-1.5 h-px bg-linha" />
                            <button type="button" onClick={sair} className={`${item} text-erro! hover:bg-red-600! hover:text-white!`}>
                                <LogOut size={18} strokeWidth={1.5} />
                                {saindo ? "Sair mesmo?" : "Sair do servidor"}
                            </button>
                            {erroAoSair && <p role="alert" className="px-2 py-1 text-xs text-erro">{erroAoSair}</p>}
                        </>
                    )}
                </div>
            )}

            {configurando && (
                <ConfigServidor
                    servidor={servidor}
                    membros={membros}
                    onEditar={onEditar}
                    onExcluir={onExcluir}
                    onMudarMembros={onMudarMembros}
                    onFechar={() => onConfigurar(false)}
                />
            )}
        </div>
    );
}
