export class CreateCluster {
    constructor(transactions, whitelist = new Set(), targetList = null) {
        this.transactions = transactions;
        this.whitelist = whitelist;
        this.targetList = targetList;
    }

   buildBidirectionalRelationMap() {
        const relationMap = {};

        for (const tx of this.transactions) {
            const from = tx.from_address;
            const to = tx.to_address;

            // Ignorar si alguna está en whitelist
            if (this.whitelist.has(from) || this.whitelist.has(to)) continue;

            // Si hay targetList, y ni 'from' ni 'to' están en ella, ignorar
            if (this.targetList && !this.targetList.has(from) && !this.targetList.has(to)) continue;

            // Inicializar si no existe
            if (!relationMap[from]) relationMap[from] = new Set();
            if (!relationMap[to]) relationMap[to] = new Set();

            // Relación bidireccional
            relationMap[from].add(to);
            relationMap[to].add(from);
        }

        // Convertir Sets a arrays planos
        const result = {};
        for (const addr in relationMap) {
            result[addr] = Array.from(relationMap[addr]);
        }

        return result;
    }
}