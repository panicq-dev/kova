"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { lerMencoes, listarMencoes, MencoesDoChat } from "@/services/mencaoService";
import { listarAmigos, ouvirAvisos } from "@/services/amigoService";
import { AmigoResponse } from "@/types/usuario";
import ChatPrivado from "./components/chat/ChatPrivado";
import ChatServidor from "./components/chat/ChatServidor";
import PainelChats from "./components/servidores/PainelChats";
import PainelMembros from "./components/servidores/PainelMembros";
import { Chat, listarMembros, listarServidores, Membro, Servidor } from "@/services/servidorService";
import Avatar from "./components/Avatar";
import { somarMencoes } from "./components/ContadorMencoes";
import PreviaConversa from "./components/PreviaConversa";
import ListaServidores from "./components/servidores/ListaServidores";
import BuscarAmigo from "./components/amigos/BuscarAmigo";
import PedidosRecebidos from "./components/amigos/PedidosRecebidos";
import { MessageCircle, Mic, Headphones, Settings, Search, Users, X } from "lucide-react";

// ─── Tela vazia ──────────────────────────────────────────────────────────────

function TelaVazia() {
    return (
        <div className="flex h-full items-center justify-center bg-fundo p-8">
            <div className="w-full max-w-sm">
                <div className="rounded-2xl border border-linha bg-painel p-6">
                    <PreviaConversa />
                </div>
                <h1 className="mt-8 font-titulo text-xl font-medium">Mensagens diretas</h1>
                <p className="mt-2 text-sm text-texto-2">
                    Escolha um amigo na lista para abrir a conversa
                </p>
            </div>
        </div>
    );
}

// ─── Tela de amigos ──────────────────────────────────────────────────────────

function TelaAmigos({ aoAceitar }: { aoAceitar: () => void }) {
    return (
        <div className="flex h-full flex-col bg-fundo">
            <header className="flex h-12 shrink-0 items-center gap-2 border-b border-linha px-4">
                <Users size={18} strokeWidth={1.5} className="text-texto-3" />
                <span className="text-sm font-medium">Amigos</span>
            </header>
            <div className="flex-1 overflow-y-auto">
                <div className="flex max-w-xl flex-col gap-10 p-8">
                    <BuscarAmigo />
                    <PedidosRecebidos aoAceitar={aoAceitar} />
                </div>
            </div>
        </div>
    );
}

// ─── Barra de usuário (rodapé do painel) ─────────────────────────────────────

function BarraUsuario() {
    const [username, setUsername] = useState("");

    useEffect(() => {
        setUsername(localStorage.getItem("nexus_username") || "Usuário");
    }, []);

    const acoes = [
        { Icon: Mic, rotulo: "Microfone" },
        { Icon: Headphones, rotulo: "Áudio" },
        { Icon: Settings, rotulo: "Configurações" },
    ];

    return (
        <div className="flex h-14 shrink-0 items-center gap-2 border-t border-linha px-2">
            {username && <Avatar nome={username} online />}
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-texto">{username}</p>
                <p className="text-xs text-texto-3">Online</p>
            </div>
            <div className="flex items-center">
                {acoes.map(({ Icon, rotulo }) => (
                    <button
                        key={rotulo}
                        aria-label={rotulo}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto"
                    >
                        <Icon size={16} strokeWidth={1.5} />
                    </button>
                ))}
            </div>
        </div>
    );
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function Home() {
    const router = useRouter();
    const [amigos, setAmigos] = useState<AmigoResponse[]>([]);
    const [selecionado, setSelecionado] = useState<AmigoResponse | null>(null);
    const [carregando, setCarregando] = useState(true);
    const [tela, setTela] = useState<"amigos" | null>(null);
    const [servidores, setServidores] = useState<Servidor[]>([]);
    const [servidorId, setServidorId] = useState<string | null>(null);
    const servidor = servidores.find((s) => s.id === servidorId);
    const [chat, setChat] = useState<Chat | null>(null);
    // Por código de convite. O painel e o chat usam a mesma lista, para a cor do cargo bater nos dois.
    const [membrosPorServidor, setMembrosPorServidor] = useState<Record<string, Membro[] | "erro">>({});
    const [conexoes, setConexoes] = useState(0); // cada conexão nova busca os membros de novo
    const codigoConvite = servidor?.codigoConvite;
    const membros = codigoConvite ? membrosPorServidor[codigoConvite] : undefined;

    const carregarMembros = (codigo: string) =>
        listarMembros(codigo).then((lista) => setMembrosPorServidor((atuais) => ({ ...atuais, [codigo]: lista })));

    const recarregarMembros = async () => { if (codigoConvite) await carregarMembros(codigoConvite); };

    useEffect(() => {
        if (!codigoConvite) return;
        carregarMembros(codigoConvite).catch(() =>
            setMembrosPorServidor((atuais) => ({ ...atuais, [codigoConvite]: atuais[codigoConvite] ?? "erro" })));
    }, [codigoConvite, conexoes]);

    const [mencoes, setMencoes] = useState<MencoesDoChat[]>([]);
    const [visivel, setVisivel] = useState(true); // aba do navegador na frente
    const chatId = chat?.id;
    const totalMencoes = somarMencoes(mencoes);

    function carregarMencoes() {
        listarMencoes().then(setMencoes).catch(console.error);
    }

    useEffect(() => {
        const atualizar = () => setVisivel(!document.hidden);
        document.addEventListener("visibilitychange", atualizar);
        return () => document.removeEventListener("visibilitychange", atualizar);
    }, []);

    // Chat aberto e à vista conta como lido.
    useEffect(() => {
        if (!chatId || !visivel || !mencoes.some((m) => m.chatId === chatId)) return;
        lerMencoes(chatId)
            .then(() => setMencoes((atuais) => atuais.filter((m) => m.chatId !== chatId)))
            .catch(console.error);
    }, [chatId, visivel, mencoes]);

    useEffect(() => {
        document.title = totalMencoes > 0 ? `(${totalMencoes}) Kova` : "Kova";
        return () => { document.title = "Kova"; };
    }, [totalMencoes]);

    function abrirServidor(novo: Servidor) {
        if (novo.id === servidorId) return;
        setServidorId(novo.id);
        setChat(null);
        setSelecionado(null);
        setTela(null);
    }

    function servidorRenomeado(novo: Servidor) {
        setServidores((atuais) => atuais.map((s) => (s.id === novo.id ? novo : s)));
    }

    function mudarPresenca(id: string, online: boolean) {
        const trocar = <T extends { id: string; online: boolean }>(lista: T[]) => lista.map((x) => (x.id === id ? { ...x, online } : x));
        setAmigos(trocar);
        setMembrosPorServidor((atuais) =>
            Object.fromEntries(Object.entries(atuais).map(([codigo, lista]) => [codigo, lista === "erro" ? lista : trocar(lista)])));
    }

    function carregarAmigos() {
        listarAmigos()
            .then(setAmigos)
            .catch(console.error)
            .finally(() => setCarregando(false));
    }

    useEffect(() => {
        const token = localStorage.getItem("nexus_token");
        if (!token) {
            router.replace("/auth/login");
            return;
        }

        // Mantém um servidor criado antes de a lista chegar.
        listarServidores()
            .then((salvos) => setServidores((atuais) => [...salvos, ...atuais.filter((a) => !salvos.some((x) => x.id === a.id))]))
            .catch(console.error);
        carregarAmigos();
        return ouvirAvisos({
            aoAceitarAmizade: carregarAmigos,
            aoMudarPresenca: mudarPresenca,
            aoMencionar: carregarMencoes,
            aoConectar: () => { carregarAmigos(); carregarMencoes(); setConexoes((n) => n + 1); },
        });
    }, []);

    return (
        <div className="flex h-screen overflow-hidden bg-fundo text-texto">

            {/* ── Barra lateral de ícones ── */}
            <nav className="flex w-[72px] shrink-0 flex-col items-center gap-2 border-r border-linha bg-fundo py-3">
                <div className="flex h-12 w-12 items-center justify-center font-titulo text-lg font-semibold text-texto">
                    K
                </div>

                <div className="h-px w-8 bg-linha" />

                <button
                    aria-label="Mensagens diretas"
                    title="Mensagens diretas"
                    onClick={() => { setServidorId(null); setChat(null); }}
                    className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors hover:bg-destaque hover:text-white ${
                        servidor ? "bg-superficie text-texto-2" : "bg-elevado text-texto"
                    }`}
                >
                    <MessageCircle size={20} strokeWidth={1.5} />
                </button>

                <div className="h-px w-8 bg-linha" />

                <ListaServidores
                    servidores={servidores}
                    mencoes={mencoes}
                    ativoId={servidor?.id}
                    onSelecionar={abrirServidor}
                    onCriar={(novo) => { setServidores((atuais) => [...atuais, novo]); abrirServidor(novo); }}
                />
            </nav>

            {/* ── Painel de DMs ── */}
            <aside className="flex w-60 shrink-0 flex-col bg-painel">

                {servidor ? (
                    <PainelChats key={servidor.id} servidor={servidor} mencoes={mencoes} chatAtivo={chat} onSelecionar={setChat} onRenomear={servidorRenomeado} onMudarCargos={recarregarMembros} />
                ) : (
                    <>
                <div className="shrink-0 border-b border-linha p-3">
                    <button className="flex h-8 w-full cursor-text items-center gap-2 rounded-md bg-fundo px-2 text-sm text-texto-3 transition-colors hover:text-texto-2">
                        <Search size={16} strokeWidth={1.5} />
                        Buscar conversa
                    </button>
                </div>

                <div className="px-2 pt-2">
                    <button
                        onClick={() => { setTela("amigos"); setSelecionado(null); }}
                        className={`flex h-10 w-full items-center gap-3 rounded-md px-2 text-sm font-medium transition-colors ${
                            tela === "amigos" ? "bg-elevado text-texto" : "text-texto-2 hover:bg-superficie hover:text-texto"
                        }`}
                    >
                        <Users size={18} strokeWidth={1.5} />
                        Amigos
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-2 pb-2">
                    <p className="mb-2 mt-4 px-2 text-xs font-medium text-texto-3">Mensagens diretas</p>

                    {carregando ? (
                        <p className="px-2 py-1 text-sm text-texto-3">Carregando…</p>
                    ) : amigos.length === 0 ? (
                        <p className="px-2 py-1 text-sm text-texto-3">Nenhum amigo ainda</p>
                    ) : (
                        <div className="flex flex-col gap-0.5">
                            {amigos.map((amigo) => {
                                const ativo = selecionado?.id === amigo.id;
                                return (
                                    <button
                                        key={amigo.id}
                                        onClick={() => { setSelecionado(amigo); setTela(null); }}
                                        className={`group flex h-11 w-full items-center gap-3 rounded-md px-2 text-left transition-colors ${
                                            ativo
                                                ? "bg-elevado text-texto"
                                                : "text-texto-2 hover:bg-superficie hover:text-texto"
                                        }`}
                                    >
                                        <Avatar nome={amigo.nome} online={amigo.online} borda={ativo ? "var(--color-elevado)" : "var(--color-painel)"} />
                                        <span className="flex-1 truncate text-sm font-medium">{amigo.nome}</span>
                                        {ativo && (
                                            <X
                                                size={16}
                                                strokeWidth={1.5}
                                                aria-label="Fechar conversa"
                                                className="shrink-0 text-texto-3 hover:text-texto"
                                                onClick={(e: React.MouseEvent) => {
                                                    e.stopPropagation();
                                                    setSelecionado(null);
                                                }}
                                            />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
                    </>
                )}

                <BarraUsuario />
            </aside>

            {/* ── Área principal ── */}
            <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
                {servidor ? (
                    chat && <ChatServidor key={chat.id} chat={chat} membros={Array.isArray(membros) ? membros : []} />
                ) : selecionado ? (
                    <ChatPrivado amigo={{ id: selecionado.id, nomeDeUsuario: selecionado.nome }} online={amigos.find((a) => a.id === selecionado.id)?.online} />
                ) : tela === "amigos" ? (
                    <TelaAmigos aoAceitar={carregarAmigos} />
                ) : (
                    <TelaVazia />
                )}
            </main>

            {/* ── Membros do servidor ── */}
            {servidor?.codigoConvite && <PainelMembros servidor={servidor} membros={membros} onMudar={recarregarMembros} />}
        </div>
    );
}
