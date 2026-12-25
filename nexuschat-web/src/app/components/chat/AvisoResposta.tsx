import { X } from "lucide-react";
import { MensagemSalva } from "@/services/chatPrivadoService";

// Fica acima do campo enquanto respondo a uma mensagem.
export default function AvisoResposta({ mensagem, onCancelar }: { mensagem: MensagemSalva; onCancelar: () => void }) {
    return (
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-superficie py-1 pl-3 pr-1 text-sm text-texto-2">
            <p className="min-w-0 flex-1 truncate">
                Respondendo a <span className="font-medium text-texto">{mensagem.remetenteNome}</span>: {mensagem.texto}
            </p>
            <button
                type="button"
                aria-label="Cancelar resposta"
                title="Cancelar resposta"
                onClick={onCancelar}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto"
            >
                <X size={16} strokeWidth={1.5} />
            </button>
        </div>
    );
}
