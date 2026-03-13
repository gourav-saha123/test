const confusionService = require('../services/confusionService');

module.exports = {
  process: async (req, res) => {
    try {
      const { mouse, reading, scroll, face } = req.body;
      const score = confusionService.calculateScore(mouse, reading, scroll, face);
      res.json({ score });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
};
