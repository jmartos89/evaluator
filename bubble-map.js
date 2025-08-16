import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdir, unlink, access } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export class BubbleMap {
    #outputFile = '';
    #maxWaitTime = 60_000; // 60 segundos
    #checkInterval = 1_000; // 1 segundo
    #token = '';

    constructor(options = {}) {
        this.#outputFile = `./bubble-map/data/${options.token}.json`;
        this.#maxWaitTime = options.maxWaitTime ?? this.#maxWaitTime;
        this.#checkInterval = options.checkInterval ?? this.#checkInterval;
        this.#token = options.token;
    }

    async executeMainProcess() {

        console.log(this.#token);

        console.log('🚀 Iniciando proceso principal...');

        try {
            // Usar Promise.allSettled para tareas que pueden ejecutarse en paralelo
            await this.#prepareEnvironment();

            // Ejecutar script de Puppeteer
            await this.#executePuppeteerScript();

            // Esperar archivo JSON con timeout
            const jsonData = await this.#waitForJsonFile();

            // // Procesar datos obtenidos
            // await this.#processJsonData(jsonData);
            //
            // // Finalizar proceso
            // await this.#finishProcess();
            //
            // console.log('✅ Proceso completado exitosamente');
            return { success: true, data: jsonData };

        } catch (error) {
            console.error('❌ Error en el proceso principal:', error.message);
            throw error;
        }
    }

    async #prepareEnvironment() {
        console.log('📁 Preparando entorno...');

        const dataDir = dirname(this.#outputFile);

        // Crear directorio de forma segura
        await mkdir(dataDir, { recursive: true });

        // Limpiar archivo anterior si existe
        try {
            await unlink(this.#outputFile);
            console.log('🗑️  Archivo anterior eliminado');
        } catch {
            // El archivo no existía, no es problema
        }
    }

    async #executePuppeteerScript() {
        console.log('🎭 Ejecutando script de Puppeteer...');

        return new Promise((resolve, reject) => {
            const controller = new AbortController();
            const { signal } = controller;

            // Timeout para el proceso hijo
            const timeout = setTimeout(() => {
                controller.abort();
                reject(new Error('Timeout ejecutando script de Puppeteer'));
            }, this.#maxWaitTime);

            const puppeteerProcess = spawn('node', ['bubble-map/generate.js', this.#token], {
                stdio: ['inherit', 'inherit', 'inherit'],
                signal
            });

            puppeteerProcess.on('close', (code) => {
                clearTimeout(timeout);

                if (code === 0) {
                    console.log('✅ Script de Puppeteer completado');
                    resolve();
                } else {
                    reject(new Error(`Script de Puppeteer falló con código: ${code}`));
                }
            });

            puppeteerProcess.on('error', (error) => {
                clearTimeout(timeout);

                if (error.name === 'AbortError') {
                    reject(new Error('Script de Puppeteer cancelado por timeout'));
                } else {
                    reject(new Error(`Error ejecutando Puppeteer: ${error.message}`));
                }
            });
        });
    }

    async #waitForJsonFile() {
        console.log('⏳ Esperando generación del archivo JSON...');

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.#maxWaitTime);

        try {
            while (!controller.signal.aborted) {
                try {
                    // Verificar acceso al archivo
                    await access(this.#outputFile);

                    // Leer y parsear JSON
                    const fileContent = await readFile(this.#outputFile, 'utf8');
                    const jsonData = JSON.parse(fileContent);

                    console.log('✅ Archivo JSON encontrado y validado');
                    clearTimeout(timeoutId);
                    return jsonData;

                } catch (error) {
                    if (error instanceof SyntaxError) {
                        console.log('⚠️  Archivo existe pero JSON incompleto, esperando...');
                    }

                    // Esperar antes del siguiente intento
                    await this.#sleep(this.#checkInterval);
                }
            }

            throw new Error(`Timeout: archivo JSON no generado en ${this.#maxWaitTime / 1000}s`);

        } finally {
            clearTimeout(timeoutId);
        }
    }

    async #processJsonData(jsonData) {
        console.log('🔄 Procesando datos JSON...');

        console.log(jsonData);

        // Usar estructuras modernas para análisis
        // const analysis = {
        //     timestamp: new Date().toISOString(),
        //     dataType: Array.isArray(jsonData) ? 'array' : typeof jsonData,
        //     keys: jsonData && typeof jsonData === 'object' ? Object.keys(jsonData) : [],
        //     itemCount: Array.isArray(jsonData) ? jsonData.length : null,
        //     size: JSON.stringify(jsonData).length
        // };
        //
        // console.log('📊 Análisis de datos:', analysis);
        //
        // // Procesar con destructuring y spread operator
        // const processedData = {
        //     ...analysis,
        //     originalData: jsonData,
        //     processed: true,
        //     processingTime: process.hrtime.bigint()
        // };
        //
        // await writeFile(
        //     './data/processed-output.json',
        //     JSON.stringify(processedData, null, 2),
        //     'utf8'
        // );
        //
        // console.log('💾 Datos procesados guardados');
        return processedData;
    }

    async #finishProcess() {
        console.log('🏁 Finalizando proceso...');

        const summary = {
            completedAt: new Date().toISOString(),
            status: 'success',
            memoryUsage: process.memoryUsage(),
            uptime: process.uptime()
        };

        console.log('📋 Resumen del proceso:', {
            completedAt: summary.completedAt,
            status: summary.status,
            memoryMB: Math.round(summary.memoryUsage.heapUsed / 1024 / 1024)
        });

        return summary;
    }

    // Usar promisify nativo de util para sleep
    #sleep(ms) {
        return new Promise(resolve => {
            const timeout = setTimeout(resolve, ms);
            // Permitir cleanup si es necesario
            return { timeout };
        });
    }
}

// // Función principal con manejo de errores top-level
// async function main(token) {
//     try {
//         const manager = new ModernScriptManager({token: token});
//         const result = await manager.executeMainProcess();
//
//         console.log('🎉 Ejecución exitosa:', result.success);
//         process.exit(0);
//
//     } catch (error) {
//         console.error('💥 Error fatal:', error.message);
//         console.error('Stack trace:', error.stack);
//         process.exit(1);
//     }
// }
//
// const token = process.argv[2];
//
// // Solo ejecutar si es el módulo principal
// if (import.meta.url === `file://${process.argv[1]}`) {
//     main(token);
// }

export default {
    BubbleMap
}