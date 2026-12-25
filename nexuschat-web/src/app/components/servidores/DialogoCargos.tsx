"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
    Cargo, CargoEditado, excluirCargo, listarCargos, ordenarCargos, PERMISSOES, podeMexer, salvarCargo, Servidor,
} from "@/services/servidorService";

const secundario = "h-10 rounded-lg px-4 text-sm font-medium text-texto-2 transition-colors hover:bg-elevado hover:text-texto";
const botaoOrdem = "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-texto-3 transition-colors hover:text-texto disabled:cursor-not-allowed disabled:opacity-30";

const CORES = ["#1abc9c", "#2ecc71", "#3498db", "#9b59b6", "#e91e63", "#f1c40f", "#e67e22", "#e74c3c", "#99aab5"];
const ICONES = ["👑", "🛡️", "⭐", "🔥", "💎", "🎮", "🎵", "🤖"];
const NOVO: CargoEditado = { nome: "", permissoes: 0, cor: "#99aab5", icone: null };

// Fica com o último emoji digitado; letras e outros textos são ignorados.
function ultimoEmoji(texto: string): string | null {
    const partes = [...new Intl.Segmenter("pt-BR", { granularity: "grapheme" }).segment(texto)].map((p) => p.segment);
    return partes.filter((p) => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(p)).at(-1) ?? null;
}

// Cria, configura e ordena os cargos do servidor.
export default function DialogoCargos({
    servidor,
    onMudar,
    onFechar,
}: {
    servidor: Servidor;
    onMudar: () => Promise<void>;
    onFechar: () => void;
}) {
    const [cargos, setCargos] = useState<Cargo[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [editando, setEditando] = useState<CargoEditado | null>(null);
    const [confirmando, setConfirmando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const dialogo = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        dialogo.current?.showModal();
        listarCargos(servidor.id)
            .then((salvos) => {
                setCargos(salvos);
                if (salvos.length === 0) setEditando(NOVO); // sem nenhum, já abre criando
            })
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

    function abrirEdicao(cargo: CargoEditado | null) {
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

    function mover(de: number, para: number) {
        const ids = cargos.map((c) => c.id);
        ids.splice(para, 0, ...ids.splice(de, 1));
        salvar(() => ordenarCargos(servidor.id, ids));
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
            className="m-auto w-[min(440px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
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

                    <fieldset>
                        <legend className="mb-2 text-xs font-medium text-texto-3">Cor</legend>
                        <div className="flex flex-wrap items-center gap-2">
                            {CORES.map((cor) => (
                                <button
                                    key={cor}
                                    type="button"
                                    aria-label={`Cor ${cor}`}
                                    aria-pressed={editando.cor === cor}
                                    onClick={() => setEditando({ ...editando, cor })}
                                    style={{ backgroundColor: cor }}
                                    className="h-7 w-7 rounded-full ring-offset-2 ring-offset-painel aria-pressed:ring-2 aria-pressed:ring-texto"
                                />
                            ))}
                            <input
                                type="color"
                                aria-label="Outra cor"
                                title="Outra cor"
                                value={editando.cor}
                                onChange={(e) => setEditando({ ...editando, cor: e.target.value })}
                                className="h-8 w-12 cursor-pointer rounded-md border border-linha bg-fundo p-1"
                            />
                        </div>
                    </fieldset>

                    <fieldset>
                        <legend className="mb-2 text-xs font-medium text-texto-3">Ícone (opcional)</legend>
                        <div className="flex flex-wrap items-center gap-1">
                            <input
                                type="text"
                                aria-label="Emoji do cargo"
                                title="Digite ou cole qualquer emoji (Windows + ponto)"
                                placeholder="Emoji"
                                value={editando.icone ?? ""}
                                onChange={(e) => setEditando({ ...editando, icone: ultimoEmoji(e.target.value) })}
                                autoComplete="off"
                                className="mr-1 h-9 w-16 rounded-lg border border-linha bg-fundo px-2 text-center text-sm outline-none focus:border-destaque"
                            />
                            {ICONES.map((icone) => (
                                <button
                                    key={icone}
                                    type="button"
                                    aria-label={`Ícone ${icone}`}
                                    aria-pressed={editando.icone === icone}
                                    onClick={() => setEditando({ ...editando, icone: editando.icone === icone ? null : icone })}
                                    className="h-9 w-9 rounded-md transition-colors hover:bg-elevado aria-pressed:bg-elevado"
                                >
                                    {icone}
                                </button>
                            ))}
                        </div>
                    </fieldset>

                    <p className="truncate rounded-lg bg-fundo px-3 py-2 text-sm font-medium" style={{ color: editando.cor }}>
                        {editando.icone} {editando.nome.trim() || "Nome do cargo"}
                    </p>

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
                                    disabled={salvando || !podeMexer(servidor, p.valor)}
                                    onChange={() => setEditando({ ...editando, permissoes: editando.permissoes ^ p.valor })}
                                    className="h-4 w-4 shrink-0 accent-destaque scheme-dark disabled:opacity-50"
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
                    <div>
                        <h2 id="titulo-cargos" className="font-titulo text-xl font-medium">Cargos</h2>
                        {cargos.length > 1 && (
                            <p className="mt-1 text-xs text-texto-3">Quem tem vários cargos aparece com a cor e no grupo do que está mais acima.</p>
                        )}
                    </div>

                    {carregando && <p className="text-sm text-texto-3">Carregando…</p>}
                    {!carregando && !erro && cargos.length === 0 && (
                        <p className="text-sm text-texto-3">Nenhum cargo ainda</p>
                    )}

                    {cargos.length > 0 && (
                        <div className="flex max-h-80 flex-col gap-0.5 overflow-y-auto">
                            {cargos.map((cargo, i) => (
                                <div key={cargo.id} className="flex shrink-0 items-center rounded-md pr-1 transition-colors hover:bg-elevado">
                                    <button
                                        type="button"
                                        title={cargo.nome}
                                        disabled={!podeMexer(servidor, cargo.permissoes)}
                                        onClick={() => abrirEdicao(cargo)}
                                        className="flex min-h-10 min-w-0 flex-1 items-center gap-3 pl-2 text-left text-sm font-medium disabled:cursor-not-allowed"
                                        style={{ color: cargo.cor }}
                                    >
                                        <span className="w-5 shrink-0 text-center">
                                            {cargo.icone ?? <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: cargo.cor }} />}
                                        </span>
                                        <span className="truncate">{cargo.nome}</span>
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`Subir ${cargo.nome}`}
                                        title="Subir"
                                        disabled={salvando || i === 0}
                                        onClick={() => mover(i, i - 1)}
                                        className={botaoOrdem}
                                    >
                                        <ChevronUp size={16} strokeWidth={1.5} />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`Descer ${cargo.nome}`}
                                        title="Descer"
                                        disabled={salvando || i === cargos.length - 1}
                                        onClick={() => mover(i, i + 1)}
                                        className={botaoOrdem}
                                    >
                                        <ChevronDown size={16} strokeWidth={1.5} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}

                    <div className="flex justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => abrirEdicao(NOVO)}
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
