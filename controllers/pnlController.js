const Position = require('../models/Position');
const PnlReset = require('../models/PnlReset');

// допоміжна функція обчислення реалізованого PnL
function calcRealizedPnL(position) {
    return position.closes.reduce((sum, c) => {
        const comm = typeof c.commission === 'number' ? c.commission : 0;
        return sum + ((c.price - position.entry) * c.qty - comm);
    }, 0);
}

// GET /api/pnl/resets
const getPnlResets = async (req, res, next) => {
    try {
        const resets = await PnlReset.find().sort({ date: -1 });
        res.json(resets);
    } catch (err) {
        next(err);
    }
};

// POST /api/pnl/reset
const createPnlReset = async (req, res, next) => {
    try {
        const positions = await Position.find();
        const totalPnL = positions.reduce((sum, p) => sum + calcRealizedPnL(p), 0);

        const reset = await PnlReset.create({
            amount: totalPnL
        });

        res.status(201).json(reset);
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getPnlResets,
    createPnlReset
};
