// Mesmos valores de Enums/StatusUsuario.cs na API.
export const Status = { Online: 0, Ausente: 1, NaoPerturbe: 2, Offline: 3 } as const;
export type Status = (typeof Status)[keyof typeof Status];

// Na ordem dos valores: STATUS[Status.Ausente].
export const STATUS = [
    { nome: "Online", cor: "bg-online" },
    { nome: "Ausente", cor: "bg-ausente" },
    { nome: "Não perturbe", cor: "bg-ocupado" },
    { nome: "Offline", cor: "bg-texto-3" },
];

export interface UsuarioResponse {
    id: string;
    nomeDeUsuario: string;
    email: string;
    bio: string | null;
    pronomes: string | null;
    status: Status | null; // só vem quando busco a mim mesmo
}

export interface AmigoResponse {
    id: string;
    nome: string;
    status: Status;
}

