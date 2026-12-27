import { NaoLidas } from "@/services/naoLidasService";

export function somar(naoLidas: NaoLidas[], campo: "total" | "mencoes") {
    return naoLidas.reduce((soma, n) => soma + n[campo], 0);
}

export default function Contador({ total, um, varios, className = "" }: { total: number; um: string; varios: string; className?: string }) {
    if (total === 0) return null;
    return (
        <span
            role="img"
            aria-label={total === 1 ? `1 ${um}` : `${total} ${varios}`}
            className={`flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-semibold tabular-nums text-white ${className}`}
        >
            {total > 99 ? "99+" : total}
        </span>
    );
}
