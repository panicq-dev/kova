'use client';

import { FormEvent, useState } from "react";
import { buscarUsuario } from "@/services/usuarioService";
import { enviarPedidoAmizade } from "@/services/amigoService";
import { UsuarioResponse } from "@/types/usuario";

export default function BuscarAmigo() {
    const [nome, setNome] = useState("");
    const [usuario, setUsuario] = useState<UsuarioResponse | null>(null);
    const [carregandoBusca, setCarregandoBusca] = useState(false);
    const [erroBusca, setErroBusca] = useState("");
    const [pesquisou, setPesquisou] = useState(false);

    // Estados de envio de solicitação
    const [enviandoPedido, setEnviandoPedido] = useState(false);
    const [pedidoEnviado, setPedidoEnviado] = useState(false);
    const [mensagemSucesso, setMensagemSucesso] = useState("");
    const [erroEnvio, setErroEnvio] = useState("");

    const usuarioLogado = typeof window !== "undefined" ? localStorage.getItem("nexus_username") : null;
    const ehProprioUsuario = usuario && usuarioLogado && usuario.nomeDeUsuario.toLowerCase() === usuarioLogado.toLowerCase();

    async function handleBuscarUsuario(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!nome.trim()) return;

        setCarregandoBusca(true);
        setErroBusca("");
        setErroEnvio("");
        setMensagemSucesso("");
        setPedidoEnviado(false);
        setUsuario(null);
        setPesquisou(true);

        try {
            const resultado = await buscarUsuario(nome.trim());
            setUsuario(resultado);
        } catch (error) {
            const mensagem = error instanceof Error ? error.message : "";

            if (mensagem.includes("404")) {
                setErroBusca("Nenhum usuário encontrado com esse nome.");
            } else {
                setErroBusca("Não foi possível realizar a pesquisa. Verifique se o servidor está ativo.");
            }
        } finally {
            setCarregandoBusca(false);
        }
    }

    async function handleEnviarPedido(destinatarioId: string) {
        setEnviandoPedido(true);
        setErroEnvio("");
        setMensagemSucesso("");

        try {
            const resposta = await enviarPedidoAmizade(destinatarioId);
            setPedidoEnviado(true);
            setMensagemSucesso(resposta.mensagem || "Solicitação de amizade enviada com sucesso!");
        } catch (error) {
            const mensagem = error instanceof Error ? error.message : "Erro ao enviar pedido de amizade.";
            setErroEnvio(mensagem);
        } finally {
            setEnviandoPedido(false);
        }
    }

    return (
        <section className="w-full max-w-xl rounded-2xl border border-white/[0.08] bg-[#1d1929] p-5 sm:p-7 shadow-xl">
            <div className="mb-6">
                <h2 className="text-lg font-semibold text-[#ece9f5]">
                    Adicionar amigos
                </h2>
                <p className="mt-1 text-sm text-[#9891a9]">
                    Pesquise pelo nome de usuário para enviar um pedido de amizade.
                </p>
            </div>

            <form onSubmit={handleBuscarUsuario}>
                <label
                    htmlFor="nomeUsuario"
                    className="mb-2 block text-sm font-medium text-[#d8d2e5]"
                >
                    Nome de usuário
                </label>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                        id="nomeUsuario"
                        type="text"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        placeholder="Digite o nome de usuário..."
                        autoComplete="off"
                        className="h-11 min-w-0 flex-1 rounded-lg border border-white/[0.08] bg-[#15121f] px-4 text-sm text-[#ece9f5] outline-none transition placeholder:text-[#706980] focus:border-[#8b6cf0] focus:ring-2 focus:ring-[#8b6cf0]/20"
                    />

                    <button
                        type="submit"
                        disabled={carregandoBusca || !nome.trim()}
                        className="flex h-11 items-center justify-center gap-2 rounded-lg bg-[#8b6cf0] px-6 text-sm font-semibold text-white transition hover:bg-[#7a5bdc] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {carregandoBusca ? (
                            <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                <span>Buscando...</span>
                            </>
                        ) : (
                            "Pesquisar"
                        )}
                    </button>
                </div>
            </form>

            <div className="mt-6 border-t border-white/[0.07] pt-5">
                <h3 className="mb-4 text-sm font-semibold text-[#d8d2e5]">
                    Resultados
                </h3>

                {!pesquisou && !carregandoBusca && (
                    <p className="py-6 text-center text-sm text-[#817990]">
                        Pesquise um usuário para visualizar os resultados.
                    </p>
                )}

                {carregandoBusca && (
                    <div className="flex items-center justify-center gap-3 py-6">
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#8b6cf0]/20 border-t-[#8b6cf0]" />
                        <span className="text-sm text-[#9891a9]">
                            Buscando usuário...
                        </span>
                    </div>
                )}

                {!carregandoBusca && erroBusca && (
                    <div className="rounded-lg border border-red-500/20 bg-red-400/[0.08] px-4 py-3 text-center text-sm text-[#f0838f]">
                        {erroBusca}
                    </div>
                )}

                {!carregandoBusca && usuario && (
                    <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-4 rounded-xl border border-white/[0.07] bg-[#15121f] p-4 sm:flex-row sm:items-center sm:justify-between transition hover:border-white/[0.12]">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8b6cf0] to-[#5a3ab8] font-bold text-white shadow-md">
                                    {usuario.nomeDeUsuario.charAt(0).toUpperCase()}
                                </div>

                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="truncate text-sm font-semibold text-[#ece9f5]">
                                            {usuario.nomeDeUsuario}
                                        </p>
                                        {ehProprioUsuario && (
                                            <span className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-[#b4aecb]">
                                                Você
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-[#817990]">
                                        Usuário do NexusChat
                                    </p>
                                </div>
                            </div>

                            {/* Botão de Enviar Pedido com múltiplos estados */}
                            {ehProprioUsuario ? (
                                <button
                                    type="button"
                                    disabled
                                    className="h-9 shrink-0 cursor-not-allowed rounded-lg border border-white/10 bg-white/[0.04] px-4 text-xs font-medium text-[#706980]"
                                >
                                    Seu perfil
                                </button>
                            ) : pedidoEnviado ? (
                                <div className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 text-xs font-semibold text-emerald-300">
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                    </svg>
                                    <span>Pedido Enviado</span>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => handleEnviarPedido(usuario.id)}
                                    disabled={enviandoPedido}
                                    className="flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#8b6cf0] px-4 text-xs font-semibold text-white transition hover:bg-[#7a5bdc] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 shadow-sm"
                                >
                                    {enviandoPedido ? (
                                        <>
                                            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                            <span>Enviando...</span>
                                        </>
                                    ) : (
                                        <>
                                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                                            </svg>
                                            <span>Adicionar Amigo</span>
                                        </>
                                    )}
                                </button>
                            )}
                        </div>

                        {/* Mensagem de Sucesso */}
                        {mensagemSucesso && (
                            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.08] px-3.5 py-2.5 text-xs text-emerald-300 animate-in fade-in duration-200">
                                <svg className="h-4 w-4 shrink-0 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>{mensagemSucesso}</span>
                            </div>
                        )}

                        {/* Mensagem de Erro no Envio */}
                        {erroEnvio && (
                            <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-400/[0.08] px-3.5 py-2.5 text-xs text-[#f0838f] animate-in fade-in duration-200">
                                <svg className="h-4 w-4 shrink-0 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>{erroEnvio}</span>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
