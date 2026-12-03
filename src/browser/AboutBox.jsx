import React, { useRef } from "react";

const UPSTREAM_URL = "https://github.com/PatrickFrankAIU/APA-Coach";
const FORK_URL = "https://github.com/christian-hofstetter/APA-Coach";

// „Über APA Coach“: license and upstream credit, as GPL-3.0 requires for this fork.
// URLs are shown as text because the desktop window does not open external links.
export function AboutBox({ version }) {
  const dialogRef = useRef(null);

  return (
    <>
      <button className="about-button" type="button" onClick={() => dialogRef.current?.showModal()}>
        Über APA Coach
      </button>
      <dialog ref={dialogRef} className="about-dialog" aria-labelledby="about-title">
        <h2 id="about-title">Über APA Coach</h2>
        <p>Version {version}</p>
        <p>
          Lizenz: GNU General Public License, Version 3 (GPL-3.0). Sie dürfen dieses Programm
          nutzen, verändern und weitergeben, sofern jede weitergegebene Fassung ebenfalls unter
          der GPL-3.0 mit Quellcode veröffentlicht wird.
        </p>
        <p>
          Dieses Programm basiert auf APA Coach von Patrick Frank:
          <br />
          <span className="about-url">{UPSTREAM_URL}</span>
        </p>
        <p>
          Quellcode dieser Fassung:
          <br />
          <span className="about-url">{FORK_URL}</span>
        </p>
        <form method="dialog">
          <button className="fix-toggle" type="submit">Schließen</button>
        </form>
      </dialog>
    </>
  );
}
