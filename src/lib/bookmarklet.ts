// Computer: a bookmarklet does what the Android share menu does. Pressed on a job ad page, it opens the app as
// /?title=…&url=… (the share target's parameters, read by `parseShare`), so the add dialog opens prefilled.
// Text selected on the page is sent as the title instead of the page's own title.

/** The bookmarklet's address for an app at `appUrl` (its own origin and base, never written in the repo). */
export function bookmarklet(appUrl: string): string {
  const code =
    "(()=>{const s=String(getSelection()).trim().replace(/\\s+/g,' '),t=(s||document.title).slice(0,300);" +
    `window.open(${JSON.stringify(appUrl)}+'?'+new URLSearchParams({title:t,url:location.href}),'_blank')})()`;
  return "javascript:" + encodeURI(code);
}
