"use client";

import { useEffect, useRef, useState } from "react";
import { atribuirCargo, Cargo, listarCargos, Membro, podeMexer, removerCargo, Servidor } from "@/services/servidorService";

// Marca os cargos que o membro tem.
export default function DialogoCargosDoMembro({
    servidor,
    membro,
    onMudar,
    onFechar,
}: {
    servidor: Servidor;
    membro: Membro;
    onMudar: () => Promise<void>;
    onFechar: () => void;
}) {
    const [cargos, setCargos] = useState<Cargo[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const dialogo = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        dialogo.current?.showModal();
        listarCargos(servidor.id)
            .then(setCargos)
            .catch((err: Error) => setErro(err.message))
            .finally(() => setCarregando(false));
    }, [servidor.id]);

    async function alternar(cargo: Cargo, tem: boolean) {
        setSalvando(true);
        setErro("");
        try {
            await (tem ? removerCargo : atribuirCargo)(servidor.id, cargo.id, membro.id);
            await onMudar();
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível salvar.");
        } finally {
            setSalvando(false);
        }
    }

    return (
        <dialog
            ref={dialogo}
            onClose={onFechar}
            aria-labelledby="titulo-cargos-membro"
            className="m-auto w-[min(360px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
        >
            <div className="flex flex-col gap-4">
                <h2 id="titulo-cargos-membro" className="break-words font-titulo text-xl font-medium">Cargos de {membro.nome}</h2>

                {carregando && <p className="text-sm text-texto-3">Carregando…</p>}
                {!carregando && !erro && cargos.length === 0 && (
                    <p className="text-sm text-texto-3">Nenhum cargo ainda. Crie em Cargos, nos três pontinhos do servidor.</p>
                )}

                {cargos.length > 0 && (
                    <div className="flex max-h-72 flex-col gap-0.5 overflow-y-auto">
                        {cargos.map((cargo) => {
                            const tem = membro.cargos.some((c) => c.id === cargo.id);
                            return (
                                <label
                                    key={cargo.id}
                                    className="flex min-h-9 shrink-0 cursor-pointer items-center gap-3 rounded-md px-2 text-sm transition-colors hover:bg-elevado has-disabled:cursor-not-allowed"
                                >
                                    <input
                                        type="checkbox"
                                        checked={tem}
                                        disabled={salvando || !podeMexer(servidor, cargo.permissoes)}
                                        onChange={() => alternar(cargo, tem)}
                                        className="h-4 w-4 shrink-0 accent-destaque scheme-dark disabled:opacity-50"
                                    />
                                    <span className="truncate" title={cargo.nome} style={{ color: cargo.cor }}>
                                        {cargo.icone} {cargo.nome}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                )}

                {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}

                <button
                    type="button"
                    onClick={() => dialogo.current?.close()}
                    className="h-10 self-end rounded-lg px-4 text-sm font-medium text-texto-2 transition-colors hover:bg-elevado hover:text-texto"
                >
                    Fechar
                </button>
            </div>
        </dialog>
    );
}
