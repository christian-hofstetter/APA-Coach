// „Links prüfen“: looks up the DOIs (at Crossref, then at the doi.org handle
// API if Crossref does not know them) and URLs of the Reference list. The webview sends only the DOIs and URLs, never the Pasted text
// (ADR 0002). What each outcome means is decided by `link_verdict`.

use std::sync::Arc;
use std::time::Duration;

use serde::{Deserialize, Serialize};
use tokio::sync::Semaphore;
use tokio::task::JoinSet;
use tokio::time::{timeout_at, Instant};

use crate::link_verdict::{doi_verdict, handle_outcome, link_verdict, HandleOutcome, LinkVerdict, LookupOutcome};

// ADR 0002: the app names itself by the fork's URL and sends no email address.
const USER_AGENT: &str = "APA-Coach-Desktop (+https://github.com/christian-hofstetter/APA-Coach)";
const CROSSREF_HOST: &str = "api.crossref.org";
const HANDLE_API: &str = "https://doi.org/api/handles";

// Upstream's limits: at most 5 lookups at once, 8 s per Crossref request,
// 6 s per URL, and 13 s for the whole run.
const CONCURRENCY: usize = 5;
const DOI_TIMEOUT: Duration = Duration::from_secs(8);
const URL_TIMEOUT: Duration = Duration::from_secs(6);
const DEADLINE: Duration = Duration::from_secs(13);

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum LinkKind {
    Doi,
    Url,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkTarget {
    pub kind: LinkKind,
    pub value: String,
}

/// What Crossref has on file for a DOI, for comparison with the Reference entry.
#[derive(Debug, Clone, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CrossrefWork {
    pub title: String,
    pub author_family: String,
    pub year: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkResult {
    pub kind: LinkKind,
    pub value: String,
    pub verdict: LinkVerdict,
    pub crossref: Option<CrossrefWork>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkLookup {
    /// false when the network itself is unreachable: then nothing is dead.
    pub online: bool,
    pub results: Vec<LinkResult>,
}

#[tauri::command]
pub async fn verify_links(targets: Vec<LinkTarget>) -> LinkLookup {
    let online = tokio::net::lookup_host((CROSSREF_HOST, 443)).await.is_ok();
    if !online {
        let results = targets.into_iter().map(|t| unverifiable(t)).collect();
        return LinkLookup { online, results };
    }

    let client = match reqwest::Client::builder().user_agent(USER_AGENT).build() {
        Ok(client) => client,
        Err(_) => {
            let results = targets.into_iter().map(|t| unverifiable(t)).collect();
            return LinkLookup { online, results };
        }
    };

    let deadline = Instant::now() + DEADLINE;
    let permits = Arc::new(Semaphore::new(CONCURRENCY));
    let mut tasks = JoinSet::new();
    for (index, target) in targets.iter().cloned().enumerate() {
        let client = client.clone();
        let permits = permits.clone();
        tasks.spawn(async move {
            let looked_up = timeout_at(deadline, async {
                let _permit = permits.acquire().await;
                lookup(&client, &target).await
            })
            .await;
            let (verdict, crossref) = looked_up.unwrap_or((LinkVerdict::Unverifiable, None));
            (index, LinkResult { kind: target.kind, value: target.value, verdict, crossref })
        });
    }

    let mut results: Vec<Option<LinkResult>> = vec![None; targets.len()];
    while let Some(joined) = tasks.join_next().await {
        if let Ok((index, result)) = joined {
            results[index] = Some(result);
        }
    }
    let results = results
        .into_iter()
        .zip(targets)
        .map(|(result, target)| result.unwrap_or_else(|| unverifiable(target)))
        .collect();
    LinkLookup { online, results }
}

fn unverifiable(target: LinkTarget) -> LinkResult {
    LinkResult {
        kind: target.kind,
        value: target.value,
        verdict: LinkVerdict::Unverifiable,
        crossref: None,
    }
}

async fn lookup(client: &reqwest::Client, target: &LinkTarget) -> (LinkVerdict, Option<CrossrefWork>) {
    match target.kind {
        LinkKind::Doi => {
            let (outcome, crossref) = lookup_crossref(client, &target.value).await;
            // Crossref is only one DOI registration agency: before calling a DOI
            // dead, ask the handle system whether any agency registered it.
            let handle = match outcome {
                LookupOutcome::Status(404) | LookupOutcome::Status(410) => lookup_handle(client, &target.value).await,
                _ => HandleOutcome::Unknown,
            };
            (doi_verdict(outcome, handle), crossref)
        }
        LinkKind::Url => (link_verdict(lookup_url(client, &target.value).await), None),
    }
}

async fn lookup_crossref(client: &reqwest::Client, doi: &str) -> (LookupOutcome, Option<CrossrefWork>) {
    let url = format!("https://{CROSSREF_HOST}/works/{}", encode_component(doi));
    let mut response = client.get(&url).timeout(DOI_TIMEOUT).send().await;
    // Crossref's public pool rate-limits; retry once after a second.
    if matches!(&response, Ok(r) if r.status().as_u16() == 429) {
        tokio::time::sleep(Duration::from_secs(1)).await;
        response = client.get(&url).timeout(DOI_TIMEOUT).send().await;
    }
    let response = match response {
        Ok(response) => response,
        Err(error) => return (failure_outcome(&error), None),
    };
    let status = response.status().as_u16();
    if !response.status().is_success() {
        return (LookupOutcome::Status(status), None);
    }
    match response.json::<serde_json::Value>().await {
        Ok(body) => (LookupOutcome::Status(status), Some(crossref_work(&body))),
        Err(_) => (LookupOutcome::OtherFailure, None),
    }
}

async fn lookup_handle(client: &reqwest::Client, doi: &str) -> HandleOutcome {
    let url = format!("{HANDLE_API}/{}", encode_path(doi));
    let response = match client.get(&url).timeout(DOI_TIMEOUT).send().await {
        Ok(response) => response,
        Err(_) => return HandleOutcome::Unknown,
    };
    let status = response.status().as_u16();
    let response_code = match response.json::<serde_json::Value>().await {
        Ok(body) => body["responseCode"].as_i64(),
        Err(_) => None,
    };
    handle_outcome(status, response_code)
}

async fn lookup_url(client: &reqwest::Client, url: &str) -> LookupOutcome {
    // A real GET (some servers refuse HEAD). Redirects are followed; the body
    // is never read.
    match client.get(url).timeout(URL_TIMEOUT).send().await {
        Ok(response) => LookupOutcome::Status(response.status().as_u16()),
        Err(error) => failure_outcome(&error),
    }
}

fn failure_outcome(error: &reqwest::Error) -> LookupOutcome {
    if error.is_timeout() {
        return LookupOutcome::TimedOut;
    }
    // The name lookup failure sits deep in the error's source chain.
    let mut source: Option<&dyn std::error::Error> = Some(error);
    while let Some(current) = source {
        let text = current.to_string().to_lowercase();
        if text.contains("dns error") || text.contains("failed to lookup address") || text.contains("no such host") {
            return LookupOutcome::DomainNotFound;
        }
        source = current.source();
    }
    LookupOutcome::OtherFailure
}

fn crossref_work(body: &serde_json::Value) -> CrossrefWork {
    let work = &body["message"];
    let title = match &work["title"] {
        serde_json::Value::Array(titles) => titles.first().and_then(|t| t.as_str()).unwrap_or(""),
        other => other.as_str().unwrap_or(""),
    };
    let author_family = work["author"][0]["family"].as_str().unwrap_or("");
    let year = ["published-print", "published-online", "issued", "created"]
        .iter()
        .find_map(|key| work[*key]["date-parts"][0][0].as_u64())
        .map(|year| year.to_string())
        .unwrap_or_default();
    CrossrefWork { title: title.to_string(), author_family: author_family.to_string(), year }
}

// Like JavaScript's encodeURIComponent.
fn encode_component(text: &str) -> String {
    encode(text, b"-_.!~*'()")
}

// Like encode_component, but keeps "/": the handle API takes the DOI's prefix
// and suffix as path segments.
fn encode_path(text: &str) -> String {
    encode(text, b"-_.!~*'()/")
}

fn encode(text: &str, keep: &[u8]) -> String {
    let mut encoded = String::new();
    for byte in text.bytes() {
        if byte.is_ascii_alphanumeric() || keep.contains(&byte) {
            encoded.push(byte as char);
        } else {
            encoded.push_str(&format!("%{byte:02X}"));
        }
    }
    encoded
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn link_kinds_are_lowercase_on_the_wire() {
        let target: LinkTarget = serde_json::from_str(r#"{"kind":"doi","value":"10.1/x"}"#).unwrap();
        assert_eq!(target.kind, LinkKind::Doi);
        let target: LinkTarget = serde_json::from_str(r#"{"kind":"url","value":"https://a.de"}"#).unwrap();
        assert_eq!(target.kind, LinkKind::Url);
        assert!(serde_json::from_str::<LinkTarget>(r#"{"kind":"isbn","value":"x"}"#).is_err());
    }

    #[test]
    fn results_serialize_kind_and_verdict_as_strings() {
        let result = LinkResult { kind: LinkKind::Doi, value: "10.1/x".into(), verdict: LinkVerdict::Dead, crossref: None };
        assert_eq!(
            serde_json::to_string(&result).unwrap(),
            r#"{"kind":"doi","value":"10.1/x","verdict":"dead","crossref":null}"#
        );
    }

    #[test]
    fn handle_paths_keep_the_slash() {
        assert_eq!(encode_path("10.1026/2151-2604/a000400"), "10.1026/2151-2604/a000400");
        assert_eq!(encode_path("10.1002/(SICI)1097<3::AID>"), "10.1002/(SICI)1097%3C3%3A%3AAID%3E");
        assert_eq!(encode_component("10.1/x"), "10.1%2Fx");
    }
}
