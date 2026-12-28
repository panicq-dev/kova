"use client";

import { useState } from "react";
import { MicOff, PanelRightClose, Tag, Users } from "lucide-react";
import Avatar from "../Avatar";
import { AbrirPerfil } from "../PerfilUsuario";
import DialogoCargosDoMembro from "./DialogoCargosDoMembro";
import { Status } from "@/types/usuario";
import { Cargo, Membro, Permissao, pode, Servidor } from "@/services/servidorService";

const botao = "flex h-8 w-8 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto";

interface Props {
    servidor: Servidor;
    membros?: Membro[] | "erro";
    onMudar: () => Promise<void>;
    onAbrirPerfil: AbrirPerfil;
}

export default function PainelMembros(props: Props) {
    const [aberto, setAberto] = useState(() => window.innerWidth >= 768);
    const rotulo = aberto ? "Fechar membros" : "Abrir membros";

    return (
        <aside
            aria-label="Membros"
            className={`flex shrink-0 flex-col border-l border-linha bg-painel transition-[width] motion-reduce:transition-none ${aberto ? "w-60 max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-30 max-md:w-72 max-md:shadow-[0_0_40px_rgb(0_0_0/0.6)]" : "w-12 max-md:absolute max-md:right-0 max-md:top-0 max-md:border-0 max-md:bg-transparent"}`}
        >
            <div className={`flex h-12 shrink-0 items-center border-b border-linha ${aberto ? "justify-between pl-4 pr-2" : "justify-center"}`}>
                {aberto && <h2 className="text-sm font-medium">Membros</h2>}
                <button
                    type="button"
                    aria-label={rotulo}
                    title={rotulo}
                    aria-expanded={aberto}
                    onClick={() => setAberto(!aberto)}
                    className={botao}
                >
                    {aberto ? <PanelRightClose size={18} strokeWidth={1.5} /> : <Users size={18} strokeWidth={1.5} />}
                </button>
            </div>

            {aberto && <ListaMembros key={props.servidor.id} {...props} />}
        </aside>
    );
}

function agrupar(membros: Membro[]) {
    const grupos = new Map<string, { cargo?: Cargo; membros: Membro[] }>();
    for (const membro of membros.filter((m) => m.status !== Status.Offline)) {
        const cargo = membro.cargos[0];
        const id = cargo?.id ?? "";
        if (!grupos.has(id)) grupos.set(id, { cargo, membros: [] });
        grupos.get(id)!.membros.push(membro);
    }
    const disponiveis = [...grupos.entries()]
        .map(([id, grupo]) => ({ id, nome: grupo.cargo ? `${grupo.cargo.icone ?? ""} ${grupo.cargo.nome}`.trim() : "Disponíveis", offline: false, ...grupo }))
        .sort((a, b) => (a.cargo?.posicao ?? Infinity) - (b.cargo?.posicao ?? Infinity));
    const offline = membros.filter((m) => m.status === Status.Offline);
    return offline.length === 0 ? disponiveis : [...disponiveis, { id: "offline", nome: "Offline", offline: true, membros: offline }];
}

function ListaMembros({ servidor, membros, onMudar, onAbrirPerfil }: Props) {
    const [editandoId, setEditandoId] = useState<string | null>(null);
    const editando = Array.isArray(membros) ? membros.find((m) => m.id === editandoId) : undefined;

    return (
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-2">
            {!membros && <p className="px-2 py-1 text-sm text-texto-3">Carregando…</p>}
            {membros === "erro" && <p role="alert" className="px-2 py-1 text-sm text-erro">Não foi possível carregar os membros</p>}

            {Array.isArray(membros) && agrupar(membros).map(({ id, nome, offline, membros: doGrupo }) => (
                <section key={id} className="mb-4">
                    <h3 className="mb-1 mt-2 flex gap-1 px-2 text-xs font-medium tabular-nums text-texto-3">
                        <span className="truncate" title={nome}>{nome}</span>
                        <span className="shrink-0">— {doGrupo.length}</span>
                    </h3>
                    <ul className="flex flex-col gap-0.5">
                        {doGrupo.map((membro) => (
                            <li key={membro.id} className="flex min-h-9 items-center rounded-md text-sm font-medium text-texto-2 transition-colors hover:bg-superficie">
                                <button
                                    type="button"
                                    onClick={(e) => onAbrirPerfil(membro, e.currentTarget)}
                                    onContextMenu={(e) => { e.preventDefault(); onAbrirPerfil(membro, e.currentTarget); }}
                                    title={membro.cargos.map((c) => c.nome).join(", ") || undefined}
                                    className={`flex min-w-0 flex-1 items-center gap-2 px-2 py-1 text-left transition-opacity ${offline ? "opacity-50 hover:opacity-100 focus-visible:opacity-100" : ""}`}
                                >
                                    <Avatar nome={membro.nome} tamanho={24} status={membro.status} />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate" style={{ color: membro.cargos[0]?.cor }}>
                                            {membro.nome} {membro.cargos[0]?.icone}
                                        </span>
                                        {membro.recado && <span title={membro.recado} className="block truncate text-xs font-normal text-texto-3">{membro.recado}</span>}
                                    </span>
                                    {membro.silenciado && <MicOff size={14} strokeWidth={1.5} aria-label="Silenciado no servidor" className="shrink-0 text-erro" />}
                                </button>
                                {pode(servidor, Permissao.GerenciarCargos) && (
                                    <button
                                        type="button"
                                        aria-label={`Cargos de ${membro.nome}`}
                                        title="Cargos"
                                        onClick={() => setEditandoId(membro.id)}
                                        className={`${botao} shrink-0`}
                                    >
                                        <Tag size={16} strokeWidth={1.5} />
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            ))}

            {editando && (
                <DialogoCargosDoMembro
                    servidor={servidor}
                    membro={editando}
                    onMudar={onMudar}
                    onFechar={() => setEditandoId(null)}
                />
            )}
        </div>
    );
}
