// The link verdict: what one DOI or URL lookup means for the student.
//
// Pure, so `cargo test` covers it with synthetic outcomes and no network.
// Only called once the network is known to work: offline, `verify_links`
// returns every link as unverifiable before any lookup.

use serde::Serialize;

/// What happened when the app asked for a DOI (at Crossref) or a URL.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LookupOutcome {
    /// The server answered with this HTTP status (after following redirects).
    Status(u16),
    /// The domain does not exist: its name could not be resolved.
    DomainNotFound,
    /// The request ran past its own timeout or the overall deadline.
    TimedOut,
    /// Any other failure: refused connection, TLS error, too many redirects …
    OtherFailure,
}

/// What the doi.org handle API says about a DOI that Crossref does not know.
/// Crossref is one of several DOI registration agencies (DataCite, mEDRA …),
/// so only the handle system can say a DOI does not exist.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HandleOutcome {
    /// The DOI is registered (with any agency).
    Found,
    /// „Handle not found“: no agency has registered this DOI.
    NotFound,
    /// No clear answer: error, timeout, unexpected response.
    Unknown,
}

/// The verdict the interface shows. Only `Dead` becomes a Finding.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum LinkVerdict {
    Ok,
    Dead,
    /// „konnte nicht geprüft werden“: blocked, rate-limited, timed out or offline.
    Unverifiable,
}

/// Maps a URL lookup outcome to its verdict.
pub fn link_verdict(outcome: LookupOutcome) -> LinkVerdict {
    match outcome {
        LookupOutcome::Status(status) if (200..400).contains(&status) => LinkVerdict::Ok,
        LookupOutcome::Status(404) | LookupOutcome::Status(410) => LinkVerdict::Dead,
        LookupOutcome::Status(_) => LinkVerdict::Unverifiable,
        LookupOutcome::DomainNotFound => LinkVerdict::Dead,
        LookupOutcome::TimedOut | LookupOutcome::OtherFailure => LinkVerdict::Unverifiable,
    }
}

/// Maps a DOI lookup to its verdict. `handle` is only asked for when Crossref
/// does not know the DOI; a DOI is dead only if the handle API doesn't know it either.
pub fn doi_verdict(crossref: LookupOutcome, handle: HandleOutcome) -> LinkVerdict {
    match crossref {
        LookupOutcome::Status(status) if (200..400).contains(&status) => LinkVerdict::Ok,
        LookupOutcome::Status(404) | LookupOutcome::Status(410) => match handle {
            HandleOutcome::Found => LinkVerdict::Ok,
            HandleOutcome::NotFound => LinkVerdict::Dead,
            HandleOutcome::Unknown => LinkVerdict::Unverifiable,
        },
        _ => LinkVerdict::Unverifiable,
    }
}

/// Reads a doi.org handle API answer: its HTTP status and the `responseCode`
/// in its JSON body (1 = found, 100 = handle not found, 200 = found but no
/// values).
pub fn handle_outcome(status: u16, response_code: Option<i64>) -> HandleOutcome {
    match (status, response_code) {
        (200, Some(1)) | (200, Some(200)) => HandleOutcome::Found,
        (404, Some(100)) => HandleOutcome::NotFound,
        _ => HandleOutcome::Unknown,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use HandleOutcome::{Found, NotFound, Unknown};
    use LinkVerdict::*;
    use LookupOutcome::*;

    #[test]
    fn success_and_redirect_statuses_are_ok() {
        for status in [200, 204, 301, 302, 303, 307, 308] {
            assert_eq!(link_verdict(Status(status)), Ok, "status {status}");
        }
    }

    #[test]
    fn not_found_and_gone_are_dead() {
        assert_eq!(link_verdict(Status(404)), Dead);
        assert_eq!(link_verdict(Status(410)), Dead);
    }

    #[test]
    fn a_missing_domain_is_dead() {
        assert_eq!(link_verdict(DomainNotFound), Dead);
    }

    #[test]
    fn blocks_and_server_errors_could_not_be_verified() {
        for status in [401, 403, 405, 429, 451, 500, 502, 503] {
            assert_eq!(link_verdict(Status(status)), Unverifiable, "status {status}");
        }
    }

    #[test]
    fn timeouts_and_other_failures_could_not_be_verified() {
        assert_eq!(link_verdict(TimedOut), Unverifiable);
        assert_eq!(link_verdict(OtherFailure), Unverifiable);
    }

    #[test]
    fn a_doi_crossref_knows_is_ok() {
        assert_eq!(doi_verdict(Status(200), Unknown), Ok);
    }

    #[test]
    fn a_doi_unknown_to_crossref_but_registered_elsewhere_is_ok() {
        assert_eq!(doi_verdict(Status(404), Found), Ok);
    }

    #[test]
    fn a_doi_is_dead_only_when_the_handle_is_not_found() {
        assert_eq!(doi_verdict(Status(404), NotFound), Dead);
        assert_eq!(doi_verdict(Status(410), NotFound), Dead);
    }

    #[test]
    fn a_crossref_404_alone_could_not_be_verified() {
        assert_eq!(doi_verdict(Status(404), Unknown), Unverifiable);
    }

    #[test]
    fn crossref_failures_could_not_be_verified() {
        for outcome in [Status(429), Status(500), TimedOut, OtherFailure, DomainNotFound] {
            assert_eq!(doi_verdict(outcome, NotFound), Unverifiable, "{outcome:?}");
        }
    }

    #[test]
    fn handle_api_answers() {
        assert_eq!(handle_outcome(200, Some(1)), Found);
        assert_eq!(handle_outcome(200, Some(200)), Found);
        assert_eq!(handle_outcome(404, Some(100)), NotFound);
        assert_eq!(handle_outcome(404, None), Unknown);
        assert_eq!(handle_outcome(500, Some(2)), Unknown);
        assert_eq!(handle_outcome(429, None), Unknown);
    }

    #[test]
    fn verdicts_serialize_lowercase() {
        assert_eq!(serde_json::to_string(&Ok).unwrap(), "\"ok\"");
        assert_eq!(serde_json::to_string(&Dead).unwrap(), "\"dead\"");
        assert_eq!(serde_json::to_string(&Unverifiable).unwrap(), "\"unverifiable\"");
    }
}
