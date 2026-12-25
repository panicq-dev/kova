import { Status, STATUS } from "@/types/usuario";

// Cada status tem forma própria, para não depender só da cor: cheio, lua, barra e anel.
const FORMAS = [
    "M5 0a5 5 0 1 0 0 10A5 5 0 0 0 5 0Z",
    "M4 .1A5 5 0 1 0 9.9 6 4.2 4.2 0 0 1 4 .1Z",
    "M5 0a5 5 0 1 0 0 10A5 5 0 0 0 5 0ZM2.5 4h5a1 1 0 0 1 0 2h-5a1 1 0 0 1 0-2Z",
    "M5 0a5 5 0 1 0 0 10A5 5 0 0 0 5 0ZM5 2.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z",
];

export default function IconeStatus({ status, tamanho = 10 }: { status: Status; tamanho?: number }) {
    return (
        <svg aria-hidden="true" viewBox="0 0 10 10" width={tamanho} height={tamanho} className={`shrink-0 ${STATUS[status].cor}`}>
            <path d={FORMAS[status]} fill="currentColor" fillRule="evenodd" />
        </svg>
    );
}
