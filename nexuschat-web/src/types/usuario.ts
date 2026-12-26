export const Status = { Online: 0, Ausente: 1, NaoPerturbe: 2, Offline: 3 } as const;
export type Status = (typeof Status)[keyof typeof Status];

export const STATUS = [
    { nome: "Online", cor: "text-online" },
    { nome: "Ausente", cor: "text-ausente" },
    { nome: "Não perturbe", cor: "text-ocupado" },
    { nome: "Offline", cor: "text-texto-3" },
];

export interface Visual {
    cor: string | null;
    corSecundaria: string | null;
}

export interface UsuarioResponse extends Visual {
    id: string;
    nomeDeUsuario: string;
    email: string;
    bio: string | null;
    pronomes: string | null;
    estampa: number;
    status: Status | null;
    recado: string | null;
}

export interface AmigoResponse extends Visual {
    id: string;
    nome: string;
    status: Status;
    recado: string | null;
}

