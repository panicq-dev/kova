"use client";

import { FormEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown, Pencil, UserPlus } from "lucide-react";
import { enviarPedidoAmizade } from "@/services/amigoService";
import { chatPrivado } from "@/services/chatPrivadoService";
import { Cargo, contarServidoresEmComum } from "@/services/servidorService";
import { buscarUsuarioPorId, salvarPerfil } from "@/services/usuarioService";
import { Status, STATUS } from "@/types/usuario";
import Avatar, { corDoNome } from "./Avatar";
import IconeStatus from "./IconeStatus";

// alvo é o elemento clicado: o perfil abre ao lado dele.
export type AbrirPerfil = (usuario: { id: string; nome: string }, alvo: HTMLElement) => void;

const LARGURA = 300;
const MARGEM = 8;
const campo = "w-full rounded-lg border border-linha bg-superficie px-3 text-sm outline-none transition-colors focus:border-destaque";
const botao = "h-8 rounded-md px-3 text-sm font-medium text-texto-2 transition-colors hover:bg-elevado hover:text-texto disabled:opacity-50";

type Perfil = { bio: string; pronomes: string };

export default function PerfilUsuario({ usuario, posicao, status, recado, cargos = [], souEu, amigo, onMudarStatus, onConversar, onFechar }: {
    usuario: { id: string; nome: string };
    posicao: DOMRect; // do elemento clicado
    status?: Status;
    recado: string;
    cargos?: Cargo[];
    souEu: boolean;
    amigo: boolean;
    onMudarStatus: (status: Status, recado: string) => Promise<void>;
    onConversar?: () => void; // sem valor, a conversa já está aberta
    onFechar: () => void;
}) {
    const dialogo = useRef<HTMLDialogElement>(null);
    const [emComum, setEmComum] = useState<number | null>(null);
    const [dados, setDados] = useState<Perfil | null>(null); // null enquanto não carrega: sem isso, salvar apagaria o atual
    const [rascunho, setRascunho] = useState<Perfil | null>(null); // com valor, está editando
    const [escolhendoStatus, setEscolhendoStatus] = useState(false);
    const [novoRecado, setNovoRecado] = useState(recado);
    const [texto, setTexto] = useState("");
    const [enviando, setEnviando] = useState(false);
    const [pedidoEnviado, setPedidoEnviado] = useState(false);
    const [erro, setErro] = useState("");

    useLayoutEffect(() => {
        const d = dialogo.current!;
        if (!d.open) d.showModal();
        const cabeNaDireita = posicao.right + MARGEM + LARGURA + MARGEM <= window.innerWidth;
        const left = cabeNaDireita ? posicao.right + MARGEM : posicao.left - LARGURA - MARGEM;
        d.style.left = `${Math.max(MARGEM, left)}px`;
        d.style.top = `${Math.max(MARGEM, Math.min(posicao.top, window.innerHeight - d.offsetHeight - MARGEM))}px`;
    }, [posicao, emComum, dados, rascunho, escolhendoStatus, erro]); // o conteúdo pode crescer: reposiciona para não sair da tela

    useEffect(() => {
        buscarUsuarioPorId(usuario.id).then((u) => setDados({ bio: u.bio ?? "", pronomes: u.pronomes ?? "" })).catch(() => setErro("Não foi possível carregar o perfil."));
        if (souEu) return;
        contarServidoresEmComum(usuario.id).then(setEmComum).catch(console.error); // sem a contagem, a linha só não aparece
    }, [usuario.id, souEu]);

    async function adicionar() {
        setEnviando(true);
        setErro("");
        try {
            await enviarPedidoAmizade(usuario.id);
            setPedidoEnviado(true);
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Erro ao enviar pedido de amizade.");
        } finally {
            setEnviando(false);
        }
    }

    async function mudarStatus(novo: Status, comRecado: string) {
        if (enviando) return;

        setEnviando(true);
        setErro("");
        try {
            await onMudarStatus(novo, comRecado);
            setEscolhendoStatus(false);
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível mudar o status.");
        } finally {
            setEnviando(false);
        }
    }

    async function guardarPerfil(e: FormEvent) {
        e.preventDefault();
        if (enviando || rascunho === null) return;

        setEnviando(true);
        setErro("");
        try {
            await salvarPerfil(rascunho);
            setDados({ bio: rascunho.bio.trim(), pronomes: rascunho.pronomes.trim() });
            setRascunho(null);
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível salvar o perfil.");
        } finally {
            setEnviando(false);
        }
    }

    async function enviar(e: FormEvent) {
        e.preventDefault();
        if (enviando || !texto.trim()) return;

        setEnviando(true);
        setErro("");
        try {
            await chatPrivado.connect(`${process.env.NEXT_PUBLIC_API_URL}/chat`);
            await chatPrivado.sendMessage(usuario.id, texto.trim());
            onConversar?.(); // a conversa que abre reaproveita a conexão
        } catch {
            await chatPrivado.disconnect();
            setErro("Falha ao enviar a mensagem.");
            setEnviando(false);
        }
    }

    return (
        <dialog
            ref={dialogo}
            onClose={onFechar}
            onClick={(e) => { if (e.target === e.currentTarget) dialogo.current?.close(); }} // clique fora
            aria-labelledby="nome-perfil"
            style={{ width: LARGURA }}
            className="fixed m-0 max-h-[calc(100vh-16px)] overflow-y-auto rounded-xl border border-linha bg-painel text-texto shadow-2xl backdrop:bg-transparent"
        >
            <div className="relative">
                <div className="h-24 opacity-50" style={{ backgroundColor: corDoNome(usuario.nome) }} />
                {!souEu && !amigo && (
                    <button
                        type="button"
                        onClick={adicionar}
                        disabled={enviando || pedidoEnviado}
                        aria-label={pedidoEnviado ? "Pedido enviado" : "Adicionar amigo"}
                        title={pedidoEnviado ? "Pedido enviado" : "Adicionar amigo"}
                        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-fundo/70 text-texto transition-colors hover:bg-fundo disabled:cursor-default"
                    >
                        {pedidoEnviado ? <Check size={16} strokeWidth={1.5} /> : <UserPlus size={16} strokeWidth={1.5} />}
                    </button>
                )}
                <div className="absolute left-4 top-14 rounded-full border-4 border-painel">
                    <Avatar nome={usuario.nome} tamanho={72} status={status} />
                </div>
            </div>

            <div className="flex flex-col gap-3 px-4 pb-4 pt-12">
                <div>
                    <h2 id="nome-perfil" className="break-words font-titulo text-xl font-medium">{usuario.nome}</h2>
                    {recado && <p className="break-words text-sm">{recado}</p>}
                    {!rascunho && dados?.pronomes && <p className="break-words text-sm text-texto-2">{dados.pronomes}</p>}
                </div>

                {emComum !== null && (
                    <p className="text-sm text-texto-2">
                        {emComum === 1 ? "1 servidor em comum" : `${emComum} servidores em comum`}
                    </p>
                )}

                {rascunho ? (
                    <form onSubmit={guardarPerfil} className="flex flex-col gap-2">
                        <label htmlFor="perfil-pronomes" className="text-xs font-medium text-texto-3">Pronomes</label>
                        <input
                            id="perfil-pronomes"
                            autoFocus
                            value={rascunho.pronomes}
                            onChange={(e) => setRascunho({ ...rascunho, pronomes: e.target.value })}
                            placeholder="ela/dela, ele/dele, elu/delu…"
                            maxLength={40}
                            readOnly={enviando}
                            autoComplete="off"
                            className={`${campo} h-10 placeholder:text-texto-3`}
                        />
                        <label htmlFor="perfil-bio" className="mt-1 text-xs font-medium text-texto-3">Bio</label>
                        <textarea
                            id="perfil-bio"
                            value={rascunho.bio}
                            onChange={(e) => setRascunho({ ...rascunho, bio: e.target.value })}
                            maxLength={190}
                            rows={4}
                            readOnly={enviando}
                            className={`${campo} resize-none py-2`}
                        />
                        <div className="flex items-center gap-2">
                            <span className="flex-1 text-xs tabular-nums text-texto-3">{rascunho.bio.length}/190</span>
                            <button type="button" onClick={() => { setRascunho(null); setErro(""); }} disabled={enviando} className={botao}>
                                Cancelar
                            </button>
                            <button type="submit" disabled={enviando} className="h-8 rounded-md bg-destaque px-3 text-sm font-medium text-white transition-colors hover:bg-destaque-hover disabled:opacity-50">
                                Salvar
                            </button>
                        </div>
                    </form>
                ) : (
                    dados?.bio && <p className="whitespace-pre-wrap break-words text-sm">{dados.bio}</p>
                )}

                {souEu && !rascunho && status !== undefined && (
                    <div className="rounded-lg bg-superficie p-1">
                        <button
                            type="button"
                            disabled={!dados}
                            onClick={() => { setRascunho(dados); setEscolhendoStatus(false); setErro(""); }}
                            className={`${botao} flex w-full items-center gap-3`}
                        >
                            <Pencil size={14} strokeWidth={1.5} />
                            Editar perfil
                        </button>
                        <button
                            type="button"
                            aria-expanded={escolhendoStatus}
                            onClick={() => { setNovoRecado(recado); setEscolhendoStatus(!escolhendoStatus); }}
                            className={`${botao} flex w-full items-center gap-3`}
                        >
                            <IconeStatus status={status} tamanho={14} />
                            <span className="flex-1 text-left">{STATUS[status].nome}</span>
                            <ChevronDown size={14} strokeWidth={1.5} className={escolhendoStatus ? "rotate-180" : ""} />
                        </button>
                        {escolhendoStatus && (
                            <div role="group" aria-label="Status" className="mt-1 border-t border-linha pt-1">
                                <form onSubmit={(e) => { e.preventDefault(); mudarStatus(status, novoRecado); }} className="flex items-center gap-1 p-1">
                                    <input
                                        aria-label="Recado"
                                        placeholder="Escreva um recado"
                                        value={novoRecado}
                                        onChange={(e) => setNovoRecado(e.target.value)}
                                        maxLength={60}
                                        readOnly={enviando}
                                        autoComplete="off"
                                        className={`${campo} h-8 min-w-0 flex-1 placeholder:text-texto-3`}
                                    />
                                    <button type="submit" disabled={enviando || novoRecado.trim() === recado} className={botao}>Salvar</button>
                                </form>
                                {Object.values(Status).map((opcao) => (
                                    <button
                                        key={opcao}
                                        type="button"
                                        aria-pressed={status === opcao}
                                        disabled={enviando}
                                        onClick={() => mudarStatus(opcao, recado)}
                                        className={`${botao} flex w-full items-center gap-3`}
                                    >
                                        <IconeStatus status={opcao} tamanho={14} />
                                        <span className="flex-1 text-left">{STATUS[opcao].nome}</span>
                                        {status === opcao && <Check size={14} strokeWidth={1.5} />}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {cargos.length > 0 && (
                    <ul aria-label="Cargos" className="flex flex-wrap gap-1.5">
                        {cargos.map((cargo) => (
                            <li key={cargo.id} className="flex max-w-full items-center gap-1.5 rounded-md border border-linha px-2 py-1 text-xs font-medium">
                                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: cargo.cor }} />
                                <span className="truncate" title={cargo.nome}>{cargo.icone} {cargo.nome}</span>
                            </li>
                        ))}
                    </ul>
                )}

                {amigo && onConversar && (
                    <form onSubmit={enviar}>
                        <input
                            aria-label={`Conversar com @${usuario.nome}`}
                            value={texto}
                            onChange={(e) => setTexto(e.target.value)}
                            placeholder={`Conversar com @${usuario.nome}`}
                            maxLength={2000}
                            readOnly={enviando}
                            autoComplete="off"
                            className="h-10 w-full rounded-lg border border-linha bg-superficie px-3 text-sm outline-none transition-colors placeholder:text-texto-3 focus:border-destaque"
                        />
                    </form>
                )}

                {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}
            </div>
        </dialog>
    );
}
