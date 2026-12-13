"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { corDoNome } from "../Avatar";
import { criarServidor, listarServidores, Servidor } from "@/services/servidorService";

function IconeServidor({ nome, className }: { nome: string; className: string }) {
    return (
        <div
            className={`flex shrink-0 items-center justify-center rounded-2xl font-titulo font-medium ${className}`}
            style={nome ? { backgroundColor: corDoNome(nome), color: "var(--color-fundo)" } : undefined}
        >
            {nome ? nome.charAt(0).toUpperCase() : <Plus size={24} strokeWidth={1.5} />}
        </div>
    );
}

export default function ListaServidores({
    ativoId,
    onSelecionar,
}: {
    ativoId?: string;
    onSelecionar: (servidor: Servidor) => void;
}) {
    const [servidores, setServidores] = useState<Servidor[]>([]);
    const [nome, setNome] = useState("");
    const [criando, setCriando] = useState(false);
    const [erro, setErro] = useState("");
    const dialogo = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        // concat: não apaga um servidor criado antes de a lista chegar
        listarServidores()
            .then((salvos) => setServidores((atuais) => [...salvos, ...atuais.filter((a) => !salvos.some((x) => x.id === a.id))]))
            .catch(console.error);
    }, []);

    async function criar(e: FormEvent) {
        e.preventDefault();
        if (!nome.trim() || criando) return;

        setCriando(true);
        setErro("");
        try {
            const novo = await criarServidor(nome.trim());
            setServidores((atuais) => [...atuais, novo]);
            onSelecionar(novo);
            dialogo.current?.close();
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível criar o servidor.");
        } finally {
            setCriando(false);
        }
    }

    return (
        <>
            <div className="flex min-h-0 flex-col items-center gap-2 overflow-y-auto">
                {servidores.map((s) => (
                    <button
                        key={s.id}
                        type="button"
                        aria-label={s.nome}
                        title={s.nome}
                        aria-current={ativoId === s.id}
                        onClick={() => onSelecionar(s)}
                        className="rounded-2xl border-2 border-transparent aria-[current=true]:border-texto"
                    >
                        <IconeServidor nome={s.nome} className="h-12 w-12 text-lg" />
                    </button>
                ))}
            </div>

            <button
                type="button"
                aria-label="Criar servidor"
                title="Criar servidor"
                onClick={() => dialogo.current?.showModal()}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-superficie text-texto-2 transition-colors hover:bg-destaque hover:text-white"
            >
                <Plus size={20} strokeWidth={1.5} />
            </button>

            {/* <dialog> nativo: já centraliza, prende o foco e fecha com Esc */}
            <dialog
                ref={dialogo}
                onClose={() => { setNome(""); setErro(""); }}
                aria-labelledby="titulo-novo-servidor"
                className="m-auto w-[min(360px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
            >
                <form onSubmit={criar} className="flex flex-col items-center gap-5">
                    <h2 id="titulo-novo-servidor" className="font-titulo text-xl font-medium">Criar servidor</h2>

                    <IconeServidor nome={nome.trim()} className="h-20 w-20 border border-linha text-3xl text-texto-3" />

                    <input
                        type="text"
                        aria-label="Nome do servidor"
                        placeholder="Nome do servidor"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        maxLength={50}
                        autoComplete="off"
                        autoFocus
                        className="h-11 w-full rounded-lg border border-linha bg-fundo px-3 text-sm outline-none focus:border-destaque"
                    />

                    {erro && <p role="alert" className="w-full text-sm text-erro">{erro}</p>}

                    <div className="flex w-full justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => dialogo.current?.close()}
                            className="h-10 rounded-lg px-4 text-sm font-medium text-texto-2 transition-colors hover:bg-elevado hover:text-texto"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={!nome.trim() || criando}
                            className="h-10 rounded-lg bg-destaque px-4 text-sm font-medium text-white transition-colors hover:bg-destaque-hover disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {criando ? "Criando…" : "Criar"}
                        </button>
                    </div>
                </form>
            </dialog>
        </>
    );
}
