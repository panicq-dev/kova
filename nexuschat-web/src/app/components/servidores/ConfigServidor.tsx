"use client";

import { FormEvent, useEffect, useState } from "react";
import { Check, Copy, Tag } from "lucide-react";
import Avatar from "../Avatar";
import { CampoCor, CampoEstampa } from "../CamposVisuais";
import Capa from "../Capa";
import TelaConfig, { AbaConfig } from "../TelaConfig";
import AbaCargos from "./AbaCargos";
import BotoesModeracao from "./BotoesModeracao";
import DialogoCargosDoMembro from "./DialogoCargosDoMembro";
import IconeServidor, { corDoServidor } from "./IconeServidor";
import {
    desbanir, editarServidor, excluirServidor, linkConvite, listarBanidos, Membro, Permissao, pode, podeModerar, Servidor, trocarConvite,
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

export function abasDe(servidor: Servidor): AbaConfig<Aba>[] {
    const gerencia = pode(servidor, Permissao.GerenciarServidor);
    const cargos = pode(servidor, Permissao.GerenciarCargos);
    const abas: (AbaConfig<Aba> & { mostra: boolean })[] = [
        { id: "perfil", nome: "Perfil do servidor", mostra: gerencia },
        { id: "cargos", nome: "Cargos", mostra: cargos },
        { id: "membros", nome: "Membros", mostra: cargos || pode(servidor, Permissao.ExpulsarMembros) },
        { id: "convite", nome: "Convite", mostra: gerencia },
        { id: "excluir", nome: "Excluir servidor", perigo: true, mostra: servidor.souDono },
    ];
    return abas.filter((a) => a.mostra);
}

export default function ConfigServidor(props: Props) {
    const { servidor, membros, onExcluir, onMudarMembros, onFechar } = props;
    const abas = abasDe(servidor);
    const [escolhida, setEscolhida] = useState<Aba>();
    const aba = abas.find((a) => a.id === escolhida)?.id ?? abas[0]?.id;

    return (
        <TelaConfig rotulo={`Configurações de ${servidor.nome}`} titulo={servidor.nome} abas={abas} aba={aba} onAba={setEscolhida} onFechar={onFechar}>
            {abas.some((a) => a.id === "perfil") && <div hidden={aba !== "perfil"}><AbaPerfil {...props} /></div>}
            {aba === "cargos" && <AbaCargos servidor={servidor} onMudar={onMudarMembros} />}
            {aba === "membros" && <AbaMembros servidor={servidor} membros={membros} onMudar={onMudarMembros} />}
            {aba === "convite" && <AbaConvite {...props} />}
            {aba === "excluir" && <AbaExcluir servidor={servidor} onExcluir={onExcluir} />}
        </TelaConfig>
    );
}

const editaveis = ({ nome, descricao, cor, corSecundaria, estampa }: Servidor) =>
    ({ nome, descricao: descricao ?? "", cor, corSecundaria, estampa });

function AbaPerfil({ servidor, membros, onEditar }: Props) {
    const salvo = editaveis(servidor);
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
            setDados(editaveis(novo));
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

                    <CampoCor rotulo="Cor" valor={dados.cor} padrao={corDoServidor(dados)} limparRotulo="Usar a padrão" onMudar={(cor) => setDados({ ...dados, cor })} />
                    <CampoCor rotulo="Segunda cor" valor={dados.corSecundaria} padrao={corDoServidor(dados)} limparRotulo="Sem degradê" onMudar={(corSecundaria) => setDados({ ...dados, corSecundaria })} />
                    <CampoEstampa valor={dados.estampa} cor={corDoServidor(dados)} corSecundaria={dados.corSecundaria} onMudar={(estampa) => setDados({ ...dados, estampa })} />
                </div>

                <section aria-label="Prévia" className="h-fit w-full overflow-hidden rounded-xl border border-linha bg-painel md:w-64">
                    <Capa cor={corDoServidor(previa)} corSecundaria={previa.corSecundaria} estampa={previa.estampa} className="h-20" />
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
    const meuId = chatPrivado.getTokenInfo().userId;
    const editando = membros.find((m) => m.id === editandoId);
    const achados = membros.filter((m) => m.nome.toLowerCase().includes(busca.trim().toLowerCase()));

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
            {achados.length === 0 && <p className="text-sm text-texto-3">Nenhum membro encontrado</p>}

            <ul className="flex flex-col divide-y divide-linha">
                {achados.map((m) => (
                    <li key={m.id} className="flex min-h-14 flex-wrap items-center gap-3 py-2">
                        <Avatar nome={m.nome} status={m.status} borda="var(--color-fundo)" />
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{m.nome}{m.dono && <span className="ml-2 text-xs text-texto-3">Dono</span>}</p>
                            <p className="truncate text-xs text-texto-3">{m.cargos.map((c) => c.nome).join(", ") || "Sem cargo"}</p>
                        </div>
                        {pode(servidor, Permissao.GerenciarCargos) && (
                            <button type="button" aria-label={`Cargos de ${m.nome}`} title="Cargos" onClick={() => setEditandoId(m.id)} className={icone}>
                                <Tag size={16} strokeWidth={1.5} />
                            </button>
                        )}
                        {podeModerar(servidor, m, meuId) && <BotoesModeracao servidor={servidor} membro={m} onMudar={() => { onMudar().catch(console.error); }} />}
                    </li>
                ))}
            </ul>

            {pode(servidor, Permissao.ExpulsarMembros) && <Banidos servidor={servidor} membros={membros} />}

            {editando && <DialogoCargosDoMembro servidor={servidor} membro={editando} onMudar={onMudar} onFechar={() => setEditandoId(null)} />}
        </div>
    );
}

function Banidos({ servidor, membros }: { servidor: Servidor; membros: Membro[] }) {
    const [banidos, setBanidos] = useState<{ id: string; nome: string }[]>([]);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");

    // quem é banido some dos membros: a lista se refaz junto
    useEffect(() => {
        listarBanidos(servidor.id).then(setBanidos).catch((err) => setErro(mensagemDe(err)));
    }, [servidor.id, membros]);

    async function tirar(id: string) {
        setSalvando(true);
        setErro("");
        try {
            await desbanir(servidor.id, id);
            setBanidos((atuais) => atuais.filter((b) => b.id !== id));
        } catch (err) {
            setErro(mensagemDe(err));
        } finally {
            setSalvando(false);
        }
    }

    if (banidos.length === 0 && !erro) return null;
    return (
        <section aria-label="Banidos" className="mt-4 border-t border-linha pt-6">
            <h3 className="text-sm font-medium">Banidos <span className="tabular-nums text-texto-3">{banidos.length}</span></h3>
            {erro && <p role="alert" className="mt-2 text-sm text-erro">{erro}</p>}
            <ul className="mt-2 flex flex-col divide-y divide-linha">
                {banidos.map((b) => (
                    <li key={b.id} className="flex min-h-14 items-center gap-3 py-2">
                        <Avatar nome={b.nome} />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{b.nome}</span>
                        <button type="button" aria-label={`Tirar banimento de ${b.nome}`} disabled={salvando} onClick={() => tirar(b.id)} className={secundario}>Tirar banimento</button>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function AbaConvite({ servidor, onEditar }: Props) {
    const [copiado, setCopiado] = useState(false);
    const [confirmando, setConfirmando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const link = linkConvite(servidor.codigoConvite!);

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
            onExcluir(servidor.id);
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
