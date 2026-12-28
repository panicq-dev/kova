"use client";

import { CSSProperties, useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { listarNaoLidas, marcarComoLida, NaoLidas } from "@/services/naoLidasService";
import { listarAmigos, listarPedidos, ouvirAvisos, PedidoAmizade } from "@/services/amigoService";
import { chatPrivado } from "@/services/chatPrivadoService";
import { buscarUsuarioPorId, salvarStatus } from "@/services/usuarioService";
import { atalhoDe } from "@/services/atalho";
import { alternarAudio, alternarMicrofone, usePreferencias } from "@/services/preferenciasService";
import { contem } from "@/services/texto";
import { AmigoResponse, Status, STATUS, Visual } from "@/types/usuario";
import ChamadaDeVoz from "./components/ChamadaDeVoz";
import ChamadaRecebida from "./components/ChamadaRecebida";
import ChatPrivado from "./components/chat/ChatPrivado";
import { Aviso } from "./components/chat/ListaMensagens";
import Configuracoes from "./components/Configuracoes";
import ChatServidor from "./components/chat/ChatServidor";
import BoasVindas from "./components/servidores/BoasVindas";
import DialogoConvidar from "./components/servidores/DialogoConvidar";
import PainelChats, { Dialogo } from "./components/servidores/PainelChats";
import PainelMembros from "./components/servidores/PainelMembros";
import { encerrarChamada, ligarPara } from "@/services/chamadaService";
import { Chat, entrarNaVoz, listarMembros, listarServidores, Membro, Permissao, pode, podeModerar, Servidor } from "@/services/servidorService";
import Avatar, { Visuais } from "./components/Avatar";
import Contador, { somar } from "./components/Contador";
import PerfilUsuario, { AbrirPerfil } from "./components/PerfilUsuario";
import PreviaConversa from "./components/PreviaConversa";
import { corDoServidor } from "./components/servidores/IconeServidor";
import ListaServidores from "./components/servidores/ListaServidores";
import TelaAmigos from "./components/amigos/TelaAmigos";
import { MessageCircle, Mic, MicOff, Headphones, HeadphoneOff, Settings, Search, Users, X } from "lucide-react";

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

function BarraUsuario({ status, recado, onAbrirPerfil, onConfigurar }: { status: Status; recado: string; onAbrirPerfil: AbrirPerfil; onConfigurar: () => void }) {
    const [username, setUsername] = useState("");
    const { mudo, surdo } = usePreferencias();
    const semMicrofone = mudo || surdo;

    useEffect(() => {
        setUsername(localStorage.getItem("nexus_username") || "Usuário");
    }, []);

    const acoes = [
        { Icon: semMicrofone ? MicOff : Mic, rotulo: semMicrofone ? "Ligar microfone" : "Silenciar microfone", acao: alternarMicrofone, desligado: semMicrofone },
        { Icon: surdo ? HeadphoneOff : Headphones, rotulo: surdo ? "Ligar áudio" : "Silenciar áudio", acao: alternarAudio, desligado: surdo },
        { Icon: Settings, rotulo: "Configurações", acao: onConfigurar, desligado: false },
    ];

    return (
        <div className="flex h-14 shrink-0 items-center gap-2 border-t border-linha px-2">
            <button
                type="button"
                title="Meu perfil"
                onClick={(e) => onAbrirPerfil({ id: chatPrivado.getTokenInfo().userId, nome: username }, e.currentTarget)}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left transition-colors hover:bg-superficie"
            >
                {username && <Avatar nome={username} status={status} />}
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-texto">{username}</span>
                    <span title={recado || undefined} className="block truncate text-xs text-texto-3">{recado || STATUS[status].nome}</span>
                </span>
            </button>
            <div className="flex items-center">
                {acoes.map(({ Icon, rotulo, acao, desligado }) => (
                    <button
                        key={rotulo}
                        type="button"
                        onClick={acao}
                        aria-label={rotulo}
                        title={rotulo}
                        className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-elevado ${desligado ? "text-erro" : "text-texto-3 hover:text-texto"}`}
                    >
                        <Icon size={16} strokeWidth={1.5} />
                    </button>
                ))}
            </div>
        </div>
    );
}

type Destino = { id: string; nome: string; servidorId?: string };

export default function Home() {
    const router = useRouter();
    const [amigos, setAmigos] = useState<AmigoResponse[]>([]);
    const [selecionado, setSelecionado] = useState<AmigoResponse | null>(null);
    const [carregando, setCarregando] = useState(true);
    const [tela, setTela] = useState<"amigos" | null>(null);
    // no celular cabe uma coisa por vez: a lista ou a conversa
    const [verLista, setVerLista] = useState(true);
    const [servidores, setServidores] = useState<Servidor[]>([]);
    const [servidorId, setServidorId] = useState<string | null>(null);
    const servidor = servidores.find((s) => s.id === servidorId);
    const [chatEscolhido, setChat] = useState<Chat | null>(null);
    const chat = servidor ? chatEscolhido : null;
    const [membrosPorServidor, setMembrosPorServidor] = useState<Record<string, Membro[] | "erro">>({});
    const [conexoes, setConexoes] = useState(0);
    const [dialogo, setDialogo] = useState<Dialogo>(null);
    const [chamada, setChamada] = useState<(Destino & { url?: string; token?: string; chamando?: boolean }) | null>(null);
    const [avisos, setAvisos] = useState<Aviso[]>([]);
    const [configurando, setConfigurando] = useState(false);
    const [busca, setBusca] = useState("");
    const amigosAchados = amigos.filter((a) => contem(a.nome, busca));
    const { teclas } = usePreferencias();
    const ligando = useRef<Destino | null>(null);
    const [palco, setPalco] = useState<HTMLElement | null>(null);
    const [lugarNaVoz, setLugarNaVoz] = useState<HTMLElement | null>(null);
    const [tocando, setTocando] = useState<Destino | null>(null);
    const voz = chamada && (!chamada.servidorId || servidores.some((s) => s.id === chamada.servidorId)) ? chamada : null;
    const recebendo = tocando && tocando.id !== voz?.id ? tocando : null;
    const naConversa = !servidor && !!recebendo && selecionado?.id === recebendo.id;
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

    const [eu, setEu] = useState<{ status: Status; recado: string }>({ status: Status.Online, recado: "" });
    const [meuVisual, setMeuVisual] = useState<[string, Visual][]>([]);
    const visuais = new Map<string, Visual>([
        ...amigos.map((a) => [a.nome, a] as const),
        ...(Array.isArray(membros) ? membros.map((m) => [m.nome, m] as const) : []),
        ...meuVisual,
    ]);
    const [perfil, setPerfil] = useState<{ usuario: { id: string; nome: string }; posicao: DOMRect; souEu: boolean } | null>(null);
    const abrirPerfil: AbrirPerfil = ({ id, nome }, alvo) =>
        setPerfil({ usuario: { id, nome }, posicao: alvo.getBoundingClientRect(), souEu: id === chatPrivado.getTokenInfo().userId });
    const membroDoPerfil = Array.isArray(membros) ? membros.find((m) => m.id === perfil?.usuario.id) : undefined;
    const amigoDoPerfil = amigos.find((a) => a.id === perfil?.usuario.id);

    function abrirConversa(amigo: AmigoResponse) {
        setServidorId(null);
        setChat(null);
        setTela(null);
        setSelecionado(amigo);
        setVerLista(false);
        setPerfil(null);
    }

    const [naoLidasSalvas, setNaoLidas] = useState<NaoLidas[]>([]);
    const [pedidos, setPedidos] = useState<PedidoAmizade[]>([]);
    const [visivel, setVisivel] = useState(true);
    const escondida = verLista && typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
    const conversaId = servidor ? chat?.id : selecionado?.id;
    const lendoId = visivel && !escondida ? conversaId : undefined;
    const lendo = naoLidasSalvas.find((n) => n.conversaId === lendoId);
    const naoLidas = naoLidasSalvas.filter((n) => n !== lendo);
    const privadas = naoLidas.filter((n) => !n.servidorId);
    const pedidosRecebidos = pedidos.filter((p) => !p.enviado).length;
    const novidadesPrivadas = somar(privadas, "total") + pedidosRecebidos;
    const novidades = novidadesPrivadas + somar(naoLidas, "mencoes");

    function carregarNaoLidas() {
        listarNaoLidas().then(setNaoLidas).catch(console.error);
    }

    function carregarPedidos() {
        listarPedidos().then(setPedidos).catch(console.error);
    }

    function contarNova(conversaId: string, servidorId: string | null, mencionado: boolean) {
        setNaoLidas((atuais) => {
            const antes = atuais.find((n) => n.conversaId === conversaId);
            return [...atuais.filter((n) => n !== antes), {
                conversaId, servidorId, total: (antes?.total ?? 0) + 1, mencoes: (antes?.mencoes ?? 0) + (mencionado ? 1 : 0),
            }];
        });
    }

    useEffect(() => {
        const atualizar = () => setVisivel(!document.hidden);
        document.addEventListener("visibilitychange", atualizar);
        return () => document.removeEventListener("visibilitychange", atualizar);
    }, []);

    useEffect(() => {
        if (!lendo) return;
        // se chegar outra durante o pedido, ela entra como um item novo e é lida em seguida
        marcarComoLida(lendo.conversaId)
            .then(() => setNaoLidas((atuais) => atuais.filter((n) => n !== lendo)))
            .catch(console.error);
    }, [lendo]);

    useEffect(() => {
        document.title = novidades > 0 ? `(${novidades}) Kova` : "Kova";
        return () => { document.title = "Kova"; };
    }, [novidades]);

    function abrirServidor(novo: Servidor) {
        if (novo.id === servidorId) return;
        setServidorId(novo.id);
        setDialogo(null);
        setChat(null);
        setSelecionado(null);
        setTela(null);
    }

    async function mudarVoz(destino: Destino | null) {
        if (destino && destino.id === voz?.id) return;
        const acesso = destino && await (destino.servidorId ? entrarNaVoz(destino.id) : ligarPara(destino.id));
        if (voz && !voz.servidorId) encerrarChamada(voz.id).catch(console.error);
        ligando.current = null;
        setChamada(destino && acesso && { ...destino, ...acesso });
    }

    async function ligar(destino: Destino) {
        if (destino.id === voz?.id) return;
        if (voz && !voz.servidorId) encerrarChamada(voz.id).catch(console.error);
        ligando.current = destino;
        setChamada({ ...destino, chamando: true });
        try {
            const acesso = await ligarPara(destino.id);
            if (ligando.current === destino) setChamada((atual) => atual && { ...atual, ...acesso });
            // desliguei antes da resposta: o amigo começou a tocar depois do meu aviso de saída
            else if (ligando.current?.id !== destino.id) encerrarChamada(destino.id).catch(console.error);
        } catch (err) {
            if (ligando.current !== destino) return;
            setChamada(null);
            throw err;
        }
    }

    async function atender(quem: Destino) {
        await mudarVoz(quem);
        const amigo = amigos.find((a) => a.id === quem.id);
        if (amigo) abrirConversa(amigo);
    }

    function avisar({ id }: Destino, texto: string) {
        setAvisos((atuais) => [...atuais, { id: crypto.randomUUID(), amigoId: id, texto, quando: new Date().toISOString() }]);
    }

    const avisarQueNaoAtendi = (quem: Destino) =>
        avisar(quem, `Você não aceitou a chamada de ${quem.nome}. Quando puder, retorne a ligação.`);

    function recusar(quem: Destino) {
        setTocando(null);
        avisarQueNaoAtendi(quem);
        encerrarChamada(quem.id).catch(console.error);
    }

    function semResposta(quem: Destino) {
        avisar(quem, `${quem.nome} não aceitou a sua chamada no momento. Que tal enviar uma mensagem ou tentar novamente mais tarde?`);
        setChamada(null);
    }

    const aoEncerrarChamada = useEffectEvent((id: string) => {
        if (recebendo?.id === id) avisarQueNaoAtendi(recebendo);
        setTocando((atual) => (atual?.id === id ? null : atual));
        if (chamada?.id !== id) return;
        if (chamada.chamando) semResposta(chamada);
        else setChamada(null);
    });

    const aoDesfazerAmizade = useEffectEvent((id: string) => {
        setAmigos((atuais) => atuais.filter((a) => a.id !== id));
        setNaoLidas((atuais) => atuais.filter((n) => n.conversaId !== id));
        setTocando((atual) => (atual?.id === id ? null : atual));
        setChamada((atual) => (atual?.id === id ? null : atual));
        if (selecionado?.id !== id) return;
        setSelecionado(null);
        setVerLista(true);
    });

    const aoApertarTecla = useEffectEvent((e: KeyboardEvent) => {
        const atalho = !e.repeat && atalhoDe(e);
        if (!atalho) return;
        if (atalho === teclas.microfone) alternarMicrofone();
        else if (atalho === teclas.audio) alternarAudio();
        else if (atalho === teclas.desligar && voz) mudarVoz(null);
        else return;
        e.preventDefault();
    });

    useEffect(() => {
        const ouvir = (e: KeyboardEvent) => aoApertarTecla(e);
        window.addEventListener("keydown", ouvir);
        return () => window.removeEventListener("keydown", ouvir);
    }, []);

    function servidorEditado(novo: Servidor) {
        setServidores((atuais) => atuais.map((s) => (s.id === novo.id ? novo : s)));
    }

    function carregarMeuStatus() {
        buscarUsuarioPorId(chatPrivado.getTokenInfo().userId)
            .then((u) => {
                setEu({ status: u.status ?? Status.Online, recado: u.recado ?? "" });
                setMeuVisual([[u.nomeDeUsuario, u]]);
            })
            .catch(console.error);
    }

    function mudarPresenca(id: string, status: Status, recado: string | null) {
        if (id === chatPrivado.getTokenInfo().userId) carregarMeuStatus();
        const trocar = <T extends { id: string; status: Status; recado: string | null }>(lista: T[]) => lista.map((x) => (x.id === id ? { ...x, status, recado } : x));
        setAmigos(trocar);
        setMembrosPorServidor((atuais) =>
            Object.fromEntries(Object.entries(atuais).map(([codigo, lista]) => [codigo, lista === "erro" ? lista : trocar(lista)])));
    }

    async function mudarMeuStatus(status: Status, recado: string) {
        await salvarStatus(status, recado);
        setEu({ status, recado: recado.trim() });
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

        listarServidores()
            .then((salvos) => setServidores((atuais) => [...salvos, ...atuais.filter((a) => !salvos.some((x) => x.id === a.id))]))
            .catch(console.error);
        carregarAmigos();
        carregarMeuStatus();
        return ouvirAvisos({
            aoAceitarAmizade: () => { carregarAmigos(); carregarPedidos(); },
            aoMudarPedidos: carregarPedidos,
            aoDesfazerAmizade: (id) => aoDesfazerAmizade(id),
            aoMudarPresenca: mudarPresenca,
            aoReceberPrivada: ({ remetenteId }) => { if (remetenteId !== chatPrivado.getTokenInfo().userId) contarNova(remetenteId, null, false); },
            aoReceberNoServidor: contarNova,
            aoMudarServidores: () => {
                listarServidores().then(setServidores).catch(console.error);
                carregarNaoLidas();
                setConexoes((n) => n + 1);
            },
            aoMudarPerfil: () => { carregarMeuStatus(); carregarAmigos(); setConexoes((n) => n + 1); },
            aoReceberChamada: (id, nome) => setTocando({ id, nome }),
            aoAtenderChamada: (id) => setTocando((atual) => (atual?.id === id ? null : atual)),
            aoEncerrarChamada: (id) => aoEncerrarChamada(id),
            aoConectar: () => { carregarAmigos(); carregarPedidos(); carregarNaoLidas(); setConexoes((n) => n + 1); },
        });
    }, []);

    return (
        <Visuais.Provider value={visuais}>
        <div
            className={`flex h-dvh overflow-hidden bg-fundo text-texto ${servidor ? "tema-servidor" : ""}`}
            style={servidor && ({ "--cor-servidor": corDoServidor(servidor) } as CSSProperties)}
        >

            <nav className={`${verLista ? "" : "max-md:hidden"} flex w-[72px] shrink-0 flex-col items-center gap-2 border-r border-linha bg-fundo py-3`}>
                <div className="flex h-12 w-12 items-center justify-center font-titulo text-lg font-semibold text-texto">
                    K
                </div>

                <div className="h-px w-8 bg-linha" />

                <button
                    aria-label="Mensagens diretas"
                    title="Mensagens diretas"
                    onClick={() => { setServidorId(null); setChat(null); }}
                    className={`relative flex h-12 w-12 items-center justify-center rounded-xl transition-colors hover:bg-destaque hover:text-white ${
                        servidor ? "bg-superficie text-texto-2" : "bg-elevado text-texto"
                    }`}
                >
                    <MessageCircle size={20} strokeWidth={1.5} />
                    <Contador total={novidadesPrivadas} um="novidade" varios="novidades" className="absolute -bottom-0.5 -right-0.5 ring-2 ring-fundo" />
                </button>

                <div className="h-px w-8 bg-linha" />

                <ListaServidores
                    servidores={servidores}
                    naoLidas={naoLidas}
                    ativoId={servidor?.id}
                    onSelecionar={abrirServidor}
                    onCriar={(novo) => { setServidores((atuais) => [...atuais, novo]); abrirServidor(novo); }}
                />
            </nav>

            <aside className={`${verLista ? "max-md:w-auto max-md:min-w-0 max-md:flex-1" : "max-md:hidden"} flex w-60 shrink-0 flex-col bg-painel`}>

                {servidor ? (
                    <PainelChats
                        key={servidor.id}
                        servidor={servidor}
                        membros={Array.isArray(membros) ? membros : []}
                        naoLidas={naoLidas}
                        chatAtivo={chat}
                        vozId={voz?.id}
                        lugarNaVoz={setLugarNaVoz}
                        dialogo={dialogo}
                        onDialogo={setDialogo}
                        onSelecionar={setChat}
                        onAbrir={(novo) => { setChat(novo); setVerLista(false); }}
                        onVoz={mudarVoz}
                        onEditar={servidorEditado}
                        onExcluir={(id) => { setServidores((atuais) => atuais.filter((s) => s.id !== id)); setNaoLidas((atuais) => atuais.filter((n) => n.servidorId !== id)); }}
                        onMudarMembros={recarregarMembros}
                        onAbrirPerfil={abrirPerfil}
                    />
                ) : (
                    <>
                <div className="shrink-0 border-b border-linha p-3">
                    <label className="flex h-8 w-full cursor-text items-center gap-2 rounded-md bg-fundo px-2 text-texto-3 transition-colors focus-within:outline focus-within:outline-destaque">
                        <Search size={16} strokeWidth={1.5} className="shrink-0" />
                        <input
                            type="text"
                            aria-label="Buscar conversa"
                            placeholder="Buscar conversa"
                            value={busca}
                            onChange={(e) => setBusca(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Escape") setBusca(""); }}
                            autoComplete="off"
                            className="min-w-0 flex-1 bg-transparent text-sm text-texto outline-none placeholder:text-texto-3"
                        />
                    </label>
                </div>

                <div className="px-2 pt-2">
                    <button
                        onClick={() => { setTela("amigos"); setSelecionado(null); setVerLista(false); }}
                        className={`flex h-10 w-full items-center gap-3 rounded-md px-2 text-sm font-medium transition-colors ${
                            tela === "amigos" ? "bg-elevado text-texto" : "text-texto-2 hover:bg-superficie hover:text-texto"
                        }`}
                    >
                        <Users size={18} strokeWidth={1.5} />
                        <span className="flex-1 text-left">Amigos</span>
                        <Contador total={pedidosRecebidos} um="pedido recebido" varios="pedidos recebidos" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-2 pb-2">
                    <p className="mb-2 mt-4 px-2 text-xs font-medium text-texto-3">Mensagens diretas</p>

                    {carregando ? (
                        <p className="px-2 py-1 text-sm text-texto-3">Carregando…</p>
                    ) : amigos.length === 0 ? (
                        <p className="px-2 py-1 text-sm text-texto-3">Nenhum amigo ainda</p>
                    ) : amigosAchados.length === 0 ? (
                        <p role="status" className="px-2 py-1 text-sm text-texto-3">Nenhuma conversa encontrada</p>
                    ) : (
                        <div className="flex flex-col gap-0.5">
                            {amigosAchados.map((amigo) => {
                                const ativo = selecionado?.id === amigo.id;
                                const novas = somar(privadas.filter((n) => n.conversaId === amigo.id), "total");
                                return (
                                    <button
                                        key={amigo.id}
                                        onClick={() => { setSelecionado(amigo); setTela(null); setVerLista(false); }}
                                        className={`group flex h-11 w-full items-center gap-3 rounded-md px-2 text-left transition-colors ${
                                            ativo
                                                ? "bg-elevado text-texto"
                                                : `${novas > 0 ? "text-texto" : "text-texto-2"} hover:bg-superficie hover:text-texto`
                                        }`}
                                    >
                                        <Avatar nome={amigo.nome} status={amigo.status} borda={ativo ? "var(--color-elevado)" : "var(--color-painel)"} />
                                        <span className="min-w-0 flex-1">
                                            <span className={`block truncate text-sm ${novas > 0 ? "font-semibold" : "font-medium"}`}>{amigo.nome}</span>
                                            {amigo.recado && <span title={amigo.recado} className="block truncate text-xs text-texto-3">{amigo.recado}</span>}
                                        </span>
                                        <Contador total={novas} um="mensagem não lida" varios="mensagens não lidas" />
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

                {voz && (
                    <ChamadaDeVoz
                        key={voz.id}
                        url={voz.url}
                        token={voz.token}
                        nome={voz.nome}
                        chamando={!!voz.chamando}
                        onAtendida={() => setChamada((atual) => atual && { ...atual, chamando: false })}
                        onSemResposta={() => { semResposta(voz); encerrarChamada(voz.id).catch(console.error); }}
                        palco={palco}
                        lugarNaLista={lugarNaVoz}
                        onSair={() => mudarVoz(null)}
                        onAbrirPerfil={abrirPerfil}
                    />
                )}
                <BarraUsuario {...eu} onAbrirPerfil={abrirPerfil} onConfigurar={() => setConfigurando(true)} />
            </aside>

            {configurando && <Configuracoes onFechar={() => setConfigurando(false)} />}

            {servidor?.codigoConvite && dialogo === "convidar" && (
                <DialogoConvidar servidor={servidor} membros={Array.isArray(membros) ? membros : []} amigos={amigos} onFechar={() => setDialogo(null)} />
            )}

            {recebendo && (
                <ChamadaRecebida
                    key={recebendo.id}
                    nome={recebendo.nome}
                    palco={naConversa ? palco : null}
                    som={eu.status !== Status.NaoPerturbe}
                    onAtender={() => atender(recebendo)}
                    onRecusar={() => recusar(recebendo)}
                />
            )}

            <div className={`${verLista ? "max-md:hidden" : ""} relative flex min-w-0 flex-1`}>
            <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
                {servidor ? (
                    chat && (
                        <ChatServidor
                            key={chat.id}
                            chat={chat}
                            membros={Array.isArray(membros) ? membros : []}
                            podeModerar={pode(servidor, Permissao.GerenciarChats)}
                            onVoltar={() => setVerLista(true)}
                            boasVindas={Array.isArray(membros) && membros.length === 1 && (
                                <BoasVindas servidor={servidor} onConvidar={() => setDialogo("convidar")} onPersonalizar={() => setDialogo("configurar")} onCriarChat={() => setDialogo("criar-chat")} />
                            )}
                            onAbrirPerfil={abrirPerfil}
                        />
                    )
                ) : selecionado ? (
                    <ChatPrivado key={selecionado.id} amigo={{ id: selecionado.id, nomeDeUsuario: selecionado.nome }} status={amigos.find((a) => a.id === selecionado.id)?.status} onAbrirPerfil={abrirPerfil} onLigar={() => ligar({ id: selecionado.id, nome: selecionado.nome })} emChamada={voz?.id === selecionado.id || naConversa} palco={setPalco} avisos={avisos.filter((a) => a.amigoId === selecionado.id)} onVoltar={() => setVerLista(true)} />
                ) : tela === "amigos" ? (
                    <TelaAmigos
                        amigos={amigos}
                        pedidos={pedidos}
                        carregando={carregando}
                        onConversar={abrirConversa}
                        onLigar={(amigo) => { abrirConversa(amigo); ligar({ id: amigo.id, nome: amigo.nome }).catch(() => avisar({ id: amigo.id, nome: amigo.nome }, "Não foi possível ligar.")); }}
                        onAbrirPerfil={abrirPerfil}
                        onMudar={() => { carregarAmigos(); carregarPedidos(); }}
                        onVoltar={() => setVerLista(true)}
                    />
                ) : (
                    <TelaVazia />
                )}
            </main>

            {servidor?.codigoConvite && <PainelMembros servidor={servidor} membros={membros} onMudar={recarregarMembros} onAbrirPerfil={abrirPerfil} />}
            </div>

            {perfil && (
                <PerfilUsuario
                    usuario={perfil.usuario}
                    posicao={perfil.posicao}
                    souEu={perfil.souEu}
                    status={perfil.souEu ? eu.status : (membroDoPerfil ?? amigoDoPerfil)?.status}
                    recado={(perfil.souEu ? eu : (membroDoPerfil ?? amigoDoPerfil))?.recado ?? ""}
                    onMudarStatus={mudarMeuStatus}
                    membro={membroDoPerfil}
                    moderar={servidor && membroDoPerfil && podeModerar(servidor, membroDoPerfil, chatPrivado.getTokenInfo().userId) ? servidor : undefined}
                    emChamada={!!voz}
                    onEditar={() => { setPerfil(null); setConfigurando(true); }}
                    amigo={!!amigoDoPerfil}
                    pedido={pedidos.find((p) => p.usuarioId === perfil.usuario.id)}
                    onConversar={amigoDoPerfil && selecionado?.id !== amigoDoPerfil.id ? () => abrirConversa(amigoDoPerfil) : undefined}
                    onFechar={() => setPerfil(null)}
                />
            )}
        </div>
        </Visuais.Provider>
    );
}
