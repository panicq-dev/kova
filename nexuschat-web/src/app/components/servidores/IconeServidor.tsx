import { corDoNome } from "../Avatar";
import { degrade } from "../Capa";
import { Servidor } from "@/services/servidorService";

export const corDoServidor = (servidor: Pick<Servidor, "nome" | "cor">) => servidor.cor ?? corDoNome(servidor.nome);

// O emoji escolhido nas configurações; sem ele, a inicial do nome.
export default function IconeServidor({ servidor, tamanho = 48 }: {
    servidor: Pick<Servidor, "nome" | "cor" | "corSecundaria" | "icone">;
    tamanho?: number;
}) {
    return (
        <div
            className="flex shrink-0 items-center justify-center rounded-2xl font-titulo font-medium text-fundo"
            style={{ backgroundImage: degrade(corDoServidor(servidor), servidor.corSecundaria), width: tamanho, height: tamanho, fontSize: tamanho * (servidor.icone ? 0.5 : 0.375) }}
        >
            {servidor.icone ?? servidor.nome.charAt(0).toUpperCase()}
        </div>
    );
}
