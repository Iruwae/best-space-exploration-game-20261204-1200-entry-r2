// The discovery log: the expedition's memory. Every find is a named
// entry with one line, newest first, and the panel shows the latest five.

export function newLog() {
  return { entries: [] };
}

// Add a discovery to the log. Returns the entry that was added.
export function logDiscovery(log, title, text) {
  const entry = { title, text, time: Date.now() };
  log.entries.unshift(entry);
  return entry;
}

// Add a plain note (a scan result, a warning) to the log.
export function logNote(log, title, text) {
  return logDiscovery(log, title, text);
}

// The entries the panel shows: the five most recent, newest on top,
// so the latest find is always the first line the eye lands on.
export function visibleEntries(log) {
  return log.entries.slice(0, 5);
}

// How many discoveries the expedition has logged so far.
export function discoveryCount(log) {
  return log.entries.length;
}

// The log's opening lines, written before the ship leaves the inner edge.
export function seedLog(log) {
  logDiscovery(log, 'Pyrrhos surveyed',
    'Scorched plains, flare-glassed canyons. First world charted.');
  logDiscovery(log, 'Kargath cache found',
    'Buried fuel cache, still sealed. Range extended.');
  logDiscovery(log, 'Ondarion rings mapped',
    'A banded giant with a ring gap — something drifts in it.');
  return log;
}
