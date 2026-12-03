// „Links prüfen“: looks up the DOIs (at Crossref) and URLs of the Reference
// list. The webview sends only the DOIs and URLs, never the Pasted text
// (ADR 0002). What each outcome means is decided by `link_verdict`.

use std::sync::Arc;
use std::time::Duration;

use serde::{Deserialize, Serialize};
use tokio::sync::Semaphore;
use tokio::task::JoinSet;
use tokio::time::{timeout_at, Instant};

use crate::link_verdict::{link_verdict, LinkVerdict, LookupOutcome};

// ADR 0002: the app names itself by the fork's URL and sends no email address.
const USER_AGENT: &str = "APA-Coach-Desktop (+https://github.com/christian-hofstetter/APA-Coach)";
const CROSSREF_HOST: &str = "api.crossref.org";

// Upstream's limits: at most 5 lookups at once, 8 s per Crossref request,
// 6 s per URL, and 13 s for the whole run.
const CONCURRENCY: usize = 5;
const DOI_TIMEOUT: Duration = Duration::from_secs(8);
const URL_TIMEOUT: Duration = Duration::from_secs(6);
const DEADLINE: Duration = Duration::from_secs(13);

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkTarget {
    /// "doi" or "url"
    pub kind: String,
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
    pub kind: String,
    pub value: String,
    /// "ok" | "dead" | "unverifiable"
    pub verdict: &'static str,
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
            let (outcome, crossref) = looked_up.unwrap_or((LookupOutcome::TimedOut, None));
            let verdict = link_verdict(outcome, true);
            (index, LinkResult { kind: target.kind, value: target.value, verdict: verdict.as_str(), crossref })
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
        verdict: LinkVerdict::Unverifiable.as_str(),
        crossref: None,
    }
}

async fn lookup(client: &reqwest::Client, target: &LinkTarget) -> (LookupOutcome, Option<CrossrefWork>) {
    if target.kind == "doi" {
        lookup_doi(client, &target.value).await
    } else {
        (lookup_url(client, &target.value).await, None)
    }
}

async fn lookup_doi(client: &reqwest::Client, doi: &str) -> (LookupOutcome, Option<CrossrefWork>) {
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
    let mut encoded = String::new();
    for byte in text.bytes() {
        if byte.is_ascii_alphanumeric() || b"-_.!~*'()".contains(&byte) {
            encoded.push(byte as char);
        } else {
            encoded.push_str(&format!("%{byte:02X}"));
        }
    }
    encoded
}
