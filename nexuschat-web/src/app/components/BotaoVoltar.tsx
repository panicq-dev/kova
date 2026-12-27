import { ArrowLeft } from "lucide-react";

export default function BotaoVoltar({ onVoltar }: { onVoltar: () => void }) {
    return (
        <button type="button" onClick={onVoltar} aria-label="Voltar" title="Voltar" className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-texto-2 transition-colors hover:bg-elevado hover:text-texto md:hidden">
            <ArrowLeft size={20} strokeWidth={1.5} />
        </button>
    );
}
