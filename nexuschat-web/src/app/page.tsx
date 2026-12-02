"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { listarAmigos } from "@/services/amigoService";
import { AmigoResponse } from "@/types/usuario";
import ChatPrivado from "./components/chat/ChatPrivado";
import { MessageCircle, Mic, Headphones, Settings, X } from "lucide-react";

// ─── Tela de boas-vindas ─────────────────────────────────────────────────────

function TelaBemVindo() {
    return (
        <div className="flex h-full flex-col items-center justify-center gap-4 bg-[#0f0d17] text-[#e2dff0]">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#7c5cbf] to-[#3b1f7a] text-4xl font-black text-white shadow-xl">
                N
            </div>
            <div className="text-center">
                <h1 className="text-2xl font-bold text-[#e2dff0]">Bem-vindo ao NexusChat</h1>
                <p className="mt-1 text-sm text-[#6b6480]">
                    Selecione um amigo na lista para começar a conversar.
                </p>
            </div>
        </div>
    );
}

// ─── Barra de usuário (rodapé do painel) ─────────────────────────────────────

function BarraUsuario() {
    const [username, setUsername] = useState("");

    useEffect(() => {
        setUsername(localStorage.getItem("nexus_username") || "Usuário");
    }, []);

    return (
        <div className="flex h-[52px] shrink-0 items-center gap-2 bg-[#0d0b1a] px-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7c5cbf] to-[#3b1f7a] text-xs font-bold text-white">
                {username.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#e2dff0]">{username}</p>
                <p className="text-[11px] text-[#3ba55c]">Online</p>
            </div>
            <div className="flex items-center gap-0.5">
                {[Mic, Headphones, Settings].map((Icon, i) => (
                    <button
                        key={i}
                        className="flex h-8 w-8 items-center justify-center rounded text-[#6b6480] transition hover:bg-white/[0.06] hover:text-[#c4bedd]"
                    >
                        <Icon size={16} />
                    </button>
                ))}
            </div>
        </div>
    );
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function Home() {
    const router = useRouter();
    const [amigos, setAmigos] = useState<AmigoResponse[]>([]);
    const [selecionado, setSelecionado] = useState<AmigoResponse | null>(null);
    const [carregando, setCarregando] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem("nexus_token");
        if (!token) {
            router.replace("/auth/login");
            return;
        }

        listarAmigos()
            .then(setAmigos)
            .catch(console.error)
            .finally(() => setCarregando(false));
    }, []);

    return (
        <div className="flex h-screen overflow-hidden bg-[#07060f] text-white">

            {/* ── Barra de ícones lateral (72px) ── */}
            <nav className="flex w-[72px] shrink-0 flex-col items-center gap-2 bg-[#07060f] py-3">
                {/* Logo */}
                <button className="flex h-12 w-12 items-center justify-center rounded-[24px] bg-gradient-to-br from-[#7c5cbf] to-[#3b1f7a] text-xl font-black text-white shadow-lg transition-all duration-200 hover:rounded-[16px]">
                    N
                </button>

                <div className="mx-auto h-px w-8 rounded-full bg-[#2a2440]" />

                {/* Ícone de mensagens diretas */}
                <button className="group relative flex h-12 w-12 items-center justify-center rounded-[24px] bg-[#1e1b2e] text-[#b9bbbe] transition-all duration-200 hover:rounded-[16px] hover:bg-[#7c5cbf] hover:text-white">
                    <MessageCircle size={22} />
                    {/* Tooltip */}
                    <span className="pointer-events-none absolute left-[calc(100%+12px)] z-50 hidden whitespace-nowrap rounded bg-[#18151f] px-2 py-1 text-xs font-semibold text-white shadow-lg group-hover:block">
                        Mensagens diretas
                    </span>
                </button>
            </nav>

            {/* ── Painel de DMs (240px) ── */}
            <aside className="flex w-60 shrink-0 flex-col bg-[#120f1d]">

                {/* Barra de busca */}
                <div className="shrink-0 px-2 pb-2 pt-3">
                    <button className="flex h-7 w-full cursor-text items-center rounded bg-[#07060f]/80 px-2.5 text-xs text-[#4a4460] transition hover:bg-[#07060f]">
                        Encontrar conversa
                    </button>
                </div>

                {/* Seção: Mensagens diretas */}
                <div className="flex-1 overflow-y-auto px-2 pb-2">
                    <p className="mb-1 px-2 pt-3 text-[11px] font-semibold uppercase tracking-wide text-[#4a4460]">
                        Mensagens diretas
                    </p>

                    {carregando ? (
                        <p className="px-2 py-1 text-xs text-[#4a4460]">Carregando...</p>
                    ) : amigos.length === 0 ? (
                        <p className="px-2 py-1 text-xs text-[#4a4460]">Nenhum amigo ainda.</p>
                    ) : (
                        amigos.map((amigo) => {
                            const ativo = selecionado?.id === amigo.id;
                            return (
                                <button
                                    key={amigo.id}
                                    onClick={() => setSelecionado(amigo)}
                                    className={`group flex w-full items-center gap-2.5 rounded px-2 py-1.5 text-left transition ${
                                        ativo
                                            ? "bg-[#2a2440] text-[#e2dff0]"
                                            : "text-[#8e859e] hover:bg-[#1e1b2e] hover:text-[#dbd8e6]"
                                    }`}
                                >
                                    {/* Avatar */}
                                    <div className="relative shrink-0">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#7c5cbf] to-[#3b1f7a] text-sm font-bold text-white">
                                            {amigo.nome.charAt(0).toUpperCase()}
                                        </div>
                                        <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#120f1d] bg-[#3ba55c]" />
                                    </div>

                                    {/* Nome */}
                                    <span className="flex-1 truncate text-sm font-medium">
                                        {amigo.nome}
                                    </span>

                                    {/* Fechar */}
                                    <X
                                        size={14}
                                        className="shrink-0 opacity-0 transition group-hover:opacity-60 hover:!opacity-100"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (ativo) setSelecionado(null);
                                        }}
                                    />
                                </button>
                            );
                        })
                    )}
                </div>

                {/* Barra do usuário */}
                <BarraUsuario />
            </aside>

            {/* ── Área principal ── */}
            <main className="flex flex-1 flex-col overflow-hidden">
                {selecionado ? (
                    <ChatPrivado
                        amigo={{ id: selecionado.id, nomeDeUsuario: selecionado.nome }}
                    />
                ) : (
                    <TelaBemVindo />
                )}
            </main>
        </div>
    );
}
