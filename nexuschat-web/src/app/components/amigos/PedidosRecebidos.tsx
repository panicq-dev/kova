'use client';

import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { aceitarPedido, listarPedidosRecebidos, recusarPedido } from "@/services/amigoService";
import Avatar from "../Avatar";

type Pedido = Awaited<ReturnType<typeof listarPedidosRecebidos>>[number];

export default function PedidosRecebidos({ aoAceitar }: { aoAceitar: () => void }) {
    const [pedidos, setPedidos] = useState<Pedido[]>([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    useEffect(() => {
        listarPedidosRecebidos()
            .then(setPedidos)
            .catch(() => setErro("Não foi possível carregar os pedidos"))
            .finally(() => setCarregando(false));
    }, []);

    async function responder(pedido: Pedido, aceitar: boolean) {
        setErro("");
        try {
            if (aceitar) await aceitarPedido(pedido.amizadeId);
            else await recusarPedido(pedido.amizadeId);
            setPedidos((p) => p.filter((x) => x.amizadeId !== pedido.amizadeId));
            if (aceitar) aoAceitar();
        } catch (e) {
            setErro(e instanceof Error ? e.message : "Não foi possível responder o pedido");
        }
    }

    const botao = "flex h-8 w-8 items-center justify-center rounded-md bg-elevado text-texto-2 transition-colors";

    return (
        <section>
            <h2 className="font-titulo text-xl font-medium">
                Pedidos recebidos
                {pedidos.length > 0 && <span className="ml-2 text-base tabular-nums text-texto-3">{pedidos.length}</span>}
            </h2>

            {carregando ? (
                <p className="mt-3 text-sm text-texto-3">Carregando…</p>
            ) : pedidos.length === 0 ? (
                <p className="mt-3 text-sm text-texto-3">Nenhum pedido pendente</p>
            ) : (
                <div className="mt-4 flex flex-col gap-2">
                    {pedidos.map((p) => (
                        <div key={p.amizadeId} className="flex h-16 items-center gap-3 rounded-lg border border-linha bg-painel px-4">
                            <Avatar nome={p.solicitanteNome} tamanho={36} />
                            <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.solicitanteNome}</span>
                            <button aria-label="Aceitar" title="Aceitar" onClick={() => responder(p, true)} className={`${botao} hover:bg-online hover:text-fundo`}>
                                <Check size={16} strokeWidth={1.5} />
                            </button>
                            <button aria-label="Recusar" title="Recusar" onClick={() => responder(p, false)} className={`${botao} hover:bg-erro hover:text-fundo`}>
                                <X size={16} strokeWidth={1.5} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {erro && <p className="mt-3 text-sm text-erro">{erro}</p>}
        </section>
    );
}
