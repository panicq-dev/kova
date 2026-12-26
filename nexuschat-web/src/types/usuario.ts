// Mesmos valores de Enums/StatusUsuario.cs na API.
export const Status = { Online: 0, Ausente: 1, NaoPerturbe: 2, Offline: 3 } as const;
export type Status = (typeof Status)[keyof typeof Status];

// Na ordem dos valores: STATUS[Status.Ausente].
export const STATUS = [
    { nome: "Online", cor: "text-online" },
    { nome: "Ausente", cor: "text-ausente" },
    { nome: "Não perturbe", cor: "text-ocupado" },
    { nome: "Offline", cor: "text-texto-3" },
];

// O que a pessoa escolheu para o próprio avatar. Sem valor, usa a cor e a inicial do nome.
export interface Visual {
    cor: string | null; // #rrggbb
    corSecundaria: string | null; // com ela, a cor vira um degradê
    icone: string | null; // um emoji
}

export interface UsuarioResponse extends Visual {
    id: string;
    nomeDeUsuario: string;
    email: string;
    bio: string | null;
    pronomes: string | null;
    estampa: number; // posição em ESTAMPAS
    status: Status | null; // só vem quando busco a mim mesmo
    recado: string | null; // idem
}

export interface AmigoResponse extends Visual {
    id: string;
    nome: string;
    status: Status;
    recado: string | null;
}

