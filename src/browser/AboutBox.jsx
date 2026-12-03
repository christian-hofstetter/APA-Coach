import React, { useRef } from "react";
import { ui } from "../strings/de.js";

// „Über APA Coach“: license and upstream credit, as GPL-3.0 requires for this fork.
export function AboutBox({ version }) {
  const dialogRef = useRef(null);
  const text = ui.about;

  return (
    <>
      <button className="about-button" type="button" onClick={() => dialogRef.current?.showModal()}>
        {text.button}
      </button>
      <dialog ref={dialogRef} className="about-dialog" aria-labelledby="about-title">
        <h2 id="about-title">{text.title}</h2>
        <p>{text.version(version)}</p>
        <p>{text.license}</p>
        <p>
          {text.upstreamCredit}
          <br />
          <span className="about-url">{text.upstreamUrl}</span>
        </p>
        <p>
          {text.sourceLabel}
          <br />
          <span className="about-url">{text.sourceUrl}</span>
        </p>
        <form method="dialog">
          <button className="fix-toggle" type="submit">{text.close}</button>
        </form>
      </dialog>
    </>
  );
}
