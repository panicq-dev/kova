'use client';

import { ReactNode, useState } from "react";
import { Check, MessageCircle, Phone, Users, X } from "lucide-react";
import { aceitarPedido, PedidoAmizade, recusarPedido } from "@/services/amigoService";
import { AmigoResponse, Status, STATUS, Visual } from "@/types/usuario";
import Avatar from "../Avatar";
import BotaoVoltar from "../BotaoVoltar";
import Contador from "../Contador";
import { AbrirPerfil } from "../PerfilUsuario";
import BuscarAmigo from "./BuscarAmigo";

type Aba = "online" | "todos" | "pendentes" | "adicionar";

const botao = "flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-elevado text-texto-2 transition-colors disabled:opacity-50";

function Grupo({ titulo, total, vazio, children }: { titulo: string; total: number; vazio: string; children: ReactNode }) {
    return (
        <section>
            <h2 className="text-xs font-medium text-texto-3">{titulo} <span className="tabular-nums">({total})</span></h2>
            {total === 0 ? <p className="mt-3 text-sm text-texto-3">{vazio}</p> : <ul className="mt-3 flex flex-col gap-2">{children}</ul>}
        </section>
    );
}

function Linha({ id, nome, visual, detalhe, status, onAbrirPerfil, children }: {
    id: string;
    nome: string;
    visual: Visual;
    detalhe: string;
    status?: Status;
    onAbrirPerfil: AbrirPerfil;
    children: ReactNode;
}) {
    return (
        <li className="flex h-16 items-center gap-2 rounded-lg border border-linha bg-painel px-4">
            <button type="button" title={`Ver perfil de ${nome}`} onClick={(e) => onAbrirPerfil({ id, nome }, e.currentTarget)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <Avatar nome={nome} visual={visual} tamanho={36} status={status} />
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{nome}</span>
                    <span className="block truncate text-xs text-texto-3">{detalhe}</span>
                </span>
            </button>
            {children}
        </li>
    );
}

export default function TelaAmigos({ amigos, pedidos, carregando, onConversar, onLigar, onAbrirPerfil, onMudar, onVoltar }: {
    amigos: AmigoResponse[];
    pedidos: PedidoAmizade[];
    carregando: boolean;
    onConversar: (amigo: AmigoResponse) => void;
    onLigar: (amigo: AmigoResponse) => void;
    onAbrirPerfil: AbrirPerfil;
    onMudar: () => void;
    onVoltar: () => void;
}) {
    const recebidos = pedidos.filter((p) => !p.enviado);
    const enviados = pedidos.filter((p) => p.enviado);
    const online = amigos.filter((a) => a.status !== Status.Offline);

    const [aba, setAba] = useState<Aba>(recebidos.length > 0 ? "pendentes" : "online");
    const [respondendo, setRespondendo] = useState<string | null>(null);
    const [erro, setErro] = useState("");

    async function responder(pedido: PedidoAmizade, aceitar: boolean) {
        setErro("");
        setRespondendo(pedido.amizadeId);
        try {
            await (aceitar ? aceitarPedido : recusarPedido)(pedido.amizadeId);
        } catch (e) {
            setErro(e instanceof Error ? e.message : "Não foi possível responder o pedido");
        }
        setRespondendo(null);
        onMudar();
    }

    const abas: { id: Aba; nome: string }[] = [
        { id: "online", nome: "Online" },
        { id: "todos", nome: "Todos" },
        { id: "pendentes", nome: "Pendentes" },
        { id: "adicionar", nome: "Adicionar" },
    ];

    const linhaDoPedido = (p: PedidoAmizade) => (
        <Linha key={p.amizadeId} id={p.usuarioId} nome={p.nome} visual={p} detalhe={`${p.enviado ? "Enviado" : "Recebido"} em ${new Date(p.criadoEm).toLocaleDateString("pt-BR")}`} onAbrirPerfil={onAbrirPerfil}>
            {!p.enviado && (
                <button type="button" aria-label={`Aceitar pedido de ${p.nome}`} title="Aceitar" disabled={respondendo === p.amizadeId} onClick={() => responder(p, true)} className={`${botao} hover:bg-online hover:text-fundo`}>
                    <Check size={16} strokeWidth={1.5} />
                </button>
            )}
            <button type="button" aria-label={p.enviado ? `Cancelar pedido para ${p.nome}` : `Recusar pedido de ${p.nome}`} title={p.enviado ? "Cancelar pedido" : "Recusar"} disabled={respondendo === p.amizadeId} onClick={() => responder(p, false)} className={`${botao} hover:bg-erro hover:text-fundo`}>
                <X size={16} strokeWidth={1.5} />
            </button>
        </Linha>
    );

    const listaDeAmigos = aba === "online" ? online : amigos;

    return (
        <div className="flex h-full flex-col bg-fundo">
            <header className="flex h-12 shrink-0 items-center gap-2 border-b border-linha px-4">
                <BotaoVoltar onVoltar={onVoltar} />
                <Users size={18} strokeWidth={1.5} className="shrink-0 text-texto-3 max-md:hidden" />
                <h1 className="mr-2 text-sm font-medium max-md:sr-only">Amigos</h1>
                <nav aria-label="Amigos" className="flex min-w-0 gap-1 overflow-x-auto">
                    {abas.map(({ id, nome }) => (
                        <button
                            key={id}
                            type="button"
                            aria-current={aba === id ? "page" : undefined}
                            onClick={() => { setAba(id); setErro(""); }}
                            className="flex h-8 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium text-texto-2 transition-colors hover:bg-superficie hover:text-texto aria-[current=page]:bg-elevado aria-[current=page]:text-texto max-md:px-2"
                        >
                            {nome}
                            {id === "pendentes" && <Contador total={recebidos.length} um="pedido recebido" varios="pedidos recebidos" />}
                        </button>
                    ))}
                </nav>
            </header>

            <div className="flex-1 overflow-y-auto">
                <div className="flex max-w-2xl flex-col gap-8 p-8 max-md:p-4">
                    {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}

                    {aba === "adicionar" ? (
                        <BuscarAmigo amigos={amigos} pedidos={pedidos} onResponder={responder} onMudar={onMudar} />
                    ) : carregando ? (
                        <p className="text-sm text-texto-3">Carregando…</p>
                    ) : aba === "pendentes" ? (
                        <>
                            <Grupo titulo="Recebidos" total={recebidos.length} vazio="Nenhum pedido recebido">{recebidos.map(linhaDoPedido)}</Grupo>
                            <Grupo titulo="Enviados" total={enviados.length} vazio="Nenhum pedido enviado aguardando resposta">{enviados.map(linhaDoPedido)}</Grupo>
                        </>
                    ) : (
                        <Grupo titulo={aba === "online" ? "Online" : "Todos os amigos"} total={listaDeAmigos.length} vazio={amigos.length === 0 ? "Você ainda não tem amigos. Procure alguém na aba Adicionar." : "Nenhum amigo online agora"}>
                            {listaDeAmigos.map((a) => (
                                <Linha key={a.id} id={a.id} nome={a.nome} visual={a} status={a.status} detalhe={a.recado || STATUS[a.status].nome} onAbrirPerfil={onAbrirPerfil}>
                                    <button type="button" aria-label={`Conversar com ${a.nome}`} title="Conversar" onClick={() => onConversar(a)} className={`${botao} hover:bg-destaque hover:text-white`}>
                                        <MessageCircle size={16} strokeWidth={1.5} />
                                    </button>
                                    <button type="button" aria-label={`Ligar para ${a.nome}`} title="Ligar" onClick={() => onLigar(a)} className={`${botao} hover:bg-destaque hover:text-white`}>
                                        <Phone size={16} strokeWidth={1.5} />
                                    </button>
                                </Linha>
                            ))}
                        </Grupo>
                    )}
                </div>
            </div>
        </div>
    );
}
