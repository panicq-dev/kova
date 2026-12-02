'use client';

import { useEffect, useState } from "react";
import { listarAmigos } from "@/services/amigoService";
import { AmigoResponse } from "@/types/usuario";

export default function ListaAmigos() {
    const [amigos, setAmigos] = useState<AmigoResponse[]>([]);
    const [carregando, setCarregando] = useState(true);

    useEffect(() => {
        listarAmigos()
            .then(setAmigos)
            .catch(console.error)
            .finally(() => setCarregando(false));
    }, []);

    if (carregando) return <p>Carregando...</p>;

    return (
        <>
            <h3>Lista de Amigos</h3>
            <div>
                {amigos.length === 0 && <p>Nenhum amigo ainda.</p>}
                {amigos.map((amigo) => (
                    <div key={amigo.id}>{amigo.nome}</div>
                ))}
            </div>
        </>
    );
}