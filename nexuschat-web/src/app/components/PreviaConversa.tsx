import Avatar, { corDoNome } from "./Avatar";

// Conversa de exemplo, usada no login e na tela vazia.
const MENSAGENS = [
    { nome: "nova", hora: "21:04", texto: "alguém pra rankeada hoje à noite?" },
    { nome: "lua", hora: "21:05", texto: "eu entro depois das 22h pessoal" },
    {
        nome: "luna",
        hora: "21:07",
        citacao: "lua: eu entro depois das 22h pessoal",
        texto: "fechou então, pessoal. até daqui a pouco",
    },
];

export default function PreviaConversa() {
    return (
        <div className="flex flex-col gap-5 text-sm">
            {MENSAGENS.map((m) => (
                <div key={m.nome} className="flex gap-3">
                    <Avatar nome={m.nome} tamanho={36} />
                    <div className="min-w-0">
                        <p className="flex items-baseline gap-2">
                            <span className="font-medium" style={{ color: corDoNome(m.nome) }}>
                                {m.nome}
                            </span>
                            <span className="text-xs tabular-nums text-texto-3">Hoje às {m.hora}</span>
                        </p>
                        {m.citacao && (
                            <p className="mt-1 border-l-2 border-elevado pl-2 text-xs text-texto-2">
                                {m.citacao}
                            </p>
                        )}
                        <p className="mt-1 leading-snug text-texto">{m.texto}</p>
                    </div>
                </div>
            ))}
            <p className="flex items-center gap-2 text-xs text-texto-3">
                <span className="h-2 w-2 rounded-full bg-online" />
                panic está digitando…
            </p>
        </div>
    );
}
