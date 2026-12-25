"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Hash, Plus } from "lucide-react";
import MenuServidor from "./MenuServidor";
import { Chat, criarChat, listarChats, Permissao, pode, Servidor } from "@/services/servidorService";

// Painel lateral do servidor aberto: lista os chats e cria novos.
export default function PainelChats({
    servidor,
    chatAtivo,
    onSelecionar,
    onRenomear,
    onMudarCargos,
}: {
    servidor: Servidor;
    chatAtivo: Chat | null;
    onSelecionar: (chat: Chat) => void;
    onRenomear: (servidor: Servidor) => void;
    onMudarCargos: () => Promise<void>;
}) {
    const [chats, setChats] = useState<Chat[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erroLista, setErroLista] = useState("");
    const [nome, setNome] = useState("");
    const [criando, setCriando] = useState(false);
    const [erro, setErro] = useState("");
    const dialogo = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        listarChats(servidor.id)
            .then((lista) => {
                setChats(lista);
                if (lista[0]) onSelecionar(lista[0]); // abre no chat geral
            })
            .catch(() => setErroLista("Não foi possível carregar os chats"))
            .finally(() => setCarregando(false));
    }, [servidor.id]);

    async function criar(e: FormEvent) {
        e.preventDefault();
        if (!nome.trim() || criando) return;

        setCriando(true);
        setErro("");
        try {
            const novo = await criarChat(nome.trim(), servidor.id);
            setChats((atuais) => [...atuais, novo]);
            onSelecionar(novo);
            dialogo.current?.close();
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível criar o chat.");
        } finally {
            setCriando(false);
        }
    }

    return (
        <>
            <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-linha pl-4 pr-2">
                <h2 className="truncate font-titulo font-medium">{servidor.nome}</h2>
                {servidor.codigoConvite && (
                    <MenuServidor servidor={servidor} codigoConvite={servidor.codigoConvite} onRenomear={onRenomear} onMudarCargos={onMudarCargos} />
                )}
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-2">
                <div className="mb-2 mt-4 flex items-center justify-between pl-2">
                    <p className="text-xs font-medium text-texto-3">Chats</p>
                    {pode(servidor, Permissao.GerenciarChats) && (
                        <button
                            type="button"
                            aria-label="Criar chat"
                            title="Criar chat"
                            onClick={() => dialogo.current?.showModal()}
                            className="flex h-6 w-6 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto"
                        >
                            <Plus size={16} strokeWidth={1.5} />
                        </button>
                    )}
                </div>

                {carregando && <p className="px-2 py-1 text-sm text-texto-3">Carregando…</p>}
                {erroLista && <p role="alert" className="px-2 py-1 text-sm text-erro">{erroLista}</p>}

                <div className="flex flex-col gap-0.5">
                    {chats.map((chat) => (
                        <button
                            key={chat.id}
                            type="button"
                            onClick={() => onSelecionar(chat)}
                            className={`flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm font-medium transition-colors ${
                                chatAtivo?.id === chat.id
                                    ? "bg-elevado text-texto"
                                    : "text-texto-2 hover:bg-superficie hover:text-texto"
                            }`}
                        >
                            <Hash size={16} strokeWidth={1.5} className="shrink-0 text-texto-3" />
                            <span className="truncate">{chat.nome}</span>
                        </button>
                    ))}
                </div>
            </div>

            <dialog
                ref={dialogo}
                onClose={() => { setNome(""); setErro(""); }}
                aria-labelledby="titulo-novo-chat"
                className="m-auto w-[min(360px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
            >
                <form onSubmit={criar} className="flex flex-col gap-4">
                    <h2 id="titulo-novo-chat" className="font-titulo text-xl font-medium">Criar chat</h2>

                    <input
                        type="text"
                        aria-label="Nome do chat"
                        placeholder="Nome do chat"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        maxLength={120}
                        autoComplete="off"
                        autoFocus
                        className="h-11 w-full rounded-lg border border-linha bg-fundo px-3 text-sm outline-none focus:border-destaque"
                    />

                    {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}

                    <div className="flex justify-end gap-2">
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
