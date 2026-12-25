import { Fragment } from "react";
import { MensagemSalva } from "@/services/chatPrivadoService";
import { Membro } from "@/services/servidorService";
import Avatar, { corDoNome } from "../Avatar";
import { AbrirPerfil } from "../PerfilUsuario";
import { enderecoDoLink, separarLinks } from "./links";
import { menciona, separarMencoes } from "./mencoes";

const horaDe = (m: MensagemSalva) => new Date(m.enviadaEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const diaDe = (m: MensagemSalva) => new Date(m.enviadaEm).toDateString();

function nomeDoDia(dia: string): string {
    const ontem = new Date();
    ontem.setDate(ontem.getDate() - 1);
    if (dia === new Date().toDateString()) return "Hoje";
    if (dia === ontem.toDateString()) return "Ontem";
    return new Date(dia).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
}

// Mensagens seguidas da mesma pessoa no mesmo dia ficam agrupadas. Usada no chat privado e no de servidor.
// No servidor (com membros), o nome tem a cor do cargo mais alto; sem cargo, a cor normal do texto.
// Lá também valem as menções, e a mensagem que menciona meuNome fica destacada.
export default function ListaMensagens({ mensagens, membros, meuNome = "", onAbrirPerfil }: {
    mensagens: MensagemSalva[];
    membros?: Membro[];
    meuNome?: string;
    onAbrirPerfil: AbrirPerfil;
}) {
    const cargos = new Map(membros?.map((m) => [m.id, m.cargos[0]]));
    const nomes = membros?.map((m) => m.nome) ?? [];

    return (
        <>
            {mensagens.map((msg, index) => {
                const hora = horaDe(msg);
                const novoDia = index === 0 || diaDe(msg) !== diaDe(mensagens[index - 1]);
                const grupo = novoDia || msg.remetenteId !== mensagens[index - 1].remetenteId;
                const partes = separarLinks(msg.texto);
                const autor = { id: msg.remetenteId, nome: msg.remetenteNome };
                const paraMim = partes.some((parte, i) => i % 2 === 0 && menciona(parte, meuNome));

                return (
                    <Fragment key={msg.id}>
                    {novoDia && (
                        <div className="mx-4 mt-6 flex items-center gap-3 text-xs font-medium text-texto-3">
                            <span className="h-px flex-1 bg-linha" />
                            <h3>{nomeDoDia(diaDe(msg))}</h3>
                            <span className="h-px flex-1 bg-linha" />
                        </div>
                    )}
                    <div
                        className={`group flex gap-4 px-4 py-0.5 transition-colors ${paraMim ? "bg-mencao/10 shadow-[inset_2px_0_0_var(--color-mencao)] hover:bg-mencao/15" : "hover:bg-painel"} ${grupo ? "mt-4" : ""}`}
                    >
                        <div className="w-10 shrink-0">
                            {grupo ? (
                                // Fora do Tab: o nome ao lado abre o mesmo perfil.
                                <button type="button" tabIndex={-1} aria-hidden onClick={(e) => onAbrirPerfil(autor, e.currentTarget)} className="block rounded-full">
                                    <Avatar nome={msg.remetenteNome} tamanho={40} />
                                </button>
                            ) : (
                                <span className="flex h-6 items-center justify-end text-[11px] tabular-nums text-texto-3 opacity-0 transition-opacity group-hover:opacity-100">
                                    {hora}
                                </span>
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            {grupo && (
                                <div className="flex items-baseline gap-2">
                                    <button
                                        type="button"
                                        onClick={(e) => onAbrirPerfil(autor, e.currentTarget)}
                                        className="text-sm font-medium hover:underline"
                                        style={{ color: membros ? cargos.get(msg.remetenteId)?.cor : corDoNome(msg.remetenteNome) }}
                                    >
                                        {msg.remetenteNome} {cargos.get(msg.remetenteId)?.icone}
                                    </button>
                                    <span className="text-xs tabular-nums text-texto-3">{hora}</span>
                                </div>
                            )}
                            <p className="break-words text-sm leading-6 text-texto">
                                {partes.map((parte, i) =>
                                    i % 2 === 1 ? (
                                        <a
                                            key={i}
                                            href={enderecoDoLink(parte)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="break-all text-destaque-texto underline underline-offset-2 transition-colors hover:text-texto"
                                        >
                                            {parte}
                                        </a>
                                    ) : (
                                        separarMencoes(parte, nomes).map((pedaco, j) =>
                                            j % 2 === 1 ? (
                                                <span key={j} className="rounded bg-destaque/25 px-1 font-medium text-destaque-texto">{pedaco}</span>
                                            ) : (
                                                pedaco
                                            ),
                                        )
                                    ),
                                )}
                            </p>
                        </div>
                    </div>
                    </Fragment>
                );
            })}
        </>
    );
}
