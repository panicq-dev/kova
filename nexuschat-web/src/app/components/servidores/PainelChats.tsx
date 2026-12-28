"use client";

import { Ref, useEffect, useState } from "react";
import { ChevronDown, FolderPlus, Hash, MicOff, Pencil, Plus, Volume2 } from "lucide-react";
import DialogoChat, { Editado } from "./DialogoChat";
import MenuServidor from "./MenuServidor";
import { corDoServidor } from "./IconeServidor";
import Avatar from "../Avatar";
import Capa from "../Capa";
import Contador from "../Contador";
import { AbrirPerfil } from "../PerfilUsuario";
import { NaoLidas } from "@/services/naoLidasService";
import { Status } from "@/types/usuario";
import {
    Categoria, Chat, excluirCategoria, excluirChat, listarCategorias, listarChats, listarNaVoz, Membro, Permissao, pode, salvarCategoria, salvarChat, Servidor,
} from "@/services/servidorService";

const botao = "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto";
const lapis = `${botao} focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100`;

export type Dialogo = "configurar" | "criar-chat" | "convidar" | null;

export default function PainelChats({
    servidor,
    membros,
    naoLidas,
    chatAtivo,
    vozId,
    lugarNaVoz,
    dialogo,
    onDialogo,
    onSelecionar,
    onAbrir,
    onVoz,
    onEditar,
    onExcluir,
    onMudarMembros,
    onAbrirPerfil,
}: {
    servidor: Servidor;
    membros: Membro[];
    naoLidas: NaoLidas[];
    chatAtivo: Chat | null;
    vozId?: string;
    lugarNaVoz: Ref<HTMLDivElement>;
    dialogo: Dialogo;
    onDialogo: (dialogo: Dialogo) => void;
    onSelecionar: (chat: Chat | null) => void;
    onAbrir: (chat: Chat) => void;
    onVoz: (chat: Chat | null) => Promise<void>;
    onEditar: (servidor: Servidor) => void;
    onExcluir: (servidorId: string) => void;
    onMudarMembros: () => Promise<void>;
    onAbrirPerfil: AbrirPerfil;
}) {
    const [chats, setChats] = useState<Chat[]>([]);
    const [categorias, setCategorias] = useState<Categoria[]>([]);
    const [naVoz, setNaVoz] = useState<Record<string, string[]>>({});
    const [fechadas, setFechadas] = useState<string[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erroLista, setErroLista] = useState("");
    const [editado, setEditando] = useState<Editado | null>(null);
    const editando = editado ?? (dialogo === "criar-chat" ? { tipo: "chat" as const, nome: "", categoriaId: null } : null);
    const gerencia = pode(servidor, Permissao.GerenciarChats);

    useEffect(() => {
        Promise.all([listarChats(servidor.id), listarCategorias(servidor.id)])
            .then(([lista, salvas]) => {
                setChats(lista);
                setCategorias(salvas);
                const primeiro = lista.find((c) => !c.ehDeVoz);
                if (primeiro) onSelecionar(primeiro);
            })
            .catch(() => setErroLista("Não foi possível carregar os chats"))
            .finally(() => setCarregando(false));
    }, [servidor.id]);

    const temVoz = chats.some((c) => c.ehDeVoz);

    useEffect(() => {
        if (!temVoz) return;
        let cancelado = false;
        const atualizar = () => {
            if (document.hidden) return;
            listarNaVoz(servidor.id).then((lista) => { if (!cancelado) setNaVoz(lista); }).catch(() => {});
        };
        atualizar();
        const intervalo = setInterval(atualizar, 5000);
        return () => { cancelado = true; clearInterval(intervalo); };
    }, [servidor.id, temVoz, vozId]);

    async function salvar({ tipo, id, nome, categoriaId, ehDeVoz = false }: Editado) {
        if (tipo === "categoria") {
            const salva = await salvarCategoria(servidor.id, nome, id);
            setCategorias((atuais) => (id ? atuais.map((c) => (c.id === id ? salva : c)) : [...atuais, salva]));
            return;
        }
        const salvo = await salvarChat(servidor.id, { id, nome, categoriaId, ehDeVoz });
        setChats((atuais) => (id ? atuais.map((c) => (c.id === id ? salvo : c)) : [...atuais, salvo]));
        if (!salvo.ehDeVoz && (!id || chatAtivo?.id === id)) onSelecionar(salvo);
    }

    async function excluir({ tipo, id }: Editado) {
        if (tipo === "categoria") {
            await excluirCategoria(servidor.id, id!);
            setCategorias((atuais) => atuais.filter((c) => c.id !== id));
            setChats((atuais) => atuais.map((c) => (c.categoriaId === id ? { ...c, categoriaId: null } : c)));
            return;
        }
        await excluirChat(id!);
        const restantes = chats.filter((c) => c.id !== id);
        setChats(restantes);
        if (chatAtivo?.id === id) onSelecionar(restantes.find((c) => !c.ehDeVoz) ?? null);
        if (vozId === id) onVoz(null);
    }

    function entrarNaVoz(chat: Chat) {
        setErroLista("");
        onVoz(chat).catch((err) => setErroLista(err instanceof Error ? err.message : "Não foi possível entrar no canal de voz."));
    }

    const naoLidasDe = (chat: Chat) => naoLidas.find((n) => n.conversaId === chat.id);

    const linha = (chat: Chat) => (
        <div key={chat.id}>
        <div
            className={`group flex h-9 items-center rounded-md pr-1 text-sm font-medium transition-colors ${
                (chat.ehDeVoz ? vozId : chatAtivo?.id) === chat.id ? "bg-destaque/25 text-texto" : naoLidasDe(chat) ? "text-texto hover:bg-superficie" : "text-texto-2 hover:bg-superficie hover:text-texto"
            }`}
        >
            <button
                type="button"
                title={chat.ehDeVoz ? `Entrar em ${chat.nome}` : chat.nome}
                onClick={() => (chat.ehDeVoz ? entrarNaVoz(chat) : onAbrir(chat))}
                className="flex h-full min-w-0 flex-1 items-center gap-2 pl-2 text-left"
            >
                {chat.ehDeVoz
                    ? <Volume2 size={16} strokeWidth={1.5} aria-label="Canal de voz" className="shrink-0 text-texto-3" />
                    : <Hash size={16} strokeWidth={1.5} className="shrink-0 text-texto-3" />}
                <span className={`truncate ${naoLidasDe(chat) ? "font-semibold" : ""}`}>{chat.nome}</span>
                {naoLidasDe(chat) && <span role="img" aria-label="Mensagens não lidas" className="h-2 w-2 shrink-0 rounded-full bg-texto" />}
            </button>
            <Contador total={naoLidasDe(chat)?.mencoes ?? 0} um="menção não lida" varios="menções não lidas" />
            {gerencia && (
                <button
                    type="button"
                    aria-label={`Editar chat ${chat.nome}`}
                    title="Editar chat"
                    onClick={() => setEditando({ tipo: "chat", ...chat })}
                    className={lapis}
                >
                    <Pencil size={14} strokeWidth={1.5} />
                </button>
            )}
        </div>
        {/* na minha chamada, quem está nela vem ao vivo de ChamadaDeVoz */}
        {chat.id === vozId && <div ref={lugarNaVoz} className="pb-1 pl-7 pr-1" />}
        {chat.ehDeVoz && chat.id !== vozId && naVoz[chat.id]?.length > 0 && (
            <ul aria-label={`Na chamada ${chat.nome}`} className="pb-1 pl-8 pr-2">
                {naVoz[chat.id].map((nome) => {
                    const membro = membros.find((m) => m.nome === nome);
                    return (
                        <li key={nome}>
                            <button
                                type="button"
                                disabled={!membro}
                                onClick={(e) => membro && onAbrirPerfil(membro, e.currentTarget)}
                                className="flex h-7 w-full items-center gap-2 rounded-md px-1 text-left text-sm text-texto-2 transition-colors enabled:hover:bg-superficie enabled:hover:text-texto"
                            >
                                <Avatar nome={nome} tamanho={20} />
                                <span className="min-w-0 flex-1 truncate">{nome}</span>
                                {membro?.silenciado && <MicOff size={14} strokeWidth={1.5} aria-label="Silenciado no servidor" className="shrink-0 text-erro" />}
                            </button>
                        </li>
                    );
                })}
            </ul>
        )}
        </div>
    );

    const criar = (tipo: Editado["tipo"], categoriaId: string | null = null) => setEditando({ tipo, nome: "", categoriaId });

    const criarChatEm = (categoriaId: string | null, rotulo: string) => (
        <button
            type="button"
            aria-label={rotulo}
            title="Criar chat"
            onClick={() => criar("chat", categoriaId)}
            className={botao}
        >
            <Plus size={16} strokeWidth={1.5} />
        </button>
    );

    return (
        <>
            <div className="relative flex h-14 shrink-0 items-center justify-between gap-2 border-b border-linha pl-4 pr-2">
                <Capa cor={corDoServidor(servidor)} corSecundaria={servidor.corSecundaria} estampa={servidor.estampa} className="absolute inset-0 opacity-40" />
                <div className="relative min-w-0">
                    <h2 className="truncate font-titulo font-medium">{servidor.nome}</h2>
                    {(servidor.descricao || membros.length > 0) && (
                        <p title={servidor.descricao ?? undefined} className="truncate text-xs text-texto/80">
                            {servidor.descricao || `${membros.filter((m) => m.status !== Status.Offline).length} online, ${membros.length} ${membros.length === 1 ? "membro" : "membros"}`}
                        </p>
                    )}
                </div>
                {servidor.codigoConvite && (
                    <MenuServidor
                        servidor={servidor}
                        membros={membros}
                        onConvidar={() => onDialogo("convidar")}
                        configurando={dialogo === "configurar"}
                        onConfigurar={(aberto) => onDialogo(aberto ? "configurar" : null)}
                        onEditar={onEditar}
                        onExcluir={onExcluir}
                        onSair={onExcluir}
                        onMudarMembros={onMudarMembros}
                        onCriar={criar}
                    />
                )}
            </div>

            <div className="flex-1 overflow-y-auto px-2 pb-2">
                <div className="mb-2 mt-4 flex items-center pl-2 pr-1">
                    <p className="flex-1 text-xs font-medium text-texto-3">Chats</p>
                    {gerencia && (
                        <>
                            <button
                                type="button"
                                aria-label="Criar categoria"
                                title="Criar categoria"
                                onClick={() => criar("categoria")}
                                className={botao}
                            >
                                <FolderPlus size={16} strokeWidth={1.5} />
                            </button>
                            {criarChatEm(null, "Criar chat")}
                        </>
                    )}
                </div>

                {carregando && <p className="px-2 py-1 text-sm text-texto-3">Carregando…</p>}
                {erroLista && <p role="alert" className="px-2 py-1 text-sm text-erro">{erroLista}</p>}

                <div className="flex flex-col gap-0.5">{chats.filter((c) => !c.categoriaId).map(linha)}</div>

                {categorias.map((categoria) => {
                    const fechada = fechadas.includes(categoria.id);
                    const visiveis = chats.filter((c) => c.categoriaId === categoria.id && (!fechada || c.id === chatAtivo?.id || c.id === vozId || naoLidasDe(c)));
                    return (
                        <section key={categoria.id} className="mt-4">
                            <div className="group mb-1 flex items-center pr-1">
                                <button
                                    type="button"
                                    aria-expanded={!fechada}
                                    title={categoria.nome}
                                    onClick={() => setFechadas(fechada ? fechadas.filter((id) => id !== categoria.id) : [...fechadas, categoria.id])}
                                    className="flex h-6 min-w-0 flex-1 items-center gap-1 text-left text-xs font-medium text-texto-3 transition-colors hover:text-texto"
                                >
                                    <ChevronDown size={12} strokeWidth={2} className={`shrink-0 ${fechada ? "-rotate-90" : ""}`} />
                                    <span className="truncate">{categoria.nome}</span>
                                </button>
                                {gerencia && (
                                    <>
                                        <button
                                            type="button"
                                            aria-label={`Editar categoria ${categoria.nome}`}
                                            title="Editar categoria"
                                            onClick={() => setEditando({ tipo: "categoria", ...categoria, categoriaId: null })}
                                            className={lapis}
                                        >
                                            <Pencil size={14} strokeWidth={1.5} />
                                        </button>
                                        {criarChatEm(categoria.id, `Criar chat em ${categoria.nome}`)}
                                    </>
                                )}
                            </div>
                            <div className="flex flex-col gap-0.5">{visiveis.map(linha)}</div>
                        </section>
                    );
                })}
            </div>

            {editando && (
                <DialogoChat
                    inicial={editando}
                    categorias={categorias}
                    onSalvar={salvar}
                    onExcluir={excluir}
                    onFechar={() => { setEditando(null); onDialogo(null); }}
                />
            )}
        </>
    );
}
