// Підрахунок і відображення статистики
const Stats = {
    // PnL позиції тільки по закриттях після lastResetDate (якщо вона є)
    calcPnL(position, lastResetDate) {
        const lastResetTime = lastResetDate ? lastResetDate.getTime() : null;

        return position.closes.reduce((sum, c) => {
            // якщо задана дата ресета – ігноруємо закриття, які були ДО чи в момент ресета
            if (lastResetTime) {
                const closeTime = c.date ? new Date(c.date).getTime() : null;
                if (!closeTime || closeTime <= lastResetTime) {
                    return sum;
                }
            }

            const comm = typeof c.commission === 'number' ? c.commission : 0;
            return sum + ((c.price - position.entry) * c.qty - comm);
        }, 0);
    },

    update(positions, resets) {
        const totalPositions = positions.length;

        const openTradesCount = positions.filter(
            p => Math.abs(p.openQty) >= 1e-9
        ).length;

        // останній ресет (найновіший)
        let lastResetDate = null;
        if (resets && resets.length > 0) {
            lastResetDate = new Date(resets[0].date);
        }

        // PnL рахуємо тільки з урахуванням lastResetDate
        const totalPnL = positions.reduce(
            (sum, p) => sum + this.calcPnL(p, lastResetDate),
            0
        );

        document.getElementById('stat-total').textContent = totalPositions;
        document.getElementById('stat-open').textContent = openTradesCount;

        const pnlEl = document.getElementById('stat-pnl');
        pnlEl.textContent = `${totalPnL >= 0 ? '+' : ''}$${totalPnL.toFixed(2)}`;
        pnlEl.className = 'value ' + (totalPnL >= 0 ? 'green' : 'red');
    }
};
