"use client";

import { useState } from "react";
import { Check, Link2, MoreHorizontal } from "lucide-react";

// Três pontinhos no topo do servidor aberto.
export default function MenuServidor({ codigoConvite }: { codigoConvite: string }) {
    const [aberto, setAberto] = useState(false);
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
                    {resultado === "erro" && (
                        <p role="alert" className="break-all px-2 py-1 text-xs text-texto-2">
                            Não foi possível copiar. O link é {linkConvite()}
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
