import fetch from 'node-fetch';
import {CreateCluster} from "./bubble-map/create-cluster.js";
import {leerYProcesarJSON} from "./to-review/transactions.js";

class Evaluator {
    constructor(token) {
        this.tokenAddress = token;
        this.baseUrl = 'https://datapi.jup.ag/v1';
        this.holders = new Map();
    }

    async fetchPoolData() {
        try {
            const response = await fetch(`${this.baseUrl}/pools?assetIds=${this.tokenAddress}`);

            if (!response.ok) {
                throw new Error(`Error fetching pool data: ${response.status}`);
            }

            const data = await response.json();

            // Debug: Mostrar estructura de la respuesta
            //console.log('🔍 Estructura de poolData:', typeof data);
            //console.log('📋 Primeras propiedades:', Object.keys(data).slice(0, 5));

            return data;
        } catch (error) {
            console.error('Error en fetchPoolData:', error.message);
            throw error;
        }
    }

    async fetchHoldersData() {
        try {
            const response = await fetch(`${this.baseUrl}/holders/${this.tokenAddress}`);

            if (!response.ok) {
                throw new Error(`Error fetching holders data: ${response.status}`);
            }

            const data = await response.json();

            // Debug: Mostrar estructura de la respuesta de holders
            //console.log('🔍 Estructura de holdersData:', typeof data);
            //console.log('📋 Propiedades disponibles:', Object.keys(data));

            return data;
        } catch (error) {
            console.error('Error en fetchHoldersData:', error.message);
            throw error;
        }
    }

    validateTopHoldersPercentage(poolData) {
        //console.log('🔍 Validando datos del pool...');

        // Manejar diferentes estructuras de respuesta
        let pools = [];

        if (Array.isArray(poolData)) {
            pools = poolData;
        } else if (poolData.pools && Array.isArray(poolData.pools)) {
            pools = poolData.pools;
        } else if (poolData.data && Array.isArray(poolData.data)) {
            pools = poolData.data;
        } else {
            //console.log('📊 Datos del pool:', JSON.stringify(poolData, null, 2));
            //console.log('✅ Pool data obtenida (estructura no es array)');
            return true; // Continuar con el flujo
        }

        if (pools.length === 0) {
            //console.log('⚠️ No se encontraron pools, pero continuando...');
            return true;
        }

        // Buscar información del token en los pools
        const tokenPool = pools.find(pool =>
            pool.assetIds?.includes(this.tokenAddress) ||
            pool.tokenA === this.tokenAddress ||
            pool.tokenB === this.tokenAddress ||
            pool.address === this.tokenAddress
        );

        if (tokenPool) {
            //console.log('✅ Token encontrado en pool:', tokenPool.address || 'Pool identificado');
            // console.log('📊 Pool info:', {
            //     address: tokenPool.address,
            //     tvl: tokenPool.tvl,
            //     volume24h: tokenPool.volume24h
            // });
        } else {
            //console.log('✅ Pool data procesada correctamente');
        }

        return true; // Para continuar con el flujo
    }

    calculateHolderPercentages(holdersData, totalSupply) {
        const validHolders = [];

        holdersData.forEach((holder, index) => {
            const { address, amount, solBalance, tags } = holder;

            // Validar que solBalance sea mínimo 1
            if (solBalance < 1) {
                //console.log(`❌ Holder ${address} excluido: solBalance ${solBalance} < 1`);
                return;
            }

            // Calcular porcentaje
            const percentage = (amount / totalSupply) * 100;

            let isPool = false;

            if(Array.isArray(tags)) {
                isPool = tags[0].id === 'Pool';
            }

            const holderInfo = {
                address,
                amount,
                solBalance,
                isPool: isPool,
                percentage: percentage.toFixed(6)
            };

            validHolders.push(holderInfo);
            this.holders.set(address, holderInfo);

            //console.log(`💰 Holder ${index + 1}:`);
            //console.log(`   Address: ${address}`);
            //console.log(`   Balance: ${amount.toLocaleString()}`);
            //console.log(`   SOL Balance: ${solBalance}`);
            //console.log(`   Porcentaje: ${percentage.toFixed(6)}%`);
            //console.log(`   IsPool: ${isPool}`)
            //console.log('---');
        });

        return validHolders;
    }

    printSummary(validHolders, totalSupply) {
        //console.log('\n🎯 RESUMEN FINAL:');
        //console.log('='.repeat(50));
        //console.log(`📈 Total Supply: ${totalSupply.toLocaleString()}`);
        //console.log(`👥 Holders válidos: ${validHolders.length}`);
        //console.log(`💾 Holders almacenados en estructura: ${this.holders.size}`);

        // Top 5 holders por porcentaje
        const topHolders = validHolders
            .sort((a, b) => parseFloat(b.percentage) - parseFloat(a.percentage))
            .slice(0, 5);

        //console.log('\n🏆 TOP 5 HOLDERS:');
        topHolders.forEach((holder, index) => {
            //console.log(`${index + 1}. ${holder.address.slice(0, 6)}...${holder.address.slice(-4)} - ${holder.percentage}%`);
        });

        // Estadísticas adicionales
        const totalPercentageTracked = validHolders.reduce((sum, holder) =>
            sum + parseFloat(holder.percentage), 0
        );

        //console.log(`\n📊 Porcentaje total rastreado: ${totalPercentageTracked.toFixed(6)}%`);
    }

    async analyze() {
        try {
            //console.log('🚀 Iniciando análisis de token Jupiter...\n');

            // Paso 1: Obtener datos del pool
            //console.log('📡 Obteniendo datos del pool...');
            const poolData = await this.fetchPoolData();

            // Paso 2: Validar porcentaje de top 10 (10-25%)
            //console.log('🔍 Validando criterios del pool...');
            const isValidPool = this.validateTopHoldersPercentage(poolData);

            if (!isValidPool) {
                throw new Error('El token no cumple con los criterios de validación');
            }

            // Paso 3: Obtener datos de holders
            //console.log('👥 Obteniendo datos de holders...');
            const holdersData = await this.fetchHoldersData();

            // Manejar diferentes estructuras de respuesta para holders
            let holders = [];
            let totalSupply = 0;

            if (Array.isArray(holdersData)) {
                holders = holdersData;
                totalSupply = 1000000000; // Valor por defecto si no está disponible
            } else if (holdersData.holders && Array.isArray(holdersData.holders)) {
                holders = holdersData.holders;
                totalSupply = holdersData.totalSupply || holdersData.supply || 1000000000;
            } else if (holdersData.data && Array.isArray(holdersData.data)) {
                holders = holdersData.data;
                totalSupply = holdersData.totalSupply || holdersData.supply || 1000000000;
            } else {
                //console.log('📊 Estructura de holders no reconocida:', JSON.stringify(holdersData, null, 2));
                throw new Error('Formato de datos de holders inválido');
            }

            if (holders.length === 0) {
                throw new Error('No se encontraron holders');
            }

            //console.log(`\n💎 Total Supply: ${totalSupply.toLocaleString()}`);
            //console.log(`📊 Procesando ${holders.length} holders...\n`);

            // Paso 4: Calcular porcentajes y filtrar por solBalance
            const validHolders = this.calculateHolderPercentages(holders, totalSupply);

            // Paso 5: Mostrar resumen
            this.printSummary(validHolders, totalSupply);

            return {
                success: true,
                validHolders,
                holdersMap: this.holders,
                totalSupply
            };

        } catch (error) {
            console.error('❌ Error en el análisis:', error.message);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Método para acceder a la estructura de datos de holders
    getHolders() {
        return this.holders;
    }

    getHoldersWallet(){
        return Array.from(this.holders.values()).map(holder => holder.address);
    }

    getWhiteList() {
        return Array.from(this.holders.values())
            .filter(holder => holder.isPool === true)
            .map(holder => holder.address);
    }

    // Método para buscar un holder específico
    getHolder(address) {
        return this.holders.get(address);
    }
}

// Función principal para ejecutar el análisis
async function main(token) {
    const analyzer = new JupiterTokenAnalyzer(token);
    const result = await analyzer.analyze();

    if (result.success) {
        //console.log('\n✅ Análisis completado exitosamente!');

        // Ejemplo de cómo acceder a la estructura de datos
        //console.log('\n🗃️  Estructura de datos disponible:');
        //console.log('- analyzer.getHolders() // Map con todos los holders');
        //console.log('- analyzer.getHolder(address) // Obtener holder específico');

        //console.log(analyzer.getHoldersWallet());
        //console.log(analyzer.getWhiteList());

        const transactions = await leerYProcesarJSON(`./bubble-map/data/${analyzer.tokenAddress}.json`);

        const createCluster = new CreateCluster(transactions, new Set(analyzer.getWhiteList()).add("FLiPgGTXtBtEJoytikaywvWgbz5a56DdHKZU72HSYMFF").add("8JXJT9F8pVs3hEExjZVoCivJMSv2cpEWxSQwVbqwjeW5"), new Set(analyzer.getHoldersWallet()));

        const connections = createCluster.buildBidirectionalRelationMap();


        for (const wallet in connections) {

            const holder = analyzer.getHolder(wallet);

            if (typeof holder !== "undefined") {
                console.log(`La wallet con ${holder.address} tiene un porcentaje de ${holder.percentage}`);
                let percentage = parseFloat(holder.percentage);
                for (let i = 0; i < connections[wallet].length; i++) {
                    //console.log(`  Array ${connections[wallet][i]}:`);

                    const subHolder = analyzer.getHolder(connections[wallet][i]);

                    if (typeof subHolder !== "undefined" && holder.address !== subHolder.address) {
                        console.log(`La wallet con ${holder.address} se le suma in cluster ${subHolder.address} con ${parseFloat(subHolder.percentage)}`);
                        percentage = parseFloat(percentage) + parseFloat(subHolder.percentage);
                    }

                    // for (let j = 0; j < connections[wallet][i].length; j++) {
                    //      console.log(`    Elemento [${i}][${j}]: ${connections[wallet][i][j]}`);
                    // }
                }

                console.log(`La wallet con ${holder.address} tiene un porcentaje de ${holder.percentage} y un cluster de ${percentage}`);
            }
        }
    }
}

const token = process.argv[2];

// Ejecutar si es el archivo principal
if (import.meta.url === `file://${process.argv[1]}`) {
    main(token);
}

export default Evaluator;