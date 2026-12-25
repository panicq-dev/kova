import { MensagemSalva } from "@/services/chatPrivadoService";
import { Membro } from "@/services/servidorService";
import Avatar, { corDoNome } from "../Avatar";
import { enderecoDoLink, separarLinks } from "./links";

export interface Mensagem {
    id: string;
    remetenteId: string;
    remetenteNome: string;
    texto: string;
    hora: string;
}

export function paraTela(m: MensagemSalva): Mensagem {
    return {
        id: m.id,
        remetenteId: m.remetenteId,
        remetenteNome: m.remetenteNome,
        texto: m.texto,
        hora: new Date(m.enviadaEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };
}

// Mensagens seguidas da mesma pessoa ficam agrupadas. Usada no chat privado e no de servidor.
// No servidor (com membros), o nome tem a cor do cargo mais alto; sem cargo, a cor normal do texto.
export default function ListaMensagens({ mensagens, membros }: { mensagens: Mensagem[]; membros?: Membro[] }) {
    const cargos = new Map(membros?.map((m) => [m.id, m.cargos[0]]));

    function iniciaGrupo(index: number): boolean {
        if (index === 0) return true;
        return mensagens[index].remetenteId !== mensagens[index - 1].remetenteId;
    }

    return (
        <>
            {mensagens.map((msg, index) => {
                const grupo = iniciaGrupo(index);

                return (
                    <div
                        key={msg.id}
                        className={`group flex gap-4 px-4 py-0.5 transition-colors hover:bg-painel ${grupo ? "mt-4" : ""}`}
                    >
                        <div className="w-10 shrink-0">
                            {grupo ? (
                                <Avatar nome={msg.remetenteNome} tamanho={40} />
                            ) : (
                                <span className="flex h-6 items-center justify-end text-[11px] tabular-nums text-texto-3 opacity-0 transition-opacity group-hover:opacity-100">
                                    {msg.hora}
                                </span>
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            {grupo && (
                                <div className="flex items-baseline gap-2">
                                    <span className="text-sm font-medium" style={{ color: membros ? cargos.get(msg.remetenteId)?.cor : corDoNome(msg.remetenteNome) }}>
                                        {msg.remetenteNome} {cargos.get(msg.remetenteId)?.icone}
                                    </span>
                                    <span className="text-xs tabular-nums text-texto-3">{msg.hora}</span>
                                </div>
                            )}
                            <p className="break-words text-sm leading-6 text-texto">
                                {separarLinks(msg.texto).map((parte, i) =>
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
                                        parte
                                    ),
                                )}
                            </p>
                        </div>
                    </div>
                );
            })}
        </>
    );
}
