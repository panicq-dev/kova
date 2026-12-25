"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import {
    atribuirCargo, Cargo, excluirCargo, listarCargos, Membro, Permissao, PERMISSOES, removerCargo, salvarCargo, Servidor,
} from "@/services/servidorService";

const secundario = "h-10 rounded-lg px-4 text-sm font-medium text-texto-2 transition-colors hover:bg-elevado hover:text-texto";
const caixa = "h-4 w-4 shrink-0 accent-destaque scheme-dark disabled:opacity-50";

// Marca os cargos do membro e, no lápis, configura cada cargo.
export default function DialogoCargos({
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
    const [editando, setEditando] = useState<Omit<Cargo, "id"> & { id?: string } | null>(null);
    const [confirmando, setConfirmando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const dialogo = useRef<HTMLDialogElement>(null);

    // Mesma regra da API: até o que a pessoa tem, e administrador só pelo dono.
    const podeDar = (permissoes: number) =>
        servidor.souDono || (!(permissoes & Permissao.Administrador) && (permissoes & ~servidor.permissoes) === 0);

    useEffect(() => {
        dialogo.current?.showModal();
        listarCargos(servidor.id)
            .then(setCargos)
            .catch((err: Error) => setErro(err.message))
            .finally(() => setCarregando(false));
    }, [servidor.id]);

    async function salvar(acao: () => Promise<void>) {
        if (salvando) return;
        setSalvando(true);
        setErro("");
        try {
            await acao();
            setCargos(await listarCargos(servidor.id));
            await onMudar();
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível salvar.");
        } finally {
            setSalvando(false);
        }
    }

    function abrirEdicao(cargo: typeof editando) {
        setErro("");
        setConfirmando(false);
        setEditando(cargo);
    }

    function enviar(e: FormEvent) {
        e.preventDefault();
        if (!editando?.nome.trim()) return;
        salvar(async () => {
            await salvarCargo(servidor.id, { ...editando, nome: editando.nome.trim() });
            setEditando(null);
        });
    }

    function excluir(cargoId: string) {
        if (!confirmando) {
            setConfirmando(true);
            return;
        }
        salvar(async () => {
            await excluirCargo(servidor.id, cargoId);
            setEditando(null);
        });
    }

    return (
        <dialog
            ref={dialogo}
            onClose={onFechar}
            aria-labelledby="titulo-cargos"
            className="m-auto w-[min(400px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
        >
            {editando ? (
                <form onSubmit={enviar} className="flex flex-col gap-4">
                    <h2 id="titulo-cargos" className="font-titulo text-xl font-medium">
                        {editando.id ? "Editar cargo" : "Criar cargo"}
                    </h2>

                    <input
                        type="text"
                        aria-label="Nome do cargo"
                        placeholder="Nome do cargo"
                        value={editando.nome}
                        onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                        maxLength={50}
                        autoComplete="off"
                        autoFocus
                        className="h-11 w-full rounded-lg border border-linha bg-fundo px-3 text-sm outline-none focus:border-destaque"
                    />

                    <fieldset className="flex flex-col gap-0.5">
                        <legend className="mb-1 text-xs font-medium text-texto-3">Permissões</legend>
                        {PERMISSOES.map((p) => (
                            <label
                                key={p.valor}
                                className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-elevado has-disabled:cursor-not-allowed"
                            >
                                <input
                                    type="checkbox"
                                    checked={(editando.permissoes & p.valor) !== 0}
                                    disabled={salvando || !podeDar(p.valor)}
                                    onChange={() => setEditando({ ...editando, permissoes: editando.permissoes ^ p.valor })}
                                    className={caixa}
                                />
                                <span>
                                    {p.nome}
                                    <span className="block text-xs text-texto-3">{p.descricao}</span>
                                </span>
                            </label>
                        ))}
                    </fieldset>

                    {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}

                    <div className="flex justify-end gap-2">
                        {editando.id && (
                            <button
                                type="button"
                                disabled={salvando}
                                onClick={() => excluir(editando.id!)}
                                className="mr-auto h-10 rounded-lg px-3 text-sm font-medium text-erro transition-colors hover:bg-erro/10"
                            >
                                {confirmando ? "Excluir mesmo?" : "Excluir"}
                            </button>
                        )}
                        <button type="button" onClick={() => abrirEdicao(null)} className={secundario}>Voltar</button>
                        <button
                            type="submit"
                            disabled={!editando.nome.trim() || salvando}
                            className="h-10 rounded-lg bg-destaque px-4 text-sm font-medium text-white transition-colors hover:bg-destaque-hover disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Salvar
                        </button>
                    </div>
                </form>
            ) : (
                <div className="flex flex-col gap-4">
                    <h2 id="titulo-cargos" className="break-words font-titulo text-xl font-medium">Cargos de {membro.nome}</h2>

                    {carregando && <p className="text-sm text-texto-3">Carregando…</p>}
                    {!carregando && !erro && cargos.length === 0 && (
                        <p className="text-sm text-texto-3">Nenhum cargo ainda</p>
                    )}

                    {cargos.length > 0 && (
                        <div className="flex max-h-60 flex-col gap-0.5 overflow-y-auto">
                            {cargos.map((cargo) => {
                                const tem = membro.cargos.some((c) => c.id === cargo.id);
                                return (
                                    <div key={cargo.id} className="flex shrink-0 items-center gap-1 rounded-md pr-1 transition-colors hover:bg-elevado">
                                        <label className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center gap-3 pl-2 text-sm has-disabled:cursor-not-allowed">
                                            <input
                                                type="checkbox"
                                                checked={tem}
                                                disabled={salvando || !podeDar(cargo.permissoes)}
                                                onChange={() => salvar(() => (tem ? removerCargo : atribuirCargo)(servidor.id, cargo.id, membro.id))}
                                                className={caixa}
                                            />
                                            <span className="truncate" title={cargo.nome}>{cargo.nome}</span>
                                        </label>
                                        {podeDar(cargo.permissoes) && (
                                            <button
                                                type="button"
                                                aria-label={`Editar cargo ${cargo.nome}`}
                                                title="Editar cargo"
                                                onClick={() => abrirEdicao(cargo)}
                                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-texto-3 transition-colors hover:text-texto"
                                            >
                                                <Pencil size={16} strokeWidth={1.5} />
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}

                    <div className="flex justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => abrirEdicao({ nome: "", permissoes: 0 })}
                            className="h-10 rounded-lg bg-destaque px-4 text-sm font-medium text-white transition-colors hover:bg-destaque-hover"
                        >
                            Criar cargo
                        </button>
                        <button type="button" onClick={() => dialogo.current?.close()} className={secundario}>Fechar</button>
                    </div>
                </div>
            )}
        </dialog>
    );
}
