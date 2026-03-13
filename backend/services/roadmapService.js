const aiService = require('./aiService');
const Roadmap = require('../models/Roadmap');

module.exports = {
  createRoadmap: async (topic, userId) => {
    const chapters = await aiService.generateRoadmap(topic);
    const roadmap = new Roadmap({ topic, chapters, createdBy: userId });
    return await roadmap.save();
  }
};
