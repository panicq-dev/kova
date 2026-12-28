"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Hash, Volume2 } from "lucide-react";
import { Categoria } from "@/services/servidorService";

const campo = "h-11 w-full rounded-lg border border-linha bg-fundo px-3 text-sm outline-none focus:border-destaque";

export type Editado = { tipo: "chat" | "categoria"; id?: string; nome: string; categoriaId: string | null; ehDeVoz?: boolean };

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
    const [ehDeVoz, setEhDeVoz] = useState(inicial.ehDeVoz ?? false);
    const [confirmando, setConfirmando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const dialogo = useRef<HTMLDialogElement>(null);
    const ehChat = inicial.tipo === "chat";
    // criado pelo + de uma categoria: ela já está escolhida
    const naCategoria = inicial.id ? undefined : categorias.find((c) => c.id === inicial.categoriaId);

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
        if (nome.trim()) executar(() => onSalvar({ ...inicial, nome: nome.trim(), categoriaId, ehDeVoz }));
    }

    return (
        <dialog
            ref={dialogo}
            onClose={onFechar}
            aria-labelledby="titulo-chat"
            className="m-auto w-[min(380px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
        >
            <form onSubmit={enviar} className="flex flex-col gap-4">
                <h2 id="titulo-chat" className="wrap-anywhere font-titulo text-xl font-medium">
                    {inicial.id ? "Editar" : "Criar"} {inicial.tipo}{naCategoria && ` em ${naCategoria.nome}`}
                </h2>

                {ehChat && !inicial.id && (
                    <div role="radiogroup" aria-label="Tipo de chat" className="grid grid-cols-2 gap-2">
                        {[{ voz: false, rotulo: "Texto", Icone: Hash }, { voz: true, rotulo: "Voz", Icone: Volume2 }].map(({ voz, rotulo, Icone }) => (
                            <label key={rotulo} className="flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-linha px-3 text-sm font-medium text-texto-2 has-checked:border-destaque has-checked:text-texto has-focus-visible:outline-2">
                                <input type="radio" name="tipo-chat" checked={ehDeVoz === voz} onChange={() => setEhDeVoz(voz)} className="sr-only" />
                                <Icone size={16} strokeWidth={1.5} />
                                {rotulo}
                            </label>
                        ))}
                    </div>
                )}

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

                {ehChat && !naCategoria && categorias.length > 0 && (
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
                        {ehDeVoz
                            ? "O canal de voz será excluído. Não dá para desfazer."
                            : ehChat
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
