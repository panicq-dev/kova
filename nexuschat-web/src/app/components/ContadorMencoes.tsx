import { MencoesDoChat } from "@/services/mencaoService";

export function somarMencoes(mencoes: MencoesDoChat[]) {
    return mencoes.reduce((soma, m) => soma + m.total, 0);
}

// Bolinha vermelha com o número de menções não lidas. Com zero, não aparece.
export default function ContadorMencoes({ total, className = "" }: { total: number; className?: string }) {
    if (total === 0) return null;
    return (
        <span
            role="img"
            aria-label={total === 1 ? "1 menção não lida" : `${total} menções não lidas`}
            className={`flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold tabular-nums text-white ${className}`}
        >
            {total > 99 ? "99+" : total}
        </span>
    );
}
