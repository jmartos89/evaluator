import { readFile } from 'fs/promises';
import { readFileSync } from 'fs';

// Función principal asíncrona
export async function leerYProcesarJSON(rutaArchivo) {
    try {
        // Leer el archivo JSON
        const contenido = await readFile(rutaArchivo, 'utf8');

        // Parsear el contenido JSON
        const datos = JSON.parse(contenido);

        // Verificar que existe la columna 'body'
        if (!datos.body) {
            console.log('La columna "body" no existe');
            return;
        }

        // Parsear la columna body como JSON si es un string
        let bodyArray;
        if (typeof datos.body === 'string') {
            try {
                bodyArray = JSON.parse(datos.body);
            } catch (error) {
                console.error('Error al parsear body como JSON:', error.message);
                return;
            }
        } else {
            bodyArray = datos.body;
        }

        // Verificar que body es un array
        if (!Array.isArray(bodyArray)) {
            console.log('La columna "body" no es un array');
            return;
        }

        // Recorrer el array de objetos en la columna body
        console.log(`Encontrados ${bodyArray.length} elementos en body:`);

        bodyArray.forEach((objeto, indice) => {
            console.log(`\n--- Objeto ${indice + 1} ---`);
            console.log(objeto);

            // Ejemplo: acceder a propiedades específicas del objeto
            // if (objeto.nombre) {
            //     console.log(`Nombre: ${objeto.nombre}`);
            // }
            // if (objeto.id) {
            //     console.log(`ID: ${objeto.id}`);
            // }
        });

        return bodyArray;

    } catch (error) {
        if (error.code === 'ENOENT') {
            console.error('El archivo no existe:', rutaArchivo);
        } else if (error instanceof SyntaxError) {
            console.error('Error al parsear JSON:', error.message);
        } else {
            console.error('Error al leer el archivo:', error.message);
        }
    }
}

// Función síncrona (no recomendado para archivos grandes)
export function leerJSONSincrono(rutaArchivo) {
    try {
        const contenido = readFileSync(rutaArchivo, 'utf8');
        const datos = JSON.parse(contenido);

        // Parsear body si es un string JSON
        let bodyArray = datos.body;
        if (typeof datos.body === 'string') {
            bodyArray = JSON.parse(datos.body);
        }

        if (bodyArray && Array.isArray(bodyArray)) {
            bodyArray.forEach((objeto, indice) => {
                console.log(`Objeto ${indice + 1}:`, objeto);
            });
        }

        return bodyArray;
    } catch (error) {
        console.error('Error:', error.message);
    }
}

// Clase para manejo de JSON (alternativa orientada a objetos)
export class JSONReader {
    constructor() {}

    async leerArchivo(rutaArchivo) {
        return await leerYProcesarJSON(rutaArchivo);
    }

    leerArchivoSync(rutaArchivo) {
        return leerJSONSincrono(rutaArchivo);
    }

    procesarBody(datos) {
        if (!datos.body) return null;

        let bodyArray = datos.body;
        if (typeof datos.body === 'string') {
            try {
                bodyArray = JSON.parse(datos.body);
            } catch (error) {
                console.error('Error al parsear body:', error.message);
                return null;
            }
        }

        return Array.isArray(bodyArray) ? bodyArray : null;
    }
}

// Export por defecto
export default {
    leerYProcesarJSON,
    leerJSONSincrono,
    JSONReader
};