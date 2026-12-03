// The link verdict: what one DOI or URL lookup means for the student.
//
// Pure, with no dependencies, so `cargo test` covers it with synthetic
// outcomes and no network.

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

/// The verdict the interface shows. Only `Dead` becomes a Finding.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LinkVerdict {
    Ok,
    Dead,
    /// „konnte nicht geprüft werden“: blocked, rate-limited, timed out or offline.
    Unverifiable,
}

impl LinkVerdict {
    /// The name the webview receives.
    pub fn as_str(self) -> &'static str {
        match self {
            LinkVerdict::Ok => "ok",
            LinkVerdict::Dead => "dead",
            LinkVerdict::Unverifiable => "unverifiable",
        }
    }
}

/// Maps a lookup outcome to its verdict.
///
/// `online` is whether the network itself works. Offline, every name lookup
/// fails, so a missing domain says nothing about the link.
pub fn link_verdict(outcome: LookupOutcome, online: bool) -> LinkVerdict {
    match outcome {
        LookupOutcome::Status(status) if (200..400).contains(&status) => LinkVerdict::Ok,
        LookupOutcome::Status(404) | LookupOutcome::Status(410) => LinkVerdict::Dead,
        LookupOutcome::Status(_) => LinkVerdict::Unverifiable,
        LookupOutcome::DomainNotFound if online => LinkVerdict::Dead,
        LookupOutcome::DomainNotFound | LookupOutcome::TimedOut | LookupOutcome::OtherFailure => {
            LinkVerdict::Unverifiable
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use LinkVerdict::*;
    use LookupOutcome::*;

    #[test]
    fn success_and_redirect_statuses_are_ok() {
        for status in [200, 204, 301, 302, 303, 307, 308] {
            assert_eq!(link_verdict(Status(status), true), Ok, "status {status}");
        }
    }

    #[test]
    fn not_found_and_gone_are_dead() {
        assert_eq!(link_verdict(Status(404), true), Dead);
        assert_eq!(link_verdict(Status(410), true), Dead);
    }

    #[test]
    fn a_missing_domain_is_dead() {
        assert_eq!(link_verdict(DomainNotFound, true), Dead);
    }

    #[test]
    fn blocks_and_server_errors_could_not_be_verified() {
        for status in [401, 403, 405, 429, 451, 500, 502, 503] {
            assert_eq!(link_verdict(Status(status), true), Unverifiable, "status {status}");
        }
    }

    #[test]
    fn timeouts_and_other_failures_could_not_be_verified() {
        assert_eq!(link_verdict(TimedOut, true), Unverifiable);
        assert_eq!(link_verdict(OtherFailure, true), Unverifiable);
    }

    #[test]
    fn offline_nothing_is_dead() {
        assert_eq!(link_verdict(DomainNotFound, false), Unverifiable);
        assert_eq!(link_verdict(TimedOut, false), Unverifiable);
        assert_eq!(link_verdict(OtherFailure, false), Unverifiable);
    }
}
