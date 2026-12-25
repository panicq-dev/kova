// Cada amigo tem sempre a mesma cor, derivada do nome.
const CORES = ["#e0856b", "#6bb5a6", "#c99bd9", "#d9b45f", "#7fa7e0", "#9cc27a"];

export function corDoNome(nome: string) {
    let h = 0;
    for (const c of nome) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return CORES[h % CORES.length];
}

export default function Avatar({
    nome,
    tamanho = 32,
    online,
    borda = "var(--color-painel)",
}: {
    nome: string;
    tamanho?: number;
    online?: boolean; // sem valor, não mostra a bolinha
    borda?: string;
}) {
    return (
        <div className="relative shrink-0" style={{ width: tamanho, height: tamanho }}>
            <div
                className="flex h-full w-full items-center justify-center rounded-full font-medium text-fundo"
                style={{ backgroundColor: corDoNome(nome), fontSize: tamanho * 0.4 }}
            >
                {nome.charAt(0).toUpperCase()}
            </div>
            {online !== undefined && (
                <span
                    role="img"
                    aria-label={online ? "Online" : "Offline"}
                    title={online ? "Online" : "Offline"}
                    className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 ${online ? "bg-online" : "bg-texto-3"}`}
                    style={{ borderColor: borda }}
                />
            )}
        </div>
    );
}
