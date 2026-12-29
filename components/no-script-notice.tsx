const STEPS = [
  {
    device: "iPhone or iPad (Safari)",
    path: "Settings → Apps → Safari → Advanced → JavaScript",
    note: "Before iOS 18, Safari is directly in Settings.",
  },
  {
    device: "Android (Chrome)",
    path: "⋮ → Settings → Site settings → JavaScript",
  },
  {
    device: "Computer (Chrome)",
    path: "⋮ → Settings → Privacy and security → Site settings → JavaScript",
  },
];

/**
 * Tells people how to turn JavaScript on. A website can't do that for them.
 * Browsers only show what is inside `noscript` when JavaScript is off, so this
 * has to work with HTML and CSS alone.
 */
export function NoScriptNotice() {
  return (
    <noscript>
      <section
        aria-labelledby="no-script"
        className="relative z-10 border-b border-line bg-background"
      >
        <div className="page-width py-6">
          <h2 id="no-script" className="text-xl font-light tracking-tight">
            JavaScript is turned off
          </h2>
          <p className="mt-2 text-muted">
            Shelved needs it to show books, lists and animations. You can turn
            it on in the settings of your browser:
          </p>
          <dl className="mt-4 space-y-3 text-sm">
            {STEPS.map(({ device, path, note }) => (
              <div key={device}>
                <dt className="font-normal">{device}</dt>
                <dd className="text-muted">
                  {path}
                  {note && <span className="block">{note}</span>}
                </dd>
              </div>
            ))}
          </dl>
          {/* An empty address opens the same page again. */}
          <a
            href=""
            className="mt-5 inline-block py-2 font-normal underline decoration-1 underline-offset-6"
          >
            I turned it on, try again
          </a>
        </div>
      </section>
    </noscript>
  );
}
