import { CSSProperties } from "react";

// Na ordem dos valores de Enums/Estampa.cs na API. As classes ficam em globals.css.
export const ESTAMPAS = [
    { nome: "Lisa", classe: "" },
    { nome: "Pontos", classe: "estampa-pontos" },
    { nome: "Listras", classe: "estampa-listras" },
    { nome: "Grade", classe: "estampa-grade" },
    { nome: "Ondas", classe: "estampa-ondas" },
    { nome: "Aurora", classe: "estampa-aurora" },
];

export const degrade = (cor: string, corSecundaria?: string | null) => `linear-gradient(135deg, ${cor}, ${corSecundaria ?? cor})`;

// Faixa colorida do perfil e do servidor.
export default function Capa({ cor, corSecundaria, estampa, className = "" }: {
    cor: string;
    corSecundaria: string | null;
    estampa: number;
    className?: string;
}) {
    return (
        <div
            aria-hidden="true"
            className={`overflow-hidden ${ESTAMPAS[estampa]?.classe ?? ""} ${className}`}
            style={{ backgroundImage: degrade(cor, corSecundaria), "--cor-1": cor, "--cor-2": corSecundaria ?? cor } as CSSProperties}
        />
    );
}
