import { useEffect, useState } from "react";
import { fetchJuego } from "../services/JuegosApi";
import type { DetalleJuego } from "../types/Juego";

// Carga los datos de un juego a partir de su título en Halopedia.
// Si "titulo" es undefined (slug inexistente), no hace ninguna petición.
export function useJuego(titulo: string | undefined) {
    const [detalle, setDetalle] = useState<DetalleJuego | null>(null);
    const [cargando, setCargando] = useState<boolean>(Boolean(titulo));
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!titulo) return; // Nada que cargar

        let activo = true; // Evita guardar datos de un juego anterior si el usuario cambia rápido de juego

        const cargar = async () => {
            setCargando(true);
            setError(null);
            setDetalle(null); // Limpia el juego anterior para no mostrar datos mezclados
            try {
                const resultado = await fetchJuego(titulo);
                if (activo) setDetalle(resultado);
            } catch (err) {
                if (activo) setError(err instanceof Error ? err.message : "Error desconocido");
            } finally {
                if (activo) setCargando(false);
            }
        };

        cargar();
        return () => {
            activo = false;
        };
    }, [titulo]); // Se vuelve a ejecutar cuando cambias de juego (la página no se desmonta, solo cambia la URL)

    return { detalle, cargando, error };
}