"use client";

import { useEffect, useRef, useState } from "react";
import { Download, FileText, X } from "lucide-react";
import { Anexo, baixarAnexo, MAXIMO_DE_ARQUIVOS, salvarNoAparelho, tamanhoLegivel, TAMANHO_MAXIMO } from "@/services/anexoService";

const botao = "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-texto-3 transition-colors hover:bg-elevado hover:text-texto disabled:opacity-50";

export function useAnexos() {
    const [arquivos, setArquivos] = useState<File[]>([]);
    const [erro, setErro] = useState("");
    const seletor = useRef<HTMLInputElement>(null);

    function adicionar(novos: File[]) {
        if (novos.length === 0) return;
        const todos = [...arquivos, ...novos];
        if (todos.length > MAXIMO_DE_ARQUIVOS) return setErro(`Envie até ${MAXIMO_DE_ARQUIVOS} arquivos por mensagem.`);
        if (todos.reduce((soma, a) => soma + a.size, 0) > TAMANHO_MAXIMO) return setErro("Os arquivos podem somar até 10 MB por mensagem.");
        setErro("");
        setArquivos(todos);
    }

    return {
        arquivos,
        limpar: () => { setArquivos([]); setErro(""); },
        escolher: (soImagens = false) => {
            if (!seletor.current) return;
            seletor.current.accept = soImagens ? "image/*" : "";
            seletor.current.click();
        },
        aoColar: (e: React.ClipboardEvent) => {
            const colados = [...e.clipboardData.files];
            if (colados.length === 0) return;
            e.preventDefault();
            adicionar(colados);
        },
        campo: (
            <>
                <input
                    ref={seletor}
                    type="file"
                    multiple
                    hidden
                    aria-label="Escolher arquivos"
                    onChange={(e) => {
                        adicionar([...(e.target.files ?? [])]);
                        // sem isto, escolher o mesmo arquivo de novo não avisa
                        e.target.value = "";
                        e.target.form?.querySelector<HTMLInputElement>("input:not([type=file])")?.focus();
                    }}
                />
                {erro && <p role="alert" className="mb-2 text-sm text-erro">{erro}</p>}
                {arquivos.length > 0 && (
                    <ul aria-label="Anexos a enviar" className="mb-2 flex max-h-32 flex-wrap gap-2 overflow-y-auto">
                        {arquivos.map((a, i) => (
                            <li key={i} className="flex max-w-64 items-center gap-2 rounded-lg border border-linha bg-superficie py-1 pl-3 pr-1 text-sm">
                                <span className="min-w-0 flex-1 truncate" title={a.name}>{a.name}</span>
                                <span className="shrink-0 text-xs text-texto-3">{tamanhoLegivel(a.size)}</span>
                                <button type="button" onClick={() => setArquivos(arquivos.filter((_, j) => j !== i))} aria-label={`Remover ${a.name}`} title="Remover" className={botao}>
                                    <X size={14} strokeWidth={1.5} />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </>
        ),
    };
}

export default function AnexosDaMensagem({ anexos }: { anexos: Anexo[] }) {
    return (
        <ul aria-label="Anexos" className="my-1 flex flex-wrap gap-2">
            {anexos.map((a) => (
                <li key={a.id} className="max-w-full">{a.tipo.startsWith("image/") ? <Imagem anexo={a} /> : <Arquivo anexo={a} />}</li>
            ))}
        </ul>
    );
}

function Arquivo({ anexo, falhou = false }: { anexo: Anexo; falhou?: boolean }) {
    const [baixando, setBaixando] = useState(false);
    const [erro, setErro] = useState(falhou);

    async function baixar() {
        setBaixando(true);
        setErro(false);
        try {
            salvarNoAparelho(await baixarAnexo(anexo.id), anexo.nome);
        } catch {
            setErro(true);
        }
        setBaixando(false);
    }

    return (
        <div className="flex w-80 max-w-full items-center gap-3 rounded-lg border border-linha bg-superficie p-3">
            <FileText size={24} strokeWidth={1.5} className="shrink-0 text-destaque-texto" />
            <div className="min-w-0 flex-1">
                <p title={anexo.nome} className="truncate text-sm font-medium text-texto">{anexo.nome}</p>
                {erro
                    ? <p role="alert" className="text-xs text-erro">Não foi possível carregar.</p>
                    : <p className="text-xs text-texto-3">{baixando ? "Baixando…" : tamanhoLegivel(anexo.tamanho)}</p>}
            </div>
            <button type="button" onClick={baixar} disabled={baixando} aria-label={`Baixar ${anexo.nome}`} title="Baixar" className={botao}>
                <Download size={18} strokeWidth={1.5} />
            </button>
        </div>
    );
}

function Imagem({ anexo }: { anexo: Anexo }) {
    const [imagem, setImagem] = useState<{ url: string; dados: Blob } | null>(null);
    const [falhou, setFalhou] = useState(false);
    const caixa = useRef<HTMLDivElement>(null);
    const dialogo = useRef<HTMLDialogElement>(null);

    useEffect(() => {
        let url = "";
        let saiu = false;
        // só baixa quando a imagem chega perto da tela
        const vigia = new IntersectionObserver(([entrada]) => {
            if (!entrada.isIntersecting) return;
            vigia.disconnect();
            baixarAnexo(anexo.id)
                .then((dados) => {
                    if (saiu) return;
                    url = URL.createObjectURL(dados);
                    setImagem({ url, dados });
                })
                .catch(() => { if (!saiu) setFalhou(true); });
        }, { rootMargin: "400px" });
        if (caixa.current) vigia.observe(caixa.current);
        return () => { saiu = true; vigia.disconnect(); URL.revokeObjectURL(url); };
    }, [anexo.id]);

    if (falhou) return <Arquivo anexo={anexo} falhou />;

    const baixar = () => { if (imagem) salvarNoAparelho(imagem.dados, anexo.nome); };
    const flutuante = "absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-md bg-black/70 text-white transition hover:bg-black focus-visible:opacity-100";

    return (
        // altura fixa: a conversa não pula quando a imagem carrega
        <div ref={caixa} className={`group/imagem relative h-60 max-w-full ${imagem ? "w-fit" : "w-80 animate-pulse rounded-lg bg-superficie motion-reduce:animate-none"}`}>
            {imagem && (
                <>
                    <button type="button" onClick={() => dialogo.current?.showModal()} aria-label={`Ampliar ${anexo.nome}`} className="h-full max-w-full rounded-lg">
                        {/* eslint-disable-next-line @next/next/no-img-element -- blob local, não passa pelo otimizador */}
                        <img src={imagem.url} alt={anexo.nome} onError={() => setFalhou(true)} className="h-full max-w-full rounded-lg object-contain" />
                    </button>
                    <button type="button" onClick={baixar} aria-label={`Baixar ${anexo.nome}`} title="Baixar" className={`${flutuante} [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/imagem:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100`}>
                        <Download size={16} strokeWidth={1.5} />
                    </button>
                    <dialog
                        ref={dialogo}
                        aria-label={anexo.nome}
                        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
                        className="m-auto max-w-none bg-transparent text-texto backdrop:bg-black/80"
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element -- blob local, não passa pelo otimizador */}
                        <img src={imagem.url} alt={anexo.nome} className="max-h-[calc(100vh-96px)] max-w-[calc(100vw-32px)] rounded-lg object-contain" />
                        <div className="mt-2 flex items-center justify-end gap-1">
                            <p className="min-w-0 flex-1 truncate text-sm text-texto-2">{anexo.nome}</p>
                            <button type="button" onClick={baixar} aria-label="Baixar" title="Baixar" className={botao}><Download size={18} strokeWidth={1.5} /></button>
                            <button type="button" onClick={() => dialogo.current?.close()} aria-label="Fechar" title="Fechar" className={botao}><X size={18} strokeWidth={1.5} /></button>
                        </div>
                    </dialog>
                </>
            )}
        </div>
    );
}
