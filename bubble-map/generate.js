import puppeteer from 'puppeteer';

import fs from 'fs';

async function clickAndCaptureResponse(token) {
    const browser = await puppeteer.launch({
        headless: false, // Cambia a true para ejecutar sin ventana visible
        devtools: false
    });

    const page = await browser.newPage();

    try {
        // Configurar interceptor de respuestas antes de navegar
        let responseFound = false;
        let capturedResponse = null;

        page.on('response', async (response) => {
            const url = response.url();
            console.log(`Respuesta capturada: ${url}`);

            // Filtrar solo las URLs que te interesan (ajusta según tus necesidades)
            if (!responseFound && (url.includes('relationships/subgraph?whitelist_token_addres'))) {
                try {
                    responseFound = true;
                    capturedResponse = {
                        url: url,
                        status: response.status(),
                        headers: response.headers(),
                        body: await response.text(),
                        timestamp: new Date().toISOString()
                    };

                    console.log(`✓ Respuesta objetivo capturada de: ${url}`);

                    // Guardar inmediatamente en archivo

                    fs.writeFileSync(`bubble-map/data/${token}.json`, JSON.stringify(capturedResponse, null, 2));
                    console.log(`✓ Respuesta guardada en bubble-map/data/data/${token}.json`);

                    // Exposer la variable al contexto de la página para poder detectarla
                    await page.evaluate(() => {
                        window.responseFound = true;
                        browser.close();
                    });

                } catch (error) {
                    console.log(`Error al capturar respuesta de ${url}:`, error.message);
                    responseFound = false; // Permitir intentar con otra respuesta
                }
            }
        });

        // 1. Navegar a la web
        console.log('Navegando a la página...');
        await page.goto(`https://v2.bubblemaps.io/map?nocache=true&address=${token}&chain=solana`, {
            waitUntil: 'networkidle2',
            timeout: 30000
        });

        // 2. Buscar botón dentro de span por aria-label
        console.log('Buscando span por aria-label...');

        const ariaLabelValue = "Magic Nodes"; // Cambia por el valor real del aria-label

        // Buscar el span con el aria-label específico que contenga un botón
        const buttonInSpan = await page.waitForFunction(
            (ariaLabel) => {
                // Buscar span con el aria-label específico
                const spans = Array.from(document.querySelectorAll(`span[aria-label*="${ariaLabel}"]`));

                for (const span of spans) {
                    // Buscar botón dentro del span
                    const button = span.querySelector('button');
                    if (button) {
                        return button;
                    }
                }
                return null;
            },
            { timeout: 15000 },
            ariaLabelValue
        );

        console.log('Botón encontrado dentro del span, haciendo click...');

        // Hacer click en el botón encontrado
        await page.evaluate((ariaLabel) => {
            const spans = Array.from(document.querySelectorAll(`span[aria-label*="${ariaLabel}"]`));

            for (const span of spans) {
                const button = span.querySelector('button');
                if (button) {
                    // Marcar en window para poder detectarlo luego
                    window.responseFound = false;
                    button.click();
                    return;
                }
            }
            throw new Error(`No se encontró botón dentro de span con aria-label: ${ariaLabel}`);
        }, ariaLabelValue);

        // 3. Esperar a que se capture la respuesta objetivo
        console.log('Esperando respuesta objetivo...');

        // Esperar hasta que se capture una respuesta o timeout
        await page.waitForFunction(
            () => window.responseFound === true,
            { timeout: 30000 }
        ).catch(async () => {
            // Si no se captura respuesta por timeout, esperar un poco más por si acaso
            console.log('Timeout inicial, esperando 5 segundos adicionales...');
            await page.waitForTimeout(5000);
        });

        // Verificar si se capturó la respuesta
        if (responseFound && capturedResponse) {
            console.log('✓ Respuesta capturada exitosamente, finalizando...');
            return {
                success: true,
                response: capturedResponse,
                message: 'Respuesta capturada y guardada exitosamente'
            };
        } else {
            console.log('⚠ No se capturó ninguna respuesta objetivo');
            return {
                success: false,
                response: null,
                message: 'No se encontró respuesta objetivo'
            };
        }

        // El resto del código original ya no se ejecutará

    } catch (error) {
        console.error('Error durante la ejecución:', error);
        throw error;
    } finally {
        await browser.close();
    }
}

const token = process.argv[2];

// Ejecutar el script
clickAndCaptureResponse(token)
    .then((result) => {
        console.log('\n=== SCRIPT COMPLETADO ===');

        if (result.success) {
            console.log('✓ Respuesta capturada exitosamente');
            console.log(`URL: ${result.response.url}`);
            console.log(`Status: ${result.response.status}`);
            console.log(`Archivo guardado: respuesta_capturada.json`);
        } else {
            console.log('⚠ No se pudo capturar la respuesta objetivo');
            console.log('Verifica los filtros de URL en el código');
        }
    })
    .catch((error) => {
        console.error('Error en el script principal:', error);
        process.exit(1);
    });