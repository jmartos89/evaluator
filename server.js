import express from 'express';
import Evaluator from "./evaluator.js";
import { BubbleMap } from "./bubble-map.js";
import {leerYProcesarJSON} from "./to-review/transactions.js";
import {CreateCluster} from "./bubble-map/create-cluster.js";
const app = express();

// Middleware para parsear JSON
app.use(express.json());

// Función que simula el primer proceso
async function primerProceso(datos) {
    console.log('Iniciando primer proceso...');

    const token = "G3C8bR1ogqcV9vqwv8iBjKPoZ5tsKaW6JJEeWFpgpump";
    const bubbleMap = new BubbleMap({token: token});

    return bubbleMap.executeMainProcess();

    // // Simular trabajo asíncrono (por ejemplo, consulta a BD, API, etc.)
    // return new Promise((resolve, reject) => {
    //     setTimeout(() => {
    //         try {
    //             const token = "G3C8bR1ogqcV9vqwv8iBjKPoZ5tsKaW6JJEeWFpgpump";
    //             const bubbleMap = new BubbleMap({token: token});
    //             const result = bubbleMap.executeMainProcess();
    //             // // Aquí iría tu lógica del primer proceso
    //             // const resultado = {
    //             //     status: 'proceso1_completado',
    //             //     data: datos,
    //             //     timestamp: new Date()
    //             // };
    //             console.log('Primer proceso completado');
    //             //resolve(resultado);
    //         } catch (error) {
    //             reject(error);
    //         }
    //     }, 30); // Simula 2 segundos de procesamiento
    // });
}

// Función que simula el segundo proceso
async function segundoProceso(resultadoPrimero) {
    console.log('Iniciando segundo proceso...');

    const token = "G3C8bR1ogqcV9vqwv8iBjKPoZ5tsKaW6JJEeWFpgpump";
    const evaluator = new Evaluator(token);

    const result = await evaluator.analyze();

    let response = 'success';

    if (result.success) {
        //console.log('\n✅ Análisis completado exitosamente!');

        // Ejemplo de cómo acceder a la estructura de datos
        //console.log('\n🗃️  Estructura de datos disponible:');
        //console.log('- analyzer.getHolders() // Map con todos los holders');
        //console.log('- analyzer.getHolder(address) // Obtener holder específico');

        //console.log(analyzer.getHoldersWallet());
        //console.log(analyzer.getWhiteList());

        const transactions = await leerYProcesarJSON(`./bubble-map/data/${evaluator.tokenAddress}.json`);

        const createCluster = new CreateCluster(transactions, new Set(evaluator.getWhiteList()).add("FLiPgGTXtBtEJoytikaywvWgbz5a56DdHKZU72HSYMFF").add("8JXJT9F8pVs3hEExjZVoCivJMSv2cpEWxSQwVbqwjeW5"), new Set(evaluator.getHoldersWallet()));

        const connections = createCluster.buildBidirectionalRelationMap();

        for (const wallet in connections) {

            const holder = evaluator.getHolder(wallet);

            if (typeof holder !== "undefined") {
                console.log(`La wallet con ${holder.address} tiene un porcentaje de ${holder.percentage}`);
                let percentage = parseFloat(holder.percentage);
                for (let i = 0; i < connections[wallet].length; i++) {
                    //console.log(`  Array ${connections[wallet][i]}:`);

                    const subHolder = evaluator.getHolder(connections[wallet][i]);

                    if (typeof subHolder !== "undefined" && holder.address !== subHolder.address) {
                        console.log(`La wallet con ${holder.address} se le suma in cluster ${subHolder.address} con ${parseFloat(subHolder.percentage)}`);
                        percentage = parseFloat(percentage) + parseFloat(subHolder.percentage);
                    }

                    // for (let j = 0; j < connections[wallet][i].length; j++) {
                    //      console.log(`    Elemento [${i}][${j}]: ${connections[wallet][i][j]}`);
                    // }
                }

                console.log(`La wallet con ${holder.address} tiene un porcentaje de ${holder.percentage} y un cluster de ${percentage}`);

                if (percentage > 5) {
                    response = 'error';

                    return response;
                }
            }
        }
    }

    return response;

    // return (await evaluator.analyze())((resolve, reject) => {
    //     console.log(resolve);
    // });

    // return new Promise((resolve, reject) => {
    //     setTimeout(() => {
    //         try {
    //             // Aquí iría tu lógica del segundo proceso
    //             // Usando el resultado del primer proceso
    //             const respuestaFinal = {
    //                 mensaje: 'Ambos procesos completados exitosamente',
    //                 procesoAnterior: resultadoPrimero,
    //                 procesoFinal: {
    //                     id: crypto.randomUUID(),
    //                     resultado: 'Datos procesados correctamente',
    //                     timestamp: new Date()
    //                 }
    //             };
    //             console.log('Segundo proceso completado');
    //             resolve(respuestaFinal);
    //         } catch (error) {
    //             reject(error);
    //         }
    //     }, 1500); // Simula 1.5 segundos de procesamiento
    // });
}

// Endpoint principal
app.post('/procesar', async (req, res) => {
    try {
        console.log('Recibida petición en /procesar');

        // Extraer datos del request
        const datosEntrada = req.body;

        // Ejecutar primer proceso
        const resultadoPrimero = await primerProceso(datosEntrada);
        console.log('✓ Primer proceso finalizado');

        // Ejecutar segundo proceso (usando resultado del primero)
        const respuestaFinal = await segundoProceso(resultadoPrimero);
        console.log('✓ Segundo proceso finalizado');

        // Devolver respuesta del segundo proceso
        res.status(200).json({
            success: true,
            data: respuestaFinal
        });

    } catch (error) {
        console.error('Error en el procesamiento:', error);
        res.status(500).json({
            success: false,
            error: 'Error interno del servidor',
            details: error.message
        });
    }
});

// Endpoint de prueba GET
app.get('/procesar-test', async (req, res) => {
    try {
        const datosTest = { test: true, mensaje: 'Datos de prueba' };

        const resultadoPrimero = await primerProceso(datosTest);
        const respuestaFinal = await segundoProceso(resultadoPrimero);

        res.status(200).json({
            success: true,
            data: respuestaFinal
        });

    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en puerto ${PORT}`);
    console.log(`Prueba el endpoint: POST http://localhost:${PORT}/procesar`);
    console.log(`Endpoint de prueba: GET http://localhost:${PORT}/procesar-test`);
});

export default app;

// export default Evaluator;
//
// export default BubbleMap;