const REPOS_URL =
  "https://api.github.com/users/Raja0sama/repos?per_page=100&type=owner";
const TIMEOUT_MS = 6000;

// Total stars across the public repositories, or null when GitHub cannot be reached.
export async function fetchGithubStars(): Promise<number | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(REPOS_URL, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const repos: unknown = await response.json();
    if (!Array.isArray(repos)) return null;
    return repos.reduce<number>(
      (total, repo) => total + (Number(repo?.stargazers_count) || 0),
      0,
    );
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
