"use client";

import { KeyboardEvent, useRef, useState } from "react";
import { Membro } from "@/services/servidorService";
import Avatar from "../Avatar";
import { mencaoNoCursor } from "./mencoes";

// Campo de mensagem que sugere os membros do servidor ao digitar @.
export default function CampoComMencoes({
    texto,
    onMudar,
    membros,
    placeholder,
    disabled,
}: {
    texto: string;
    onMudar: (texto: string) => void;
    membros: Membro[];
    placeholder: string;
    disabled: boolean;
}) {
    const [cursor, setCursor] = useState(0);
    const [indice, setIndice] = useState(0);
    const [dispensada, setDispensada] = useState(false); // fechada com Esc, até digitar de novo
    const campo = useRef<HTMLInputElement>(null);

    const mencao = dispensada ? null : mencaoNoCursor(texto, cursor);
    // Quem começa com o que foi digitado vem antes de quem só contém.
    const sugestoes = mencao
        ? membros
            .filter((m) => m.nome.toLowerCase().includes(mencao.busca))
            .sort((a, b) => Number(b.nome.toLowerCase().startsWith(mencao.busca)) - Number(a.nome.toLowerCase().startsWith(mencao.busca)))
            .slice(0, 8)
        : [];
    const aberta = sugestoes.length > 0;
    const atual = Math.min(indice, sugestoes.length - 1);

    function escolher(nome: string) {
        if (!mencao) return;
        const antes = `${texto.slice(0, mencao.inicio)}@${nome} `;
        onMudar(antes + texto.slice(cursor).trimStart());
        setCursor(antes.length);
        requestAnimationFrame(() => {
            campo.current?.focus();
            campo.current?.setSelectionRange(antes.length, antes.length);
        });
    }

    function tecla(e: KeyboardEvent) {
        if (!aberta || e.nativeEvent.isComposing) return;
        if (e.key === "ArrowDown") setIndice((atual + 1) % sugestoes.length);
        else if (e.key === "ArrowUp") setIndice((atual - 1 + sugestoes.length) % sugestoes.length);
        else if (e.key === "Enter" || e.key === "Tab") escolher(sugestoes[atual].nome);
        else if (e.key === "Escape") setDispensada(true);
        else return;
        e.preventDefault();
    }

    return (
        <div className="relative min-w-0 flex-1">
            {aberta && (
                <ul
                    id="sugestoes-mencao"
                    role="listbox"
                    aria-label="Membros"
                    className="absolute -left-3 -right-3 bottom-9 z-10 rounded-lg border border-linha bg-elevado p-1"
                >
                    {sugestoes.map((m, i) => (
                        <li
                            key={m.id}
                            id={`mencao-${i}`}
                            role="option"
                            aria-selected={i === atual}
                            onMouseEnter={() => setIndice(i)}
                            onMouseDown={(e) => { e.preventDefault(); escolher(m.nome); }}
                            className="flex h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm font-medium aria-selected:bg-white/10"
                        >
                            <Avatar nome={m.nome} tamanho={24} status={m.status} borda="var(--color-elevado)" />
                            <span className="truncate" style={{ color: m.cargos[0]?.cor }}>{m.nome}</span>
                        </li>
                    ))}
                </ul>
            )}
            <input
                ref={campo}
                type="text"
                role="combobox"
                aria-expanded={aberta}
                aria-controls="sugestoes-mencao"
                aria-autocomplete="list"
                aria-activedescendant={aberta ? `mencao-${atual}` : undefined}
                value={texto}
                onChange={(e) => {
                    onMudar(e.target.value);
                    setCursor(e.target.selectionStart ?? e.target.value.length);
                    setIndice(0);
                    setDispensada(false);
                }}
                onSelect={(e) => setCursor(e.currentTarget.selectionStart ?? 0)}
                onKeyDown={tecla}
                onBlur={() => setDispensada(true)}
                maxLength={2000}
                aria-label="Mensagem"
                placeholder={placeholder}
                disabled={disabled}
                autoComplete="off"
                className="w-full bg-transparent text-sm text-texto outline-none placeholder:text-texto-3 disabled:cursor-not-allowed disabled:opacity-50"
            />
        </div>
    );
}
