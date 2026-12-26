"use client";

import Capa, { ESTAMPAS } from "./Capa";
import { CORES } from "./servidores/AbaCargos";

const limpar = "h-8 px-2 text-sm text-texto-2 hover:text-texto";

// Campos usados no perfil da pessoa e no do servidor.
export function CampoCor({ rotulo, valor, padrao, limparRotulo, onMudar }: {
    rotulo: string;
    valor: string | null;
    padrao: string; // o que o seletor mostra enquanto não há valor
    limparRotulo: string;
    onMudar: (cor: string | null) => void;
}) {
    return (
        <fieldset>
            <legend className="mb-2 text-sm font-medium">{rotulo}</legend>
            <div className="flex flex-wrap items-center gap-2">
                {CORES.map((cor) => (
                    <button
                        key={cor}
                        type="button"
                        aria-label={`${rotulo} ${cor}`}
                        aria-pressed={valor === cor}
                        onClick={() => onMudar(cor)}
                        style={{ backgroundColor: cor }}
                        className="h-7 w-7 rounded-full ring-offset-2 ring-offset-fundo aria-pressed:ring-2 aria-pressed:ring-texto"
                    />
                ))}
                <input
                    type="color"
                    aria-label={`${rotulo}: outra`}
                    title="Outra cor"
                    value={valor ?? padrao}
                    onChange={(e) => onMudar(e.target.value)}
                    className="h-8 w-12 cursor-pointer rounded-md border border-linha bg-painel p-1"
                />
                {valor && <button type="button" onClick={() => onMudar(null)} className={limpar}>{limparRotulo}</button>}
            </div>
        </fieldset>
    );
}

export function CampoEstampa({ valor, cor, corSecundaria, onMudar }: {
    valor: number;
    cor: string;
    corSecundaria: string | null;
    onMudar: (estampa: number) => void;
}) {
    return (
        <fieldset>
            <legend className="mb-2 text-sm font-medium">Estampa da capa</legend>
            <div className="grid grid-cols-3 gap-2">
                {ESTAMPAS.map(({ nome }, i) => (
                    <button
                        key={nome}
                        type="button"
                        aria-pressed={valor === i}
                        onClick={() => onMudar(i)}
                        className="overflow-hidden rounded-lg border border-linha text-xs text-texto-2 transition-colors hover:text-texto aria-pressed:border-texto aria-pressed:text-texto"
                    >
                        <Capa cor={cor} corSecundaria={corSecundaria} estampa={i} className="h-9" />
                        <span className="block py-1">{nome}</span>
                    </button>
                ))}
            </div>
        </fieldset>
    );
}
