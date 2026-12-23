import { describe, it, expect } from "vitest";
import { mapLinks, mapsQuery } from "./maps.js";

describe("mapsQuery", () => {
  it("joins address and city", () => {
    expect(mapsQuery("123 Main St", "San Francisco")).toBe("123 Main St, San Francisco");
  });

  it("uses only the available field", () => {
    expect(mapsQuery("123 Main St", null)).toBe("123 Main St");
    expect(mapsQuery(null, "Oakland")).toBe("Oakland");
    expect(mapsQuery("  ", "Oakland")).toBe("Oakland");
  });

  it("returns null when both are missing", () => {
    expect(mapsQuery(null, null)).toBeNull();
    expect(mapsQuery("", "")).toBeNull();
  });
});

describe("mapLinks", () => {
  it("builds encoded Apple and Google Maps URLs", () => {
    const links = mapLinks("123 Main & 2nd St", "San Francisco");
    expect(links).not.toBeNull();
    expect(links!.apple).toBe(
      "https://maps.apple.com/?q=123%20Main%20%26%202nd%20St%2C%20San%20Francisco",
    );
    expect(links!.google).toBe(
      "https://www.google.com/maps/search/?api=1&query=123%20Main%20%26%202nd%20St%2C%20San%20Francisco",
    );
  });

  it("returns null when no location exists", () => {
    expect(mapLinks(null, null)).toBeNull();
  });
});
