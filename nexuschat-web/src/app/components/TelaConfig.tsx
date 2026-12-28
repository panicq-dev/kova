"use client";

import { ReactNode, useEffect, useRef } from "react";
import { X } from "lucide-react";

export interface AbaConfig<A extends string> { id: A; nome: string; perigo?: boolean }

export default function TelaConfig<A extends string>({ rotulo, titulo, abas, aba, onAba, onFechar, children }: {
    rotulo: string;
    titulo: string;
    abas: AbaConfig<A>[];
    aba?: A;
    onAba: (aba: A) => void;
    onFechar: () => void;
    children: ReactNode;
}) {
    const dialogo = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        if (!dialogo.current?.open) dialogo.current?.showModal();
    }, []);

    return (
        <dialog
            ref={dialogo}
            onClose={onFechar}
            aria-label={rotulo}
            className="m-0 h-dvh max-h-none w-screen max-w-none bg-fundo text-texto"
        >
            <div className="flex h-full flex-col sm:flex-row">
                <nav aria-label="Configurações" className="flex shrink-0 gap-0.5 overflow-x-auto border-linha bg-painel p-3 pr-14 sm:w-60 sm:flex-col sm:border-r sm:px-3 sm:py-10">
                    <p className="hidden truncate px-2 pb-2 text-xs font-medium text-texto-3 sm:block">{titulo}</p>
                    {abas.map((a) => (
                        <button
                            key={a.id}
                            type="button"
                            aria-current={aba === a.id}
                            onClick={() => onAba(a.id)}
                            className={`h-9 shrink-0 whitespace-nowrap rounded-md px-2 text-left text-sm font-medium transition-colors hover:bg-superficie aria-[current=true]:bg-elevado ${
                                a.perigo ? "text-erro" : "text-texto-2 hover:text-texto aria-[current=true]:text-texto"
                            }`}
                        >
                            {a.nome}
                        </button>
                    ))}
                </nav>

                <div className="min-w-0 flex-1 overflow-y-auto p-6 sm:p-10">
                    <div className="max-w-3xl">{children}</div>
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
