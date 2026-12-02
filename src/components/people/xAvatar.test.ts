import { describe, expect, it } from "vitest";
import { normalizeXHandle, xAvatarUrl, xHandleFromPostUrl, xProfileUrl } from "./xAvatar";

describe("x handle helpers", () => {
  it("builds avatar and profile URLs", () => {
    expect(xAvatarUrl("AlexFinn")).toBe("https://unavatar.io/x/AlexFinn?fallback=false");
    expect(xProfileUrl("AlexFinn")).toBe("https://x.com/AlexFinn");
  });
  it("normalizes user input", () => {
    expect(normalizeXHandle("@karpathy")).toBe("karpathy");
    expect(normalizeXHandle("https://x.com/AlexFinn/status/1")).toBe("AlexFinn");
    expect(normalizeXHandle(" levelsio ")).toBe("levelsio");
    expect(normalizeXHandle("not a handle")).toBeUndefined();
    expect(normalizeXHandle("")).toBeUndefined();
  });
  it("reads the handle from a post URL", () => {
    expect(xHandleFromPostUrl("https://x.com/theo/status/123")).toBe("theo");
    expect(xHandleFromPostUrl("https://example.com/theo")).toBeUndefined();
  });
});
