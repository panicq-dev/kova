"use client";

import { CSSProperties, FormEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown, Pencil, UserMinus, UserPlus } from "lucide-react";
import { aceitarPedido, desfazerAmizade, enviarPedidoAmizade, PedidoAmizade } from "@/services/amigoService";
import { chatPrivado } from "@/services/chatPrivadoService";
import { Cargo, contarServidoresEmComum } from "@/services/servidorService";
import { buscarUsuarioPorId, salvarPerfil } from "@/services/usuarioService";
import { Status, STATUS, Visual } from "@/types/usuario";
import { CampoCor, CampoEstampa } from "./CamposVisuais";
import Capa from "./Capa";
import Avatar, { corDoNome } from "./Avatar";
import IconeStatus from "./IconeStatus";

export type AbrirPerfil = (usuario: { id: string; nome: string }, alvo: HTMLElement) => void;

const LARGURA = 300;
const LARGURA_EDITANDO = 660;
const MARGEM = 8;
const campo = "w-full rounded-lg border border-linha bg-superficie px-3 text-sm outline-none transition-colors focus:border-destaque";
const botao = "h-8 rounded-md px-3 text-sm font-medium text-texto-2 transition-colors hover:bg-elevado hover:text-texto disabled:opacity-50";

type Perfil = { bio: string; pronomes: string; estampa: number } & Visual;

export default function PerfilUsuario({ usuario, posicao, status, recado, cargos = [], souEu, amigo, pedido, onMudarStatus, onConversar, onFechar }: {
    usuario: { id: string; nome: string };
    posicao: DOMRect;
    status?: Status;
    recado: string;
    cargos?: Cargo[];
    souEu: boolean;
    amigo: boolean;
    pedido?: PedidoAmizade;
    onMudarStatus: (status: Status, recado: string) => Promise<void>;
    onConversar?: () => void;
    onFechar: () => void;
}) {
    const dialogo = useRef<HTMLDialogElement>(null);
    const [emComum, setEmComum] = useState<number | null>(null);
    const [dados, setDados] = useState<Perfil | null>(null);
    const [rascunho, setRascunho] = useState<Perfil | null>(null);
    const [escolhendoStatus, setEscolhendoStatus] = useState(false);
    const [novoRecado, setNovoRecado] = useState(recado);
    const [texto, setTexto] = useState("");
    const [enviando, setEnviando] = useState(false);
    const [desfazendo, setDesfazendo] = useState(false);
    const pedidoEnviado = !!pedido?.enviado;
    const rotuloDoPedido = pedidoEnviado ? "Pedido enviado" : pedido ? "Aceitar pedido de amizade" : "Adicionar amigo";
    const [erro, setErro] = useState("");
    const visual = rascunho ?? dados ?? undefined;
    const cor = visual?.cor ?? corDoNome(usuario.nome);

    useLayoutEffect(() => {
        const d = dialogo.current!;
        if (!d.open) d.showModal();
        const cabeNaDireita = posicao.right + MARGEM + d.offsetWidth + MARGEM <= window.innerWidth;
        const left = cabeNaDireita ? posicao.right + MARGEM : posicao.left - d.offsetWidth - MARGEM;
        d.style.left = `${Math.max(MARGEM, left)}px`;
        d.style.top = `${Math.max(MARGEM, Math.min(posicao.top, window.innerHeight - d.offsetHeight - MARGEM))}px`;
    }, [posicao, emComum, dados, rascunho, escolhendoStatus, erro]);

    useEffect(() => {
        buscarUsuarioPorId(usuario.id).then((u) => setDados({
            bio: u.bio ?? "", pronomes: u.pronomes ?? "", estampa: u.estampa, cor: u.cor, corSecundaria: u.corSecundaria,
        })).catch(() => setErro("Não foi possível carregar o perfil."));
        if (souEu) return;
        contarServidoresEmComum(usuario.id).then(setEmComum).catch(console.error);
    }, [usuario.id, souEu]);

    async function adicionar() {
        setEnviando(true);
        setErro("");
        try {
            // a lista de pedidos se atualiza pelo aviso do servidor
            await (pedido ? aceitarPedido(pedido.amizadeId) : enviarPedidoAmizade(usuario.id));
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Erro ao enviar pedido de amizade.");
        } finally {
            setEnviando(false);
        }
    }

    async function desfazer() {
        if (!desfazendo) return setDesfazendo(true);

        setEnviando(true);
        setErro("");
        try {
            await desfazerAmizade(usuario.id);
            onFechar();
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível desfazer a amizade.");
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
            setDados({ ...rascunho, bio: rascunho.bio.trim(), pronomes: rascunho.pronomes.trim() });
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
            onConversar?.();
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
            onClick={(e) => { if (e.target === e.currentTarget) dialogo.current?.close(); }}
            aria-labelledby="nome-perfil"
            style={{ width: rascunho ? LARGURA_EDITANDO : LARGURA, "--cor-servidor": cor, "--cor-2": visual?.corSecundaria ?? cor } as CSSProperties}
            className="tema-servidor cartao-perfil fixed m-0 max-h-[calc(100vh-16px)] max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl border border-linha text-texto shadow-2xl backdrop:bg-transparent"
        >
            <div className="flex flex-wrap">
            <div className="w-[298px] max-sm:w-full">
            <div className="relative">
                <Capa cor={cor} corSecundaria={visual?.corSecundaria ?? null} estampa={visual?.estampa ?? 0} className="h-24" />
                {!souEu && !amigo && (
                    <button
                        type="button"
                        onClick={adicionar}
                        disabled={enviando || pedidoEnviado}
                        aria-label={rotuloDoPedido}
                        title={rotuloDoPedido}
                        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-fundo/70 text-texto transition-colors hover:bg-fundo disabled:cursor-default"
                    >
                        {pedidoEnviado ? <Check size={16} strokeWidth={1.5} /> : <UserPlus size={16} strokeWidth={1.5} />}
                    </button>
                )}
                <div className="absolute left-4 top-14 rounded-full border-4 border-[var(--fundo-cartao)]">
                    <Avatar nome={usuario.nome} visual={visual} tamanho={72} status={status} borda="var(--fundo-cartao)" />
                </div>
            </div>

            <div className="flex flex-col gap-3 px-4 pb-4 pt-12">
                <div>
                    <h2 id="nome-perfil" className="break-words font-titulo text-xl font-medium">{usuario.nome}</h2>
                    {recado && <p className="break-words text-sm">{recado}</p>}
                    {visual?.pronomes && <p className="break-words text-sm text-texto-2">{visual.pronomes}</p>}
                </div>

                {emComum !== null && (
                    <p className="text-sm text-texto-2">
                        {emComum === 1 ? "1 servidor em comum" : `${emComum} servidores em comum`}
                    </p>
                )}

                {visual?.bio && <p className="whitespace-pre-wrap break-words text-sm">{visual.bio}</p>}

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

                {amigo && (
                    <button type="button" onClick={desfazer} onBlur={() => setDesfazendo(false)} disabled={enviando} className={`${botao} flex items-center gap-3 self-start ${desfazendo ? "text-erro hover:text-erro" : ""}`}>
                        <UserMinus size={14} strokeWidth={1.5} />
                        {desfazendo ? `Desfazer mesmo com ${usuario.nome}?` : "Desfazer amizade"}
                    </button>
                )}

                {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}
            </div>
            </div>

            {rascunho && (
                <form onSubmit={guardarPerfil} aria-label="Editar perfil" className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 border-l border-linha bg-fundo/50 p-4">
                    <label htmlFor="perfil-pronomes" className="text-sm font-medium">Pronomes</label>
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
                    <label htmlFor="perfil-bio" className="text-sm font-medium">Bio</label>
                    <textarea
                        id="perfil-bio"
                        value={rascunho.bio}
                        onChange={(e) => setRascunho({ ...rascunho, bio: e.target.value })}
                        maxLength={190}
                        rows={4}
                        readOnly={enviando}
                        className={`${campo} resize-none py-2`}
                    />
                    <CampoCor rotulo="Cor" valor={rascunho.cor} padrao={cor} limparRotulo="Usar a padrão" onMudar={(nova) => setRascunho({ ...rascunho, cor: nova })} />
                    <CampoCor rotulo="Segunda cor" valor={rascunho.corSecundaria} padrao={cor} limparRotulo="Sem degradê" onMudar={(corSecundaria) => setRascunho({ ...rascunho, corSecundaria })} />
                    <CampoEstampa valor={rascunho.estampa} cor={cor} corSecundaria={rascunho.corSecundaria} onMudar={(estampa) => setRascunho({ ...rascunho, estampa })} />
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
            )}
            </div>
        </dialog>
    );
}
