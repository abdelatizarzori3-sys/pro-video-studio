import { describe, expect, it } from "vitest";
import { cuesToWords, parseSubtitles, wordsToSrt } from "./subtitles";

describe("subtitle utilities", () => {
  it("parses SRT cues with comma timestamps", () => {
    const cues = parseSubtitles("1\n00:00:01,000 --> 00:00:03,000\nHello world\n");
    expect(cues).toHaveLength(1);
    expect(cues[0]?.start).toBe(1);
    expect(cues[0]?.end).toBe(3);
  });

  it("parses WebVTT timestamps and ignores cue identifiers", () => {
    const cues = parseSubtitles("WEBVTT\n\nintro\n00:00:02.000 --> 00:00:04.500\nA new scene\n");
    expect(cues).toHaveLength(1);
    expect(cues[0]?.end).toBe(4.5);
  });

  it("splits cues into ordered approximate word timings", () => {
    const words = cuesToWords([{ id: "a", start: 2, end: 4, text: "one two" }]);
    expect(words.map(word => word.text)).toEqual(["one", "two"]);
    expect(words[0]?.start).toBe(2);
    expect(words[1]?.end).toBe(4);
  });

  it("exports editable word cues as valid SRT", () => {
    const output = wordsToSrt([{ id: "a", start: 0, end: 1.25, text: "Hello" }]);
    expect(output).toContain("00:00:00,000 --> 00:00:01,250");
    expect(output).toContain("Hello");
  });
});
