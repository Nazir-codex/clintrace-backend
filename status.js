// Mirrors getStatus() on the frontend, so the API and UI never disagree
// about what counts as Flagged / Monitor / Stable.

function getStatus(condition, latestValue) {
  const value = Number(latestValue);
  const isCritical =
    condition.direction === "high"
      ? value >= Number(condition.critical_threshold)
      : value <= Number(condition.critical_threshold);

  const inRange =
    value >= Number(condition.range_low) && value <= Number(condition.range_high);

  if (isCritical) return { label: "Flagged", tone: "critical" };
  if (!inRange) return { label: "Monitor", tone: "watch" };
  return { label: "Stable", tone: "stable" };
}

module.exports = { getStatus };
