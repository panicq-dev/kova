"use client";

import { useEffect, useState } from "react";
import { PanelRightClose, Users } from "lucide-react";
import Avatar from "../Avatar";
import { listarMembros } from "@/services/servidorService";

const botao = "flex h-8 w-8 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto";

// Aba da direita do servidor aberto: abre e fecha.
export default function PainelMembros({ codigoConvite }: { codigoConvite: string }) {
    const [aberto, setAberto] = useState(true);
    const rotulo = aberto ? "Fechar membros" : "Abrir membros";

    return (
        <aside
            aria-label="Membros"
            className={`flex shrink-0 flex-col border-l border-linha bg-painel transition-[width] motion-reduce:transition-none ${aberto ? "w-60" : "w-12"}`}
        >
            <div className={`flex h-12 shrink-0 items-center border-b border-linha ${aberto ? "justify-between pl-4 pr-2" : "justify-center"}`}>
                {aberto && <h2 className="text-sm font-medium">Membros</h2>}
                <button
                    type="button"
                    aria-label={rotulo}
                    title={rotulo}
                    aria-expanded={aberto}
                    onClick={() => setAberto(!aberto)}
                    className={botao}
                >
                    {aberto ? <PanelRightClose size={18} strokeWidth={1.5} /> : <Users size={18} strokeWidth={1.5} />}
                </button>
            </div>

            {aberto && <ListaMembros key={codigoConvite} codigoConvite={codigoConvite} />}
        </aside>
    );
}

function ListaMembros({ codigoConvite }: { codigoConvite: string }) {
    const [membros, setMembros] = useState<string[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    useEffect(() => {
        listarMembros(codigoConvite)
            .then(setMembros)
            .catch(() => setErro("Não foi possível carregar os membros"))
            .finally(() => setCarregando(false));
    }, [codigoConvite]);

    return (
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-2">
            {carregando && <p className="px-2 py-1 text-sm text-texto-3">Carregando…</p>}
            {erro && <p role="alert" className="px-2 py-1 text-sm text-erro">{erro}</p>}

            {membros.length > 0 && (
                <p className="mb-2 mt-2 px-2 text-xs font-medium tabular-nums text-texto-3">
                    {membros.length} {membros.length === 1 ? "membro" : "membros"}
                </p>
            )}
            <ul className="flex flex-col gap-0.5">
                {membros.map((membro) => (
                    <li key={membro} className="flex h-9 items-center gap-2 px-2 text-sm font-medium text-texto-2">
                        <Avatar nome={membro} tamanho={24} />
                        <span className="truncate">{membro}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
