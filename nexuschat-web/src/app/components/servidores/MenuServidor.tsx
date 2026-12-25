"use client";

import { useState } from "react";
import { Check, CirclePlus, FolderPlus, MoreHorizontal, Settings, UserPlus } from "lucide-react";
import { Membro, Permissao, pode, Servidor } from "@/services/servidorService";
import ConfigServidor, { abasDe } from "./ConfigServidor";

const item = "flex h-9 w-full items-center gap-3 rounded-md px-2 text-left text-sm font-medium text-texto-2 transition-colors hover:bg-destaque hover:text-white";

// Três pontinhos no topo do servidor aberto.
export default function MenuServidor({
    servidor,
    membros,
    codigoConvite,
    onEditar,
    onExcluir,
    onMudarMembros,
    onCriar,
}: {
    servidor: Servidor;
    membros: Membro[];
    codigoConvite: string;
    onEditar: (servidor: Servidor) => void;
    onExcluir: (servidorId: string) => void;
    onMudarMembros: () => Promise<void>;
    onCriar: (tipo: "chat" | "categoria") => void;
}) {
    const [aberto, setAberto] = useState(false);
    const [configurando, setConfigurando] = useState(false);
    const [resultado, setResultado] = useState<"copiado" | "erro" | null>(null);

    const linkConvite = () => `${window.location.origin}/convite/${codigoConvite}`;

    function alternar() {
        setResultado(null);
        setAberto(!aberto);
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
                            Não foi possível copiar. O link é {linkConvite()}
                        </p>
                    )}
                    {abasDe(servidor).length > 0 && (
                        <button type="button" onClick={() => { setAberto(false); setConfigurando(true); }} className={item}>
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
                </div>
            )}

            {configurando && (
                <ConfigServidor
                    servidor={servidor}
                    membros={membros}
                    onEditar={onEditar}
                    onExcluir={onExcluir}
                    onMudarMembros={onMudarMembros}
                    onFechar={() => setConfigurando(false)}
                />
            )}
        </div>
    );
}
