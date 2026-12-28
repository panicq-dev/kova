"use client";

import { type FormEvent, type KeyboardEvent, useEffect, useState } from "react";
import { Room } from "livekit-client";
import { atalhoDe, nomeDoAtalho } from "@/services/atalho";
import { logoutUsuario } from "@/services/authService";
import { chatPrivado } from "@/services/chatPrivadoService";
import { Acao, salvarPreferencias, usePreferencias } from "@/services/preferenciasService";
import { buscarUsuarioPorId, salvarPerfil } from "@/services/usuarioService";
import { Visual } from "@/types/usuario";
import Avatar, { corDoNome } from "./Avatar";
import { CampoCor, CampoEstampa } from "./CamposVisuais";
import Capa from "./Capa";
import TelaConfig, { AbaConfig } from "./TelaConfig";

const ACOES: { id: Acao; nome: string }[] = [
    { id: "microfone", nome: "Silenciar ou ligar o microfone" },
    { id: "audio", nome: "Silenciar ou ligar o áudio" },
    { id: "desligar", nome: "Sair da chamada" },
];
type Aba = "perfil" | "audio" | "atalhos" | "sair";
const ABAS: AbaConfig<Aba>[] = [
    { id: "perfil", nome: "Meu perfil" },
    { id: "audio", nome: "Voz e áudio" },
    { id: "atalhos", nome: "Teclas de atalho" },
    { id: "sair", nome: "Sair da conta", perigo: true },
];
const titulo = "font-titulo text-xl font-medium";
const campo = "w-full rounded-lg border border-linha bg-painel px-3 text-sm outline-none transition-colors placeholder:text-texto-3 focus:border-destaque";

export default function Configuracoes({ onFechar }: { onFechar: () => void }) {
    const [aba, setAba] = useState<Aba>("perfil");

    return (
        <TelaConfig rotulo="Configurações" titulo="Configurações" abas={ABAS} aba={aba} onAba={setAba} onFechar={onFechar}>
            {/* escondida em vez de desmontada, para não perder o que ainda não foi salvo */}
            <div hidden={aba !== "perfil"}><AbaPerfil /></div>
            {aba === "audio" && <AbaAudio />}
            {aba === "atalhos" && <AbaAtalhos />}
            {aba === "sair" && <AbaSair />}
        </TelaConfig>
    );
}

type Perfil = { bio: string; pronomes: string; estampa: number } & Visual;

function AbaPerfil() {
    const [nome, setNome] = useState("");
    const [salvo, setSalvo] = useState<Perfil | null>(null);
    const [dados, setDados] = useState<Perfil | null>(null);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const cor = dados?.cor ?? corDoNome(nome);
    const mudou = JSON.stringify(dados) !== JSON.stringify(salvo);

    useEffect(() => {
        buscarUsuarioPorId(chatPrivado.getTokenInfo().userId).then((u) => {
            const perfil = { bio: u.bio ?? "", pronomes: u.pronomes ?? "", estampa: u.estampa, cor: u.cor, corSecundaria: u.corSecundaria };
            setNome(u.nomeDeUsuario);
            setSalvo(perfil);
            setDados(perfil);
        }).catch(() => setErro("Não foi possível carregar o perfil."));
    }, []);

    async function salvar(e: FormEvent) {
        e.preventDefault();
        if (!dados || salvando) return;

        setSalvando(true);
        setErro("");
        try {
            const novo = { ...dados, bio: dados.bio.trim(), pronomes: dados.pronomes.trim() };
            await salvarPerfil(novo);
            setSalvo(novo);
            setDados(novo);
        } catch (err) {
            setErro(err instanceof Error ? err.message : "Não foi possível salvar o perfil.");
        } finally {
            setSalvando(false);
        }
    }

    return (
        <form onSubmit={salvar} className="flex flex-col gap-6">
            <h2 className={titulo}>Meu perfil</h2>
            {!dados && !erro && <p className="text-sm text-texto-3">Carregando…</p>}

            {dados && (
                <div className="flex flex-col-reverse gap-8 md:flex-row">
                    <fieldset disabled={salvando} className="flex min-w-0 flex-1 flex-col gap-6">
                        <div className="flex flex-col gap-2">
                            <label htmlFor="perfil-pronomes" className="text-sm font-medium">Pronomes</label>
                            <input id="perfil-pronomes" value={dados.pronomes} onChange={(e) => setDados({ ...dados, pronomes: e.target.value })} placeholder="ela/dela, ele/dele, elu/delu…" maxLength={40} autoComplete="off" className={`${campo} h-11`} />
                        </div>
                        <div className="flex flex-col gap-2">
                            <label htmlFor="perfil-bio" className="text-sm font-medium">Bio</label>
                            <textarea id="perfil-bio" value={dados.bio} onChange={(e) => setDados({ ...dados, bio: e.target.value })} maxLength={190} rows={4} className={`${campo} resize-none py-2`} />
                            <span className="text-xs tabular-nums text-texto-3">{dados.bio.length}/190</span>
                        </div>
                        <CampoCor rotulo="Cor" valor={dados.cor} padrao={cor} limparRotulo="Usar a padrão" onMudar={(nova) => setDados({ ...dados, cor: nova })} />
                        <CampoCor rotulo="Segunda cor" valor={dados.corSecundaria} padrao={cor} limparRotulo="Sem degradê" onMudar={(corSecundaria) => setDados({ ...dados, corSecundaria })} />
                        <CampoEstampa valor={dados.estampa} cor={cor} corSecundaria={dados.corSecundaria} onMudar={(estampa) => setDados({ ...dados, estampa })} />
                    </fieldset>

                    <section aria-label="Prévia" className="h-fit w-full overflow-hidden rounded-xl border border-linha bg-painel md:w-64">
                        <Capa cor={cor} corSecundaria={dados.corSecundaria} estampa={dados.estampa} className="h-20" />
                        <div className="px-4 pb-4">
                            <div className="relative -mt-9 mb-3 w-fit rounded-full border-4 border-painel"><Avatar nome={nome} visual={dados} tamanho={64} /></div>
                            <p className="break-words font-titulo font-medium">{nome}</p>
                            {dados.pronomes.trim() && <p className="break-words text-sm text-texto-2">{dados.pronomes.trim()}</p>}
                            {dados.bio.trim() && <p className="mt-3 whitespace-pre-wrap break-words text-sm">{dados.bio.trim()}</p>}
                        </div>
                    </section>
                </div>
            )}

            {erro && <p role="alert" className="text-sm text-erro">{erro}</p>}

            {dados && (
                <div className="flex items-center gap-2">
                    <button type="submit" disabled={!mudou || salvando} className="h-10 rounded-lg bg-destaque px-4 text-sm font-medium text-white transition-colors hover:bg-destaque-hover disabled:cursor-not-allowed disabled:opacity-50">
                        {salvando ? "Salvando…" : "Salvar alterações"}
                    </button>
                    {mudou && <button type="button" disabled={salvando} onClick={() => setDados(salvo)} className="h-10 rounded-lg px-4 text-sm font-medium text-texto-2 transition-colors hover:bg-elevado hover:text-texto">Redefinir</button>}
                </div>
            )}
        </form>
    );
}

function AbaAudio() {
    const { microfoneId, saidaId } = usePreferencias();
    const [entradas, setEntradas] = useState<MediaDeviceInfo[]>([]);
    const [saidas, setSaidas] = useState<MediaDeviceInfo[]>([]);
    const [semPermissao, setSemPermissao] = useState(false);
    const [trocaSaida] = useState(() => "setSinkId" in HTMLMediaElement.prototype);

    useEffect(() => {
        let fechado = false;
        async function listar(pedir: boolean) {
            try {
                // o navegador só diz o nome dos aparelhos depois da permissão do microfone
                const microfones = await Room.getLocalDevices("audioinput", pedir);
                const alto = await Room.getLocalDevices("audiooutput", false);
                if (fechado) return;
                setEntradas(microfones);
                setSaidas(alto);
                setSemPermissao(!microfones.some((m) => m.label));
            } catch {
                if (!fechado) setSemPermissao(true);
            }
        }
        const atualizar = () => { listar(false); };
        listar(true);
        navigator.mediaDevices?.addEventListener("devicechange", atualizar);
        return () => { fechado = true; navigator.mediaDevices?.removeEventListener("devicechange", atualizar); };
    }, []);

    return (
        <div className="flex max-w-lg flex-col gap-6">
            <h2 className={titulo}>Voz e áudio</h2>
            <div className="flex flex-col gap-4">
                <Aparelho rotulo="Entrada (microfone)" valor={microfoneId} aparelhos={entradas} onMudar={(id) => salvarPreferencias({ microfoneId: id })} />
                {trocaSaida
                    ? <Aparelho rotulo="Saída (fone ou caixa de som)" valor={saidaId} aparelhos={saidas} onMudar={(id) => salvarPreferencias({ saidaId: id })} />
                    : <p className="text-sm text-texto-3">Este navegador não deixa o site escolher a saída de áudio.</p>}
                {semPermissao && <p role="alert" className="text-sm text-ausente">Permita o microfone no navegador para ver todos os aparelhos.</p>}
            </div>
        </div>
    );
}

function AbaAtalhos() {
    const { teclas } = usePreferencias();
    const [gravando, setGravando] = useState<Acao | null>(null);
    const [aviso, setAviso] = useState("");

    function gravar(e: KeyboardEvent, acao: Acao) {
        if (gravando !== acao || e.key === "Tab") return;
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Escape") return setGravando(null);
        const apagar = e.key === "Backspace" || e.key === "Delete";
        const atalho = apagar ? "" : atalhoDe(e.nativeEvent);
        if (atalho === null) return setAviso("Use Ctrl ou Alt com outra tecla, ou uma tecla de F1 a F12.");
        if (!atalho && !apagar) return;
        const repetida = ACOES.find((a) => a.id !== acao && atalho && teclas[a.id] === atalho);
        salvarPreferencias({ teclas: { ...teclas, ...(repetida && { [repetida.id]: "" }), [acao]: atalho } });
        setAviso(repetida ? `"${repetida.nome}" usava esta tecla e ficou sem atalho.` : "");
        setGravando(null);
    }

    return (
        <div className="max-w-lg">
            <h2 className={`${titulo} mb-4`}>Teclas de atalho</h2>
            <ul>
                {ACOES.map(({ id, nome }) => (
                    <li key={id} className="flex min-h-12 items-center justify-between gap-4 border-b border-linha text-sm last:border-0">
                        <span>{nome}</span>
                        <button
                            type="button"
                            aria-label={`${nome}: ${nomeDoAtalho(teclas[id])}`}
                            aria-pressed={gravando === id}
                            onClick={(e) => { e.currentTarget.focus(); setAviso(""); setGravando(id); }}
                            onKeyDown={(e) => gravar(e, id)}
                            onBlur={() => setGravando(null)}
                            className="h-8 shrink-0 rounded-lg border border-linha bg-fundo px-3 text-xs font-medium text-texto-2 transition-colors hover:border-texto-3 aria-pressed:border-destaque aria-pressed:text-destaque-texto"
                        >
                            {gravando === id ? "Aperte as teclas…" : nomeDoAtalho(teclas[id])}
                        </button>
                    </li>
                ))}
            </ul>
            <p role="status" className="mt-3 text-xs text-texto-3">
                {aviso || "Clique em um atalho para trocar. Backspace apaga e Esc cancela. Os atalhos valem com o Kova em foco."}
            </p>
        </div>
    );
}

function AbaSair() {
    function sair() {
        logoutUsuario();
        window.location.replace("/auth/login");
    }

    return (
        <div className="flex max-w-md flex-col gap-4">
            <h2 className={titulo}>Sair da conta</h2>
            <p className="text-sm text-texto-2">Você vai precisar do nome de usuário e da senha para entrar de novo neste navegador.</p>
            <button type="button" onClick={sair} className="h-10 self-start rounded-lg bg-red-600 px-4 text-sm font-medium text-white transition-colors hover:bg-red-700">Sair da conta</button>
        </div>
    );
}

function Aparelho({ rotulo, valor, aparelhos, onMudar }: {
    rotulo: string;
    valor: string;
    aparelhos: MediaDeviceInfo[];
    onMudar: (id: string) => void;
}) {
    const outros = aparelhos.filter((a) => a.deviceId && a.deviceId !== "default");
    return (
        <label className="flex flex-col gap-1.5 text-sm text-texto-2">
            {rotulo}
            <select value={valor} onChange={(e) => onMudar(e.target.value)} className="h-11 w-full rounded-lg border border-linha bg-fundo px-3 text-sm text-texto outline-none scheme-dark focus:border-destaque">
                <option value="default">Padrão do sistema</option>
                {valor !== "default" && !outros.some((a) => a.deviceId === valor) && <option value={valor}>Aparelho desconectado</option>}
                {outros.map((a) => <option key={a.deviceId} value={a.deviceId}>{a.label || rotulo}</option>)}
            </select>
        </label>
    );
}
