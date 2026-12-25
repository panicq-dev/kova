"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { atribuirCargo, Cargo, criarCargo, listarCargos, Membro, removerCargo } from "@/services/servidorService";

// Só o dono abre: marca os cargos do membro e cria novos.
export default function DialogoCargos({
    servidorId,
    membro,
    onMudar,
    onFechar,
}: {
    servidorId: string;
    membro: Membro;
    onMudar: (cargos: Cargo[]) => void;
    onFechar: () => void;
}) {
    const [cargos, setCargos] = useState<Cargo[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [nome, setNome] = useState("");
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const dialogo = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        dialogo.current?.showModal();
        listarCargos(servidorId)
            .then(setCargos)
            .catch((err: Error) => setErro(err.message))
            .finally(() => setCarregando(false));
    }, [servidorId]);

    async function salvar(acao: () => Promise<void>) {
        if (salvando) return;
        setSalvando(true);
        setErro("");
        try {
            await acao();
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível salvar.");
        } finally {
            setSalvando(false);
        }
    }

    function alternar(cargo: Cargo, marcar: boolean) {
        return salvar(async () => {
            await (marcar ? atribuirCargo : removerCargo)(servidorId, cargo.id, membro.id);
            // Filtra a lista do servidor para manter a mesma ordem da API.
            onMudar(cargos.filter((c) => c.id === cargo.id ? marcar : membro.cargos.some((x) => x.id === c.id)));
        });
    }

    function criar(e: FormEvent) {
        e.preventDefault();
        if (!nome.trim()) return;
        salvar(async () => {
            const novo = await criarCargo(servidorId, nome.trim());
            setCargos((atuais) => [...atuais, novo]);
            setNome("");
        });
    }

    return (
        <dialog
            ref={dialogo}
            onClose={onFechar}
            aria-labelledby="titulo-cargos"
            className="m-auto w-[min(360px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
        >
            <div className="flex flex-col gap-4">
                <h2 id="titulo-cargos" className="break-words font-titulo text-xl font-medium">Cargos de {membro.nome}</h2>

                {carregando && <p className="text-sm text-texto-3">Carregando…</p>}
                {!carregando && !erro && cargos.length === 0 && (
                    <p className="text-sm text-texto-3">Nenhum cargo ainda. Crie o primeiro abaixo.</p>
                )}

                {cargos.length > 0 && (
                    <div className="flex max-h-60 flex-col gap-0.5 overflow-y-auto">
                        {cargos.map((cargo) => (
                            <label
                                key={cargo.id}
                                className="flex min-h-9 shrink-0 cursor-pointer items-center gap-3 rounded-md px-2 text-sm transition-colors hover:bg-elevado"
                            >
                                <input
                                    type="checkbox"
                                    checked={membro.cargos.some((c) => c.id === cargo.id)}
                                    disabled={salvando}
                                    onChange={(e) => alternar(cargo, e.target.checked)}
                                    className="h-4 w-4 shrink-0 accent-destaque scheme-dark"
                                />
                                <span className="truncate">{cargo.nome}</span>
                            </label>
                        ))}
                    </div>
                )}

                <form onSubmit={criar} className="flex gap-2">
                    <input
                        type="text"
                        aria-label="Nome do novo cargo"
                        placeholder="Novo cargo"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        maxLength={50}
                        autoComplete="off"
                        className="h-10 min-w-0 flex-1 rounded-lg border border-linha bg-fundo px-3 text-sm outline-none focus:border-destaque"
                    />
                    <button
                        type="submit"
                        disabled={!nome.trim() || salvando}
                        className="h-10 rounded-lg bg-destaque px-4 text-sm font-medium text-white transition-colors hover:bg-destaque-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Criar
                    </button>
                </form>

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
