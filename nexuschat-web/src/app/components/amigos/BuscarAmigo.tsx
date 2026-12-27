'use client';

import { FormEvent, useState } from "react";
import { Check, UserPlus, X } from "lucide-react";
import { buscarUsuario } from "@/services/usuarioService";
import { enviarPedidoAmizade, PedidoAmizade } from "@/services/amigoService";
import { AmigoResponse, UsuarioResponse } from "@/types/usuario";
import Avatar from "../Avatar";

const botao = "flex h-8 items-center gap-2 rounded-md bg-elevado px-3 text-sm font-medium text-texto transition-colors hover:bg-destaque hover:text-white disabled:opacity-50";

export default function BuscarAmigo({ amigos, pedidos, onResponder, onMudar }: {
    amigos: AmigoResponse[];
    pedidos: PedidoAmizade[];
    onResponder: (pedido: PedidoAmizade, aceitar: boolean) => Promise<void>;
    onMudar: () => void;
}) {
    const [nome, setNome] = useState("");
    const [usuario, setUsuario] = useState<UsuarioResponse | null>(null);
    const [carregandoBusca, setCarregandoBusca] = useState(false);
    const [erroBusca, setErroBusca] = useState("");

    const [enviandoPedido, setEnviandoPedido] = useState(false);
    const [erroEnvio, setErroEnvio] = useState("");

    const pedido = pedidos.find((p) => p.usuarioId === usuario?.id);
    const usuarioLogado = typeof window !== "undefined" ? localStorage.getItem("nexus_username") : null;
    const ehProprioUsuario =
        usuario && usuarioLogado && usuario.nomeDeUsuario.toLowerCase() === usuarioLogado.toLowerCase();

    async function handleBuscarUsuario(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!nome.trim()) return;

        setCarregandoBusca(true);
        setErroBusca("");
        setErroEnvio("");
        setUsuario(null);

        try {
            setUsuario(await buscarUsuario(nome.trim()));
        } catch (error) {
            const mensagem = error instanceof Error ? error.message : "";
            setErroBusca(
                mensagem.includes("404")
                    ? "Nenhum usuário com esse nome"
                    : "Não foi possível pesquisar. Verifique se o servidor está ativo."
            );
        } finally {
            setCarregandoBusca(false);
        }
    }

    async function handleEnviarPedido(destinatarioId: string) {
        setEnviandoPedido(true);
        setErroEnvio("");
        try {
            await enviarPedidoAmizade(destinatarioId);
            onMudar();
        } catch (error) {
            setErroEnvio(error instanceof Error ? error.message : "Erro ao enviar pedido de amizade.");
        } finally {
            setEnviandoPedido(false);
        }
    }

    return (
        <section>
            <h2 className="font-titulo text-xl font-medium">Adicionar amigo</h2>
            <p className="mt-1 text-sm text-texto-2">Procure pelo nome de usuário exato</p>

            <form onSubmit={handleBuscarUsuario} className="mt-4 flex h-12 items-center gap-2 rounded-lg border border-linha bg-superficie pl-3 pr-2 transition-colors focus-within:border-destaque">
                <input
                    aria-label="Nome de usuário"
                    type="text"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Nome de usuário"
                    autoComplete="off"
                    className="min-w-0 flex-1 bg-transparent text-sm text-texto outline-none placeholder:text-texto-3"
                />
                <button
                    type="submit"
                    disabled={carregandoBusca || !nome.trim()}
                    className="h-8 rounded-md bg-destaque px-4 text-sm font-medium text-white transition-colors hover:bg-destaque-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {carregandoBusca ? "Buscando…" : "Buscar"}
                </button>
            </form>

            {erroBusca && <p className="mt-3 text-sm text-erro">{erroBusca}</p>}

            {usuario && (
                <div className="mt-4 flex h-16 items-center gap-3 rounded-lg border border-linha bg-painel px-4">
                    <Avatar nome={usuario.nomeDeUsuario} visual={usuario} tamanho={36} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{usuario.nomeDeUsuario}</span>

                    {ehProprioUsuario ? (
                        <span className="text-sm text-texto-3">Você</span>
                    ) : amigos.some((a) => a.id === usuario.id) ? (
                        <span className="flex items-center gap-2 text-sm text-online">
                            <Check size={16} strokeWidth={1.5} /> Amigos
                        </span>
                    ) : pedido?.enviado ? (
                        <>
                            <span className="text-sm text-online">Pedido enviado</span>
                            <button type="button" onClick={() => onResponder(pedido, false)} className={botao}>
                                <X size={16} strokeWidth={1.5} /> Cancelar
                            </button>
                        </>
                    ) : pedido ? (
                        <button type="button" onClick={() => onResponder(pedido, true)} className={botao}>
                            <Check size={16} strokeWidth={1.5} /> Aceitar pedido
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => handleEnviarPedido(usuario.id)}
                            disabled={enviandoPedido}
                            className={botao}
                        >
                            <UserPlus size={16} strokeWidth={1.5} />
                            {enviandoPedido ? "Enviando…" : "Adicionar"}
                        </button>
                    )}
                </div>
            )}

            {erroEnvio && <p className="mt-3 text-sm text-erro">{erroEnvio}</p>}
        </section>
    );
}
