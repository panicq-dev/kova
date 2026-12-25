"use client";

import { FormEvent, Fragment, useEffect, useRef, useState } from "react";
import { Check, Copy, Tag, UserX, X } from "lucide-react";
import Avatar from "../Avatar";
import AbaCargos, { CORES, ICONES, ultimoEmoji } from "./AbaCargos";
import DialogoCargosDoMembro from "./DialogoCargosDoMembro";
import IconeServidor, { corDoServidor } from "./IconeServidor";
import {
    editarServidor, excluirServidor, expulsarMembro, Membro, Permissao, pode, podeMexer, Servidor, trocarConvite,
} from "@/services/servidorService";
import { chatPrivado } from "@/services/chatPrivadoService";
import { Status } from "@/types/usuario";

const campo = "w-full rounded-lg border border-linha bg-painel px-3 text-sm outline-none transition-colors placeholder:text-texto-3 focus:border-destaque";
const principal = "h-10 rounded-lg bg-destaque px-4 text-sm font-medium text-white transition-colors hover:bg-destaque-hover disabled:cursor-not-allowed disabled:opacity-50";
const secundario = "h-10 rounded-lg px-4 text-sm font-medium text-texto-2 transition-colors hover:bg-elevado hover:text-texto disabled:cursor-not-allowed disabled:opacity-50";
const perigo = "h-10 rounded-lg bg-red-600 px-4 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50";
const icone = "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-superficie hover:text-texto disabled:opacity-50";
const titulo = "font-titulo text-xl font-medium";

type Aba = "perfil" | "cargos" | "membros" | "convite" | "excluir";

interface Props {
    servidor: Servidor;
    membros: Membro[];
    onEditar: (servidor: Servidor) => void;
    onExcluir: (servidorId: string) => void;
    onMudarMembros: () => Promise<void>;
    onFechar: () => void;
}

const mensagemDe = (err: unknown) => (err instanceof Error ? err.message : "Não foi possível salvar.");

// Quem abre esta tela pode ao menos uma das abas.
export function abasDe(servidor: Servidor): { id: Aba; nome: string }[] {
    const gerencia = pode(servidor, Permissao.GerenciarServidor);
    const cargos = pode(servidor, Permissao.GerenciarCargos);
    const abas: { id: Aba; nome: string; mostra: boolean }[] = [
        { id: "perfil", nome: "Perfil do servidor", mostra: gerencia },
        { id: "cargos", nome: "Cargos", mostra: cargos },
        { id: "membros", nome: "Membros", mostra: cargos || pode(servidor, Permissao.ExpulsarMembros) },
        { id: "convite", nome: "Convite", mostra: gerencia },
        { id: "excluir", nome: "Excluir servidor", mostra: servidor.souDono },
    ];
    return abas.filter((a) => a.mostra);
}

// Tela cheia, com as abas à esquerda.
export default function ConfigServidor(props: Props) {
    const { servidor, membros, onExcluir, onMudarMembros, onFechar } = props;
    const dialogo = useRef<HTMLDialogElement>(null);
    const abas = abasDe(servidor);
    const [escolhida, setEscolhida] = useState<Aba>();
    const aba = abas.find((a) => a.id === escolhida)?.id ?? abas[0]?.id; // a permissão pode mudar com a tela aberta

    useEffect(() => {
        if (!dialogo.current?.open) dialogo.current?.showModal();
    }, []);

    return (
        <dialog
            ref={dialogo}
            onClose={onFechar}
            aria-label={`Configurações de ${servidor.nome}`}
            className="m-0 h-dvh max-h-none w-screen max-w-none bg-fundo text-texto"
        >
            <div className="flex h-full flex-col sm:flex-row">
                <nav aria-label="Configurações" className="flex shrink-0 gap-0.5 overflow-x-auto border-linha bg-painel p-3 pr-14 sm:w-60 sm:flex-col sm:border-r sm:px-3 sm:py-10">
                    <p className="hidden truncate px-2 pb-2 text-xs font-medium text-texto-3 sm:block">{servidor.nome}</p>
                    {abas.map((a) => (
                        <button
                            key={a.id}
                            type="button"
                            aria-current={aba === a.id}
                            onClick={() => setEscolhida(a.id)}
                            className={`h-9 shrink-0 whitespace-nowrap rounded-md px-2 text-left text-sm font-medium transition-colors hover:bg-superficie aria-[current=true]:bg-elevado ${
                                a.id === "excluir" ? "text-erro" : "text-texto-2 hover:text-texto aria-[current=true]:text-texto"
                            }`}
                        >
                            {a.nome}
                        </button>
                    ))}
                </nav>

                <div className="min-w-0 flex-1 overflow-y-auto p-6 sm:p-10">
                    <div className="max-w-3xl">
                        {/* Fica montada para não perder o que foi digitado ao trocar de aba. */}
                        {abas.some((a) => a.id === "perfil") && <div hidden={aba !== "perfil"}><AbaPerfil {...props} /></div>}
                        {aba === "cargos" && <AbaCargos servidor={servidor} onMudar={onMudarMembros} />}
                        {aba === "membros" && <AbaMembros servidor={servidor} membros={membros} onMudar={onMudarMembros} />}
                        {aba === "convite" && <AbaConvite {...props} />}
                        {aba === "excluir" && <AbaExcluir servidor={servidor} onExcluir={onExcluir} />}
                    </div>
                </div>
            </div>

            <button
                type="button"
                aria-label="Fechar configurações"
                title="Fechar (Esc)"
                onClick={() => dialogo.current?.close()}
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-linha bg-painel text-texto-2 transition-colors hover:bg-elevado hover:text-texto sm:right-6 sm:top-6"
            >
                <X size={18} strokeWidth={1.5} />
            </button>
        </dialog>
    );
}

function AbaPerfil({ servidor, membros, onEditar }: Props) {
    const salvo = { nome: servidor.nome, descricao: servidor.descricao ?? "", cor: servidor.cor, icone: servidor.icone };
    const [dados, setDados] = useState(salvo);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const mudou = JSON.stringify(dados) !== JSON.stringify(salvo);
    const previa = { ...dados, nome: dados.nome.trim() || "Nome do servidor" };
    const online = membros.filter((m) => m.status !== Status.Offline).length;

    async function salvar(e: FormEvent) {
        e.preventDefault();
        if (!dados.nome.trim() || salvando) return;

        setSalvando(true);
        setErro("");
        try {
            const novo = await editarServidor(servidor.id, dados);
            setDados({ nome: novo.nome, descricao: novo.descricao ?? "", cor: novo.cor, icone: novo.icone });
            onEditar(novo);
        } catch (err) {
            setErro(mensagemDe(err));
        } finally {
            setSalvando(false);
        }
    }

    return (
        <form onSubmit={salvar} className="flex flex-col gap-6">
            <h2 className={titulo}>Perfil do servidor</h2>

            <div className="flex flex-col-reverse gap-8 md:flex-row">
                <div className="flex min-w-0 flex-1 flex-col gap-6">
                    <div className="flex flex-col gap-2">
                        <label htmlFor="config-nome" className="text-sm font-medium">Nome</label>
                        <input
                            id="config-nome"
                            required
                            value={dados.nome}
                            onChange={(e) => setDados({ ...dados, nome: e.target.value })}
                            maxLength={50}
                            autoComplete="off"
                            className={`${campo} h-11`}
                        />
                    </div>

                    <div className="flex flex-col gap-2">
                        <label htmlFor="config-descricao" className="text-sm font-medium">Descrição</label>
                        <textarea
                            id="config-descricao"
                            placeholder="Sobre o que é o servidor?"
                            value={dados.descricao}
                            onChange={(e) => setDados({ ...dados, descricao: e.target.value })}
                            maxLength={190}
                            rows={3}
                            className={`${campo} resize-none py-2`}
                        />
                        <span className="text-xs tabular-nums text-texto-3">{dados.descricao.length}/190</span>
                    </div>

                    <fieldset>
                        <legend className="mb-2 text-sm font-medium">Ícone</legend>
                        <div className="flex flex-wrap items-center gap-1">
                            <input
                                aria-label="Emoji do servidor"
                                title="Digite ou cole qualquer emoji (Windows + ponto)"
                                placeholder="Emoji"
                                value={dados.icone ?? ""}
                                onChange={(e) => setDados({ ...dados, icone: ultimoEmoji(e.target.value) })}
                                autoComplete="off"
                                className="mr-1 h-9 w-16 rounded-lg border border-linha bg-painel px-2 text-center text-sm outline-none focus:border-destaque"
                            />
                            {ICONES.map((emoji) => (
                                <button
                                    key={emoji}
                                    type="button"
                                    aria-label={`Ícone ${emoji}`}
                                    aria-pressed={dados.icone === emoji}
                                    onClick={() => setDados({ ...dados, icone: dados.icone === emoji ? null : emoji })}
                                    className="h-9 w-9 rounded-md transition-colors hover:bg-elevado aria-pressed:bg-elevado"
                                >
                                    {emoji}
                                </button>
                            ))}
                        </div>
                        <p className="mt-2 text-xs text-texto-3">Sem emoji, aparece a primeira letra do nome.</p>
                    </fieldset>

                    <fieldset>
                        <legend className="mb-2 text-sm font-medium">Cor</legend>
                        <div className="flex flex-wrap items-center gap-2">
                            {CORES.map((cor) => (
                                <button
                                    key={cor}
                                    type="button"
                                    aria-label={`Cor ${cor}`}
                                    aria-pressed={dados.cor === cor}
                                    onClick={() => setDados({ ...dados, cor })}
                                    style={{ backgroundColor: cor }}
                                    className="h-7 w-7 rounded-full ring-offset-2 ring-offset-fundo aria-pressed:ring-2 aria-pressed:ring-texto"
                                />
                            ))}
                            <input
                                type="color"
                                aria-label="Outra cor"
                                title="Outra cor"
                                value={corDoServidor(dados)}
                                onChange={(e) => setDados({ ...dados, cor: e.target.value })}
                                className="h-8 w-12 cursor-pointer rounded-md border border-linha bg-painel p-1"
                            />
                            {dados.cor && (
                                <button type="button" onClick={() => setDados({ ...dados, cor: null })} className="h-8 px-2 text-sm text-texto-2 hover:text-texto">
                                    Usar a padrão
                                </button>
                            )}
                        </div>
                    </fieldset>
                </div>

                <section aria-label="Prévia" className="h-fit w-full overflow-hidden rounded-xl border border-linha bg-painel md:w-64">
                    <div className="h-20 opacity-50" style={{ backgroundColor: corDoServidor(previa) }} />
                    <div className="px-4 pb-4">
                        <div className="relative -mt-8 mb-3 w-fit rounded-[20px] border-4 border-painel"><IconeServidor servidor={previa} tamanho={56} /></div>
                        <p className="break-words font-titulo font-medium">{previa.nome}</p>
                        <p className="mt-1 text-xs text-texto-2">
                            {online} online, {membros.length} {membros.length === 1 ? "membro" : "membros"}
                        </p>
                        {dados.descricao.trim() && <p className="mt-3 whitespace-pre-wrap break-words text-sm">{dados.descricao.trim()}</p>}
                    </div>
                </section>
            </div>

            {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}

            <div className="flex items-center gap-2">
                <button type="submit" disabled={!mudou || !dados.nome.trim() || salvando} className={principal}>
                    {salvando ? "Salvando…" : "Salvar alterações"}
                </button>
                {mudou && <button type="button" disabled={salvando} onClick={() => setDados(salvo)} className={secundario}>Redefinir</button>}
            </div>
        </form>
    );
}

function AbaMembros({ servidor, membros, onMudar }: { servidor: Servidor; membros: Membro[]; onMudar: () => Promise<void> }) {
    const [busca, setBusca] = useState("");
    const [editandoId, setEditandoId] = useState<string | null>(null);
    const [confirmandoId, setConfirmandoId] = useState<string | null>(null);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const meuId = chatPrivado.getTokenInfo().userId;
    const editando = membros.find((m) => m.id === editandoId);
    const achados = membros.filter((m) => m.nome.toLowerCase().includes(busca.trim().toLowerCase()));

    // Mesma regra da API.
    const podeExpulsar = (m: Membro) =>
        pode(servidor, Permissao.ExpulsarMembros) && !m.dono && m.id !== meuId
        && podeMexer(servidor, m.cargos.reduce((soma, c) => soma | c.permissoes, 0));

    async function expulsar(membroId: string) {
        setSalvando(true);
        setErro("");
        try {
            await expulsarMembro(servidor.id, membroId);
            await onMudar();
        } catch (err) {
            setErro(mensagemDe(err));
        } finally {
            setConfirmandoId(null);
            setSalvando(false);
        }
    }

    return (
        <div className="flex flex-col gap-4">
            <h2 className={titulo}>Membros <span className="text-base tabular-nums text-texto-3">{membros.length}</span></h2>
            <input
                type="search"
                aria-label="Buscar membro"
                placeholder="Buscar membro"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className={`${campo} h-10`}
            />
            {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}
            {achados.length === 0 && <p className="text-sm text-texto-3">Nenhum membro encontrado</p>}

            <ul className="flex flex-col divide-y divide-linha">
                {achados.map((m) => (
                    <li key={m.id} className="flex min-h-14 flex-wrap items-center gap-3 py-2">
                        <Avatar nome={m.nome} status={m.status} borda="var(--color-fundo)" />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{m.nome}{m.dono && <span className="ml-2 text-xs text-texto-3">Dono</span>}</p>
                            <p className="truncate text-xs text-texto-3">{m.cargos.map((c) => c.nome).join(", ") || "Sem cargo"}</p>
                        </div>
                        {/* Chaves diferentes: sem elas o React reaproveita o botão e um Enter duplo expulsaria. */}
                        {confirmandoId === m.id ? (
                            <Fragment key="confirmar">
                                <button type="button" autoFocus disabled={salvando} onClick={() => setConfirmandoId(null)} className={secundario}>Cancelar</button>
                                <button type="button" disabled={salvando} onClick={() => expulsar(m.id)} className={perigo}>Expulsar</button>
                            </Fragment>
                        ) : (
                            <Fragment key="acoes">
                                {pode(servidor, Permissao.GerenciarCargos) && (
                                    <button type="button" aria-label={`Cargos de ${m.nome}`} title="Cargos" onClick={() => setEditandoId(m.id)} className={icone}>
                                        <Tag size={16} strokeWidth={1.5} />
                                    </button>
                                )}
                                {podeExpulsar(m) && (
                                    <button type="button" aria-label={`Expulsar ${m.nome}`} title="Expulsar" disabled={salvando} onClick={() => setConfirmandoId(m.id)} className={`${icone} hover:text-erro`}>
                                        <UserX size={16} strokeWidth={1.5} />
                                    </button>
                                )}
                            </Fragment>
                        )}
                    </li>
                ))}
            </ul>

            {editando && <DialogoCargosDoMembro servidor={servidor} membro={editando} onMudar={onMudar} onFechar={() => setEditandoId(null)} />}
        </div>
    );
}

function AbaConvite({ servidor, onEditar }: Props) {
    const [copiado, setCopiado] = useState(false);
    const [confirmando, setConfirmando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const link = `${window.location.origin}/convite/${servidor.codigoConvite}`;

    async function copiar() {
        setErro("");
        try {
            await navigator.clipboard.writeText(link);
            setCopiado(true);
        } catch {
            setErro("Não foi possível copiar. Selecione o link e copie.");
        }
    }

    async function trocar() {
        if (!confirmando) {
            setConfirmando(true);
            return;
        }
        setSalvando(true);
        setErro("");
        try {
            onEditar(await trocarConvite(servidor.id));
            setCopiado(false);
        } catch (err) {
            setErro(mensagemDe(err));
        } finally {
            setConfirmando(false);
            setSalvando(false);
        }
    }

    return (
        <div className="flex flex-col gap-4">
            <h2 className={titulo}>Convite</h2>
            <p className="text-sm text-texto-2">Qualquer pessoa com este link pode entrar no servidor.</p>
            <div className="flex gap-2">
                <input readOnly aria-label="Link de convite" value={link} onFocus={(e) => e.target.select()} className={`${campo} h-10 min-w-0 flex-1`} />
                <button type="button" onClick={copiar} className={`${principal} flex shrink-0 items-center gap-2`}>
                    {copiado ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}
                    <span role="status">{copiado ? "Copiado" : "Copiar"}</span>
                </button>
            </div>
            <div className="mt-4 border-t border-linha pt-6">
                <h3 className="text-sm font-medium">Gerar um link novo</h3>
                <p className="mt-1 text-sm text-texto-2">O link atual para de funcionar. Quem já entrou continua no servidor.</p>
                <button type="button" disabled={salvando} onClick={trocar} className={`${secundario} mt-3 bg-elevado`}>
                    {confirmando ? "Trocar mesmo?" : "Gerar link novo"}
                </button>
            </div>
            {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}
        </div>
    );
}

function AbaExcluir({ servidor, onExcluir }: { servidor: Servidor; onExcluir: (servidorId: string) => void }) {
    const [nome, setNome] = useState("");
    const [excluindo, setExcluindo] = useState(false);
    const [erro, setErro] = useState("");
    const confere = nome.trim() === servidor.nome;

    async function excluir(e: FormEvent) {
        e.preventDefault();
        if (!confere || excluindo) return;

        setExcluindo(true);
        setErro("");
        try {
            await excluirServidor(servidor.id);
            onExcluir(servidor.id); // o servidor some da lista e esta tela fecha junto
        } catch (err) {
            setErro(mensagemDe(err));
            setExcluindo(false);
        }
    }

    return (
        <form onSubmit={excluir} className="flex max-w-md flex-col gap-4">
            <h2 className={titulo}>Excluir servidor</h2>
            <p className="text-sm text-texto-2">
                Os chats, as mensagens e os cargos de <strong className="text-texto">{servidor.nome}</strong> são apagados para todos. Não dá para desfazer.
            </p>
            <label htmlFor="config-excluir" className="text-sm font-medium">Digite o nome do servidor para confirmar</label>
            <input id="config-excluir" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="off" className={`${campo} h-11`} />
            {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}
            <button type="submit" disabled={!confere || excluindo} className={`${perigo} self-start`}>
                {excluindo ? "Excluindo…" : "Excluir servidor"}
            </button>
        </form>
    );
}
