function isNumberIn(value, min, max) {
  return typeof value === "number" && value >= min && value <= max;
}

module.exports = { isNumberIn };
