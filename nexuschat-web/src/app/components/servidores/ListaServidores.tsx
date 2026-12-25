"use client";

import { FormEvent, useRef, useState } from "react";
import { Camera, Plus, X } from "lucide-react";
import { corDoNome } from "../Avatar";
import ContadorMencoes, { somarMencoes } from "../ContadorMencoes";
import { MencoesDoChat } from "@/services/mencaoService";
import { criarServidor, Servidor } from "@/services/servidorService";

export default function ListaServidores({
    servidores,
    mencoes,
    ativoId,
    onSelecionar,
    onCriar,
}: {
    servidores: Servidor[];
    mencoes: MencoesDoChat[];
    ativoId?: string;
    onSelecionar: (servidor: Servidor) => void;
    onCriar: (servidor: Servidor) => void;
}) {
    const [nome, setNome] = useState("");
    const [criando, setCriando] = useState(false);
    const [erro, setErro] = useState("");
    const dialogo = useRef<HTMLDialogElement>(null);

    function abrir() {
        setNome(`Servidor de ${localStorage.getItem("nexus_username") ?? ""}`.trim().slice(0, 50));
        dialogo.current?.showModal();
    }

    async function criar(e: FormEvent) {
        e.preventDefault();
        if (!nome.trim() || criando) return;

        setCriando(true);
        setErro("");
        try {
            onCriar(await criarServidor(nome.trim()));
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
                        className="relative rounded-2xl border-2 border-transparent aria-[current=true]:border-texto"
                    >
                        <div
                            className="flex h-12 w-12 items-center justify-center rounded-2xl font-titulo text-lg font-medium text-fundo"
                            style={{ backgroundColor: corDoNome(s.nome) }}
                        >
                            {s.nome.charAt(0).toUpperCase()}
                        </div>
                        <ContadorMencoes
                            total={somarMencoes(mencoes.filter((m) => m.servidorId === s.id))}
                            className="absolute -bottom-0.5 -right-0.5 ring-2 ring-fundo"
                        />
                    </button>
                ))}
            </div>

            <button
                type="button"
                aria-label="Criar servidor"
                title="Criar servidor"
                onClick={abrir}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-superficie text-texto-2 transition-colors hover:bg-destaque hover:text-white"
            >
                <Plus size={20} strokeWidth={1.5} />
            </button>

            {/* <dialog> nativo: já centraliza, prende o foco e fecha com Esc */}
            <dialog
                ref={dialogo}
                onClose={() => setErro("")}
                aria-labelledby="titulo-novo-servidor"
                className="m-auto w-[min(440px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel text-texto backdrop:bg-black/60"
            >
                <form onSubmit={criar} className="relative flex flex-col gap-6 p-6">
                    <button
                        type="button"
                        aria-label="Fechar"
                        onClick={() => dialogo.current?.close()}
                        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md text-texto-3 transition-colors hover:text-texto"
                    >
                        <X size={20} strokeWidth={1.5} />
                    </button>

                    <div className="px-4 pt-2 text-center">
                        <h2 id="titulo-novo-servidor" className="font-titulo text-2xl font-medium">Personalize o seu servidor</h2>
                        <p className="mt-2 text-sm text-texto-2">
                            Deixe seu novo servidor com a sua cara dando um nome e um ícone a ele. Se quiser, é possível mudar depois.
                        </p>
                    </div>

                    {/* shortcut: só representa a imagem, não envia nada; trocar por um campo de arquivo quando a API guardar ícones. */}
                    <div aria-hidden="true" className="relative mx-auto flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-dashed border-texto-3 text-texto-2">
                        <Camera size={24} strokeWidth={1.5} />
                        <span className="text-[11px] font-medium">Enviar</span>
                        <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-destaque text-white">
                            <Plus size={16} strokeWidth={2} />
                        </span>
                    </div>

                    <div className="flex flex-col gap-2">
                        <label htmlFor="nome-novo-servidor" className="text-sm font-medium">
                            Nome do servidor <span aria-hidden="true" className="text-erro">*</span>
                        </label>
                        <input
                            id="nome-novo-servidor"
                            type="text"
                            required
                            value={nome}
                            onChange={(e) => setNome(e.target.value)}
                            maxLength={50}
                            autoComplete="off"
                            autoFocus
                            className="h-11 w-full rounded-lg border border-linha bg-fundo px-3 text-sm outline-none focus:border-destaque"
                        />
                    </div>

                    {erro && <p role="alert" className="w-full text-sm text-erro">{erro}</p>}

                    <div className="flex justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => dialogo.current?.close()}
                            className="h-10 rounded-lg px-2 text-sm font-medium text-texto-2 transition-colors hover:bg-elevado hover:text-texto"
                        >
                            Voltar
                        </button>
                        <button
                            type="submit"
                            disabled={!nome.trim() || criando}
                            className="h-10 rounded-lg bg-destaque px-8 text-sm font-medium text-white transition-colors hover:bg-destaque-hover disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {criando ? "Criando…" : "Criar"}
                        </button>
                    </div>
                </form>
            </dialog>
        </>
    );
}
