import { describe, expect, it } from "vitest";
import { bookmarklet } from "./bookmarklet";
import { parseShare } from "./share";

/** Runs the bookmarklet against a fake page and returns the address it opened. */
function run(selection: string, title: string, href: string): string {
  const js = bookmarklet("https://app.esim.fi/");
  expect(js.startsWith("javascript:")).toBe(true);
  let opened = "";
  const code = decodeURI(js.slice("javascript:".length));
  new Function("getSelection", "document", "location", "window", code)(
    () => selection,
    { title },
    { href },
    { open: (u: string) => (opened = u) },
  );
  return opened;
}

describe("bookmarklet", () => {
  it("opens the app with the page's title and address, as the share menu does", () => {
    const url = run(
      "",
      "Full Stack Developer - Esimerkki Oy - Työpaikat - Duunitori",
      "https://duunitori.fi/tyopaikat/tyo/x-123?utm_source=a",
    );
    expect(url.startsWith("https://app.esim.fi/?")).toBe(true);
    expect(parseShare(url.slice(url.indexOf("?")))).toEqual({
      url: "https://duunitori.fi/tyopaikat/tyo/x-123",
      title: "Full Stack Developer - Esimerkki Oy - Työpaikat - Duunitori",
    });
  });

  it("sends selected text as the title", () => {
    const url = run("  UX-suunnittelija\n– Esimerkki Oy ", "Ura | Esimerkki", "https://esim.fi/ura/1");
    expect(parseShare(url.slice(url.indexOf("?")))?.title).toBe("UX-suunnittelija – Esimerkki Oy");
  });
});
