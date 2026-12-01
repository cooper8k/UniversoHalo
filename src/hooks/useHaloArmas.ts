import { useState, useEffect, useMemo } from "react";
import { fetchArmasPorFaccion } from "../services/haloApi";
import type { ArmaHalo } from "../types/Halo";

export function useHaloArmas(
    faccionInicial: string = "Category:UNSC_infantry_weapons" //Recibe faccionInicial de tipo string y le asigna "Category:UNSC_infantry_weapons" por defecto si no se pasa un argumento al llamar al hook
) {
    const [armas, setArmas] = useState<ArmaHalo[]>([]);//Crea el estado armas (arreglo de ArmaHalo, inicialmente vacío []) y su actualizador setArmas
    const [faccion, setFaccion] = useState<string>(faccionInicial); //Crea el estado faccion (inicializado con faccionInicial) y setFaccion para cambiar de categoría/facción
    const [filtroTipo, setFiltroTipo] = useState<string>("Todas"); //Crea el estado filtroTipo (inicia en "Todas") y setFiltroTipo para filtrar por tipo/categoría dentro de la facción cargada
    const [cargando, setCargando] = useState<boolean>(true); //Crea el estado booleano cargando (inicia en true porque al montar se dispara la primera carga) y setCargando
    const [error, setError] = useState<string | null>(null); //Crea el estado error (puede ser string o null, inicia en null) y setError para guardar mensajes de fallo

    useEffect(() => {
        let activo = true; //Bandera local para evitar actualizar estados o mostrar errores obsoletos si el componente se desmonta o si faccion cambia antes de que termine la petición anterior.

        const cargarDatos = async () => {//Define una función async interna dentro del efecto para poder usar await de forma limpia
            setCargando(true); //Activa el indicador de carga antes de iniciar la consulta
            setError(null); //Limpia cualquier error previo antes de intentar cargar la nueva facción
            setArmas([]); //CORRECCIÓN: vacía la lista anterior para que, si la nueva carga falla, no queden armas de otra facción junto al mensaje de error
            setFiltroTipo("Todas"); //CORRECCIÓN: reinicia el filtro aquí (antes solo se hacía si la carga salía bien)
            try {
                const resultado = await fetchArmasPorFaccion(faccion); //Espera la respuesta de Halopedia correspondiente a la faccion actual
                if (activo) {
                    setArmas(resultado); //Guarda las armas obtenidas en el estado armas
                }
            } catch (err) {
                if (activo) {
                    setError(err instanceof Error ? err.message : "Error desconocido");
                }
            } finally { //Bloque que se ejecuta siempre, haya habido éxito o error
                if (activo) setCargando(false); //Apaga el estado cargando si el efecto sigue activo.
            }
        };

        cargarDatos();
        return () => { //Define la función de limpieza (cleanup) del useEffect
            activo = false;
        };
    }, [faccion]); //Arreglo de dependencias: el efecto se vuelve a ejecutar solo cuando cambia faccion

    const tiposDisponibles = useMemo<string[]>(() => { //alcula y memoriza tiposDisponibles como string[] solo cuando cambia armas
        return ["Todas", ...new Set(armas.flatMap((arma) => arma.categorias))]; //Aplana todas las arma.categorias en un solo arreglo (flatMap), elimina duplicados con new Set(...) y antepone "Todas" como opción inicial.
    }, [armas]); //Dependencia de tiposDisponibles: se recalcula únicamente si armas cambia

    const armasFiltradas = useMemo<ArmaHalo[]>(() => {
        if (filtroTipo === "Todas") return armas; //Si el filtro está en "Todas", devuelve directamente el arreglo completo armas sin filtrar.
        return armas.filter((arma) => arma.categorias.includes(filtroTipo)); //En caso contrario, devuelve solo las armas cuya lista categorias contiene filtroTipo
    }, [armas, filtroTipo]); //Dependencias de armasFiltradas: se recalcula si cambia armas o filtroTipo

    return {
        armasFiltradas,
        tiposDisponibles,
        faccion,
        setFaccion,
        filtroTipo,
        setFiltroTipo,
        cargando,
        error,
    };
}
