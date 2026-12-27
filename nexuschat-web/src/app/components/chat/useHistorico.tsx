"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { MensagemSalva } from "@/services/chatPrivadoService";
import { POR_PAGINA, porNaFrente, recomecar } from "@/services/historico";

export function useHistorico(buscar: (antesDe?: string) => Promise<MensagemSalva[]>) {
    const [mensagens, setMensagens] = useState<MensagemSalva[]>([]);
    const [temMais, setTemMais] = useState(false);

    async function carregar() {
        const pagina = await buscar();
        setMensagens((atuais) => recomecar(pagina, atuais));
        setTemMais(pagina.length === POR_PAGINA);
    }

    async function carregarAntes(primeiraId: string) {
        const antigas = await buscar(primeiraId);
        flushSync(() => {
            setMensagens((atuais) => porNaFrente(antigas, atuais));
            setTemMais(antigas.length === POR_PAGINA);
        });
        return antigas;
    }

    // shortcut: para chegar a uma mensagem antiga, carrega todas as páginas até ela; com conversas enormes, buscar só o trecho em volta dela
    async function irPara(id: string) {
        let pagina = mensagens;
        while (pagina.length > 0 && !pagina.some((m) => m.id === id)) pagina = await carregarAntes(pagina[0].id);
        const linha = document.getElementById(`mensagem-${id}`);
        linha?.scrollIntoView({ block: "center" });
        linha?.animate([{ backgroundColor: "color-mix(in srgb, var(--color-destaque) 35%, transparent)" }, {}], 1500);
    }

    return {
        mensagens,
        carregar,
        irPara,
        aoReceber: (m: MensagemSalva) => setMensagens((atuais) => (atuais.some((x) => x.id === m.id) ? atuais : [...atuais, m])),
        aoMudar: (m: MensagemSalva) => setMensagens((atuais) => atuais.map((x) => (x.id === m.id ? m : x))),
        aoApagar: (id: string) => setMensagens((atuais) =>
            atuais.filter((x) => x.id !== id).map((x) => (x.respostaAId === id ? { ...x, respostaAId: null } : x))),
        // a chave muda a cada página: se o topo ainda estiver à vista, a próxima vem em seguida
        anteriores: temMais && <Anteriores key={mensagens[0]?.id} onCarregar={() => carregarAntes(mensagens[0].id)} />,
        temMais,
    };
}

function Anteriores({ onCarregar }: { onCarregar: () => Promise<unknown> }) {
    const caixa = useRef<HTMLDivElement>(null);
    const [erro, setErro] = useState(false);

    function carregar() {
        setErro(false);
        onCarregar().catch(() => setErro(true));
    }
    const aoAparecer = useEffectEvent(carregar);

    useEffect(() => {
        const vigia = new IntersectionObserver(([entrada]) => {
            if (!entrada.isIntersecting) return;
            vigia.disconnect();
            aoAparecer();
        });
        vigia.observe(caixa.current!);
        return () => vigia.disconnect();
    }, []);

    return (
        <div ref={caixa} className="px-4 py-3 text-center text-sm text-texto-3">
            {erro
                ? <button type="button" onClick={carregar} className="text-destaque-texto hover:underline">Não foi possível carregar. Tentar de novo</button>
                : "Carregando mensagens antigas…"}
        </div>
    );
}
