# The paper's text never leaves the PC

A student's paper is private, so the app sends no analytics and no telemetry. The checking itself is fully offline. The only network traffic is DOI and URL lookups, and only when the student explicitly starts them; those requests carry only the DOI or URL, never the paper's text. Crossref lookups identify the app by the fork's GitHub URL and carry no email address, which means giving up Crossref's faster "polite pool".

We removed upstream's GoatCounter analytics, PWA service worker and GitHub Pages deployment for this reason. Don't add them back.
