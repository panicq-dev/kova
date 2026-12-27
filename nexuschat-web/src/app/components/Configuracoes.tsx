"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Room } from "livekit-client";
import { atalhoDe, nomeDoAtalho } from "@/services/atalho";
import { Acao, salvarPreferencias, usePreferencias } from "@/services/preferenciasService";

const ACOES: { id: Acao; nome: string }[] = [
    { id: "microfone", nome: "Silenciar ou ligar o microfone" },
    { id: "audio", nome: "Silenciar ou ligar o áudio" },
    { id: "desligar", nome: "Sair da chamada" },
];
const secao = "text-xs font-medium text-texto-3";

export default function Configuracoes({ onFechar }: { onFechar: () => void }) {
    const { microfoneId, saidaId, teclas } = usePreferencias();
    const [entradas, setEntradas] = useState<MediaDeviceInfo[]>([]);
    const [saidas, setSaidas] = useState<MediaDeviceInfo[]>([]);
    const [semPermissao, setSemPermissao] = useState(false);
    const [gravando, setGravando] = useState<Acao | null>(null);
    const [aviso, setAviso] = useState("");
    const dialogo = useRef<HTMLDialogElement>(null);
    const [trocaSaida] = useState(() => "setSinkId" in HTMLMediaElement.prototype);

    useEffect(() => {
        dialogo.current?.showModal();
        let fechado = false;
        async function listar(pedir: boolean) {
            try {
                // o navegador só diz o nome dos aparelhos depois da permissão do microfone
                const microfones = await Room.getLocalDevices("audioinput", pedir);
                const alto = await Room.getLocalDevices("audiooutput", false);
                if (fechado) return;
                setEntradas(microfones);
                setSaidas(alto);
                setSemPermissao(!microfones.some((m) => m.label));
            } catch {
                if (!fechado) setSemPermissao(true);
            }
        }
        const atualizar = () => { listar(false); };
        listar(true);
        navigator.mediaDevices?.addEventListener("devicechange", atualizar);
        return () => { fechado = true; navigator.mediaDevices?.removeEventListener("devicechange", atualizar); };
    }, []);

    function gravar(e: KeyboardEvent, acao: Acao) {
        if (gravando !== acao || e.key === "Tab") return;
        e.preventDefault();
        e.stopPropagation();
        if (e.key === "Escape") return setGravando(null);
        const apagar = e.key === "Backspace" || e.key === "Delete";
        const atalho = apagar ? "" : atalhoDe(e.nativeEvent);
        if (atalho === null) return setAviso("Use Ctrl ou Alt com outra tecla, ou uma tecla de F1 a F12.");
        if (!atalho && !apagar) return;
        const repetida = ACOES.find((a) => a.id !== acao && atalho && teclas[a.id] === atalho);
        salvarPreferencias({ teclas: { ...teclas, ...(repetida && { [repetida.id]: "" }), [acao]: atalho } });
        setAviso(repetida ? `"${repetida.nome}" usava esta tecla e ficou sem atalho.` : "");
        setGravando(null);
    }

    return (
        <dialog
            ref={dialogo}
            onClose={onFechar}
            aria-labelledby="titulo-config"
            className="m-auto w-[min(480px,calc(100vw-32px))] rounded-2xl border border-linha bg-painel p-6 text-texto backdrop:bg-black/60"
        >
            <div className="flex items-center justify-between">
                <h2 id="titulo-config" className="font-titulo text-xl font-medium">Configurações</h2>
                <button type="button" onClick={() => dialogo.current?.close()} aria-label="Fechar" title="Fechar" className="flex h-8 w-8 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto">
                    <X size={18} strokeWidth={1.5} />
                </button>
            </div>

            <h3 className={`${secao} mb-3 mt-6`}>Áudio</h3>
            <div className="flex flex-col gap-4">
                <Aparelho rotulo="Entrada (microfone)" valor={microfoneId} aparelhos={entradas} onMudar={(id) => salvarPreferencias({ microfoneId: id })} />
                {trocaSaida
                    ? <Aparelho rotulo="Saída (fone ou caixa de som)" valor={saidaId} aparelhos={saidas} onMudar={(id) => salvarPreferencias({ saidaId: id })} />
                    : <p className="text-sm text-texto-3">Este navegador não deixa o site escolher a saída de áudio.</p>}
                {semPermissao && <p role="alert" className="text-sm text-ausente">Permita o microfone no navegador para ver todos os aparelhos.</p>}
            </div>

            <h3 className={`${secao} mb-1 mt-8`}>Teclas de atalho</h3>
            <ul>
                {ACOES.map(({ id, nome }) => (
                    <li key={id} className="flex min-h-12 items-center justify-between gap-4 border-b border-linha text-sm last:border-0">
                        <span>{nome}</span>
                        <button
                            type="button"
                            aria-label={`${nome}: ${nomeDoAtalho(teclas[id])}`}
                            aria-pressed={gravando === id}
                            onClick={(e) => { e.currentTarget.focus(); setAviso(""); setGravando(id); }}
                            onKeyDown={(e) => gravar(e, id)}
                            onBlur={() => setGravando(null)}
                            className="h-8 shrink-0 rounded-lg border border-linha bg-fundo px-3 text-xs font-medium text-texto-2 transition-colors hover:border-texto-3 aria-pressed:border-destaque aria-pressed:text-destaque-texto"
                        >
                            {gravando === id ? "Aperte as teclas…" : nomeDoAtalho(teclas[id])}
                        </button>
                    </li>
                ))}
            </ul>
            <p role="status" className="mt-3 text-xs text-texto-3">
                {aviso || "Clique em um atalho para trocar. Backspace apaga e Esc cancela. Os atalhos valem com o Kova em foco."}
            </p>
        </dialog>
    );
}

function Aparelho({ rotulo, valor, aparelhos, onMudar }: {
    rotulo: string;
    valor: string;
    aparelhos: MediaDeviceInfo[];
    onMudar: (id: string) => void;
}) {
    const outros = aparelhos.filter((a) => a.deviceId && a.deviceId !== "default");
    return (
        <label className="flex flex-col gap-1.5 text-sm text-texto-2">
            {rotulo}
            <select value={valor} onChange={(e) => onMudar(e.target.value)} className="h-11 w-full rounded-lg border border-linha bg-fundo px-3 text-sm text-texto outline-none scheme-dark focus:border-destaque">
                <option value="default">Padrão do sistema</option>
                {valor !== "default" && !outros.some((a) => a.deviceId === valor) && <option value={valor}>Aparelho desconectado</option>}
                {outros.map((a) => <option key={a.deviceId} value={a.deviceId}>{a.label || rotulo}</option>)}
            </select>
        </label>
    );
}
