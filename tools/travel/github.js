// Saves all changed files to the repository in one commit.
const API = "https://api.github.com/repos/davidbmjn/davidbmjn.github.io";
export async function commit(token, files, removed, expected) {
  const call = async (path, method = "GET", body) => {
    const r = await fetch(API + path, { method, cache: "no-store", headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" }, body: body && JSON.stringify(body) });
    if (!r.ok) { const e = new Error(`GitHub answered ${r.status}`); e.status = r.status; throw e; }
    return r.json();
  };
  const head = (await call("/git/ref/heads/main")).object.sha, base = (await call(`/git/commits/${head}`)).tree.sha;
  let there = null;
  try { there = decodeURIComponent(escape(atob((await call(`/contents/private/travel.json?ref=${head}`)).content.replace(/\s/g, "")))); } catch (e) { if (e.status !== 404) throw e; }
  if (there !== expected) { const e = new Error("changed elsewhere"); e.conflict = true; throw e; }
  const tree = [];
  for (const [path, content] of files) tree.push({ path, mode: "100644", type: "blob", sha: (await call("/git/blobs", "POST", { content, encoding: "base64" })).sha });
  for (const path of removed) tree.push({ path, mode: "100644", type: "blob", sha: null });
  const t = await call("/git/trees", "POST", { base_tree: base, tree });
  const c = await call("/git/commits", "POST", { message: "Update private pages", tree: t.sha, parents: [head] });
  await call("/git/refs/heads/main", "PATCH", { sha: c.sha });
}
