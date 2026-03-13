module.exports = {
  calculateScore: (mouse, reading, scroll, face) => {
    // Demo logic for confusion score
    return 0.35 * (mouse || 0) + 0.25 * (reading || 0) + 0.2 * (scroll || 0) + 0.2 * (face || 0);
  }
};
