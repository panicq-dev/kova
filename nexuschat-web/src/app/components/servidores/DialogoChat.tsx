"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Categoria } from "@/services/servidorService";

const campo = "h-11 w-full rounded-lg border border-linha bg-fundo px-3 text-sm outline-none focus:border-destaque";

export type Editado = { tipo: "chat" | "categoria"; id?: string; nome: string; categoriaId: string | null };

// Cria (sem id) ou edita um chat ou uma categoria.
export default function DialogoChat({
    inicial,
    categorias,
    onSalvar,
    onExcluir,
    onFechar,
}: {
    inicial: Editado;
    categorias: Categoria[];
    onSalvar: (editado: Editado) => Promise<void>;
    onExcluir: (editado: Editado) => Promise<void>;
    onFechar: () => void;
}) {
    const [nome, setNome] = useState(inicial.nome);
    const [categoriaId, setCategoriaId] = useState(inicial.categoriaId);
    const [confirmando, setConfirmando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const dialogo = useRef<HTMLDialogElement>(null);
    const ehChat = inicial.tipo === "chat";

    useEffect(() => { dialogo.current?.showModal(); }, []);

    async function executar(acao: () => Promise<void>) {
        if (salvando) return;
        setSalvando(true);
        setErro("");
        try {
            await acao();
            dialogo.current?.close();
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível salvar.");
            setSalvando(false);
        }
    }

    function enviar(e: FormEvent) {
        e.preventDefault();
        if (nome.trim()) executar(() => onSalvar({ ...inicial, nome: nome.trim(), categoriaId }));
    }

    return (
        <dialog
            ref={dialogo}
            onClose={onFechar}
            aria-labelledby="titulo-chat"
            className="m-auto w-[min(380px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
        >
            <form onSubmit={enviar} className="flex flex-col gap-4">
                <h2 id="titulo-chat" className="font-titulo text-xl font-medium">
                    {inicial.id ? "Editar" : "Criar"} {inicial.tipo}
                </h2>

                <input
                    type="text"
                    aria-label={ehChat ? "Nome do chat" : "Nome da categoria"}
                    placeholder={ehChat ? "Nome do chat" : "Nome da categoria"}
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    maxLength={120}
                    autoComplete="off"
                    autoFocus
                    className={campo}
                />

                {ehChat && categorias.length > 0 && (
                    <label className="flex flex-col gap-1.5 text-xs font-medium text-texto-3">
                        Categoria
                        <select
                            value={categoriaId ?? ""}
                            onChange={(e) => setCategoriaId(e.target.value || null)}
                            className={`${campo} font-normal text-texto scheme-dark`}
                        >
                            <option value="">Sem categoria</option>
                            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                        </select>
                    </label>
                )}

                {confirmando && (
                    <p role="alert" className="text-sm text-texto-2">
                        {ehChat
                            ? "Todas as mensagens deste chat serão apagadas. Não dá para desfazer."
                            : "Os chats desta categoria continuam no servidor, sem categoria."}
                    </p>
                )}
                {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}

                <div className="flex justify-end gap-2">
                    {inicial.id && (
                        <button
                            type="button"
                            disabled={salvando}
                            onClick={() => (confirmando ? executar(() => onExcluir(inicial)) : setConfirmando(true))}
                            className="mr-auto h-10 rounded-lg px-3 text-sm font-medium text-erro transition-colors hover:bg-erro/10"
                        >
                            {confirmando ? "Excluir mesmo?" : "Excluir"}
                        </button>
                    )}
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
                        {inicial.id ? "Salvar" : "Criar"}
                    </button>
                </div>
            </form>
        </dialog>
    );
}
