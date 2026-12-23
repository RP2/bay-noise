// @vitest-environment happy-dom
import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/preact";
import { Footer } from "./footer.js";

afterEach(cleanup);

describe("Footer", () => {
  it("links to the static venue, artist, and city hubs", () => {
    const { container } = render(<Footer />);
    expect(container.querySelector('a[href="/venue/"]')).not.toBeNull();
    expect(container.querySelector('a[href="/artist/"]')).not.toBeNull();
    expect(container.querySelector('a[href="/city/"]')).not.toBeNull();
  });
});
