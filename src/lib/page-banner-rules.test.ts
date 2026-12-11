import { describe, expect, it } from "vitest";
import { bannerToShow, EMPTY_BANNER, audioDisplayName, isAudioFile, normalizeBanner, parseBannerAudios, validateBanner } from "./page-banner-rules";

const mp3 = (n: number) => ({ name: `song ${n}`, url: `https://x.test/${n}.mp3` });

describe("page banner rules", () => {
  it("allows text up to 500 characters and refuses 501", () => {
    expect(validateBanner({ ...EMPTY_BANNER, text: "က".repeat(500) })).toBeNull();
    expect(validateBanner({ ...EMPTY_BANNER, text: "က".repeat(501) })).not.toBeNull();
  });

  it("allows at most 5 MP3 files", () => {
    expect(validateBanner({ ...EMPTY_BANNER, audios: [1, 2, 3, 4, 5].map(mp3) })).toBeNull();
    expect(validateBanner({ ...EMPTY_BANNER, audios: [1, 2, 3, 4, 5, 6].map(mp3) })).not.toBeNull();
    expect(parseBannerAudios([1, 2, 3, 4, 5, 6, 7].map(mp3))).toHaveLength(5);
  });

  it("drops stored entries without a web link", () => {
    expect(parseBannerAudios([{ name: "a", url: "javascript:x" }, { url: 3 }, mp3(1)])).toEqual([mp3(1)]);
  });

  it("hides the bar when Admin turned it off or left it empty", () => {
    expect(bannerToShow({ ...EMPTY_BANNER, text: "hi", is_visible: false })).toBeNull();
    expect(bannerToShow(EMPTY_BANNER)).toBeNull();
    expect(bannerToShow({ ...EMPTY_BANNER, audios: [mp3(1)] })).not.toBeNull();
  });

  it("only scrolling or plain styles", () => {
    expect(normalizeBanner({ style: "plain" }).style).toBe("plain");
    expect(normalizeBanner({ style: "blink" }).style).toBe("marquee");
  });

  it("accepts MP3 and other sound files, even when the phone gives no file type", () => {
    expect(isAudioFile({ name: "a.MP3", type: "" })).toBe(true);
    expect(isAudioFile({ name: "song", type: "audio/x-mpeg" })).toBe(true);
    expect(isAudioFile({ name: "a.wav", type: "audio/wav" })).toBe(true);
    expect(isAudioFile({ name: "voice.m4a", type: "application/octet-stream" })).toBe(true);
    expect(isAudioFile({ name: "photo.jpg", type: "image/jpeg" })).toBe(false);
    expect(audioDisplayName("ရထား.mp3")).toBe("ရထား");
  });
});
