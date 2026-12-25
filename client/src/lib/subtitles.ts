export type SubtitleCue = { id: string; start: number; end: number; text: string };
export type WordCue = { id: string; start: number; end: number; text: string };

const parseTimestamp = (value: string): number => {
  const normalized = value.trim().replace(",", ".");
  const match = normalized.match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})\.(\d{1,3})$/);
  if (!match) return Number.NaN;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const millis = Number((match[4] ?? "0").padEnd(3, "0"));
  return hours * 3600 + minutes * 60 + seconds + millis / 1000;
};

export function parseSubtitles(source: string): SubtitleCue[] {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r/g, "").trim();
  if (!normalized) return [];
  const blocks = normalized.replace(/^WEBVTT[^\n]*\n/i, "").split(/\n{2,}/);
  const cues: SubtitleCue[] = [];
  for (const block of blocks) {
    const lines = block.split("\n").map(line => line.trim()).filter(Boolean);
    const timingIndex = lines.findIndex(line => line.includes("-->"));
    if (timingIndex < 0) continue;
    const [left, rightRaw] = lines[timingIndex]!.split("-->");
    const right = rightRaw?.trim().split(/\s+/)[0] ?? "";
    const start = parseTimestamp(left ?? "");
    const end = parseTimestamp(right);
    const text = lines.slice(timingIndex + 1).join("\n").replace(/<[^>]*>/g, "").trim();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || !text) continue;
    cues.push({ id: `cue-${cues.length + 1}`, start, end, text });
  }
  return cues.sort((a, b) => a.start - b.start);
}

export function cuesToWords(cues: SubtitleCue[]): WordCue[] {
  const words: WordCue[] = [];
  for (const cue of cues) {
    const tokens = cue.text.trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) continue;
    const weights = tokens.map(token => Math.max(1, [...token].length));
    const totalWeight = weights.reduce((sum, value) => sum + value, 0);
    let elapsed = 0;
    tokens.forEach((token, index) => {
      const start = cue.start + (cue.end - cue.start) * elapsed / totalWeight;
      elapsed += weights[index]!;
      const end = cue.start + (cue.end - cue.start) * elapsed / totalWeight;
      words.push({ id: `word-${words.length + 1}`, start, end, text: token });
    });
  }
  return words;
}

export function wordsToSrt(words: WordCue[]): string {
  return words.map((word, index) => {
    const stamp = (seconds: number) => {
      const ms = Math.max(0, Math.round(seconds * 1000));
      const hh = Math.floor(ms / 3600000);
      const mm = Math.floor((ms % 3600000) / 60000);
      const ss = Math.floor((ms % 60000) / 1000);
      const mmm = ms % 1000;
      return `${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}:${String(ss).padStart(2,"0")},${String(mmm).padStart(3,"0")}`;
    };
    return `${index + 1}\n${stamp(word.start)} --> ${stamp(word.end)}\n${word.text}\n`;
  }).join("\n");
}
