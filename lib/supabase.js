const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://ivanohjtlnhwltkeisbm.supabase.co";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml2YW5vaGp0bG5od2x0a2Vpc2JtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk0NzgwMjEsImV4cCI6MjA5NTA1NDAyMX0.ijXCSRloIxnxrYAdwDHpOUn0pFZK24MJoNW1MsQQYzQ";

const headers = () => ({
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
});

export async function sbGet(table, filters = {}, single = false) {
  let url = `${SUPABASE_URL}/rest/v1/${table}?select=*`;
  for (const [k, v] of Object.entries(filters)) {
    url += `&${k}=eq.${encodeURIComponent(v)}`;
  }
  const h = headers();
  if (single) h.Accept = "application/vnd.pgrst.object+json";
  const r = await fetch(url, { headers: h, cache: "no-store" });
  if (!r.ok) throw new Error(await r.text().catch(() => r.statusText));
  return r.json();
}

export async function sbGetFiltered(table, select = "*", queryParams = []) {
  let url = `${SUPABASE_URL}/rest/v1/${table}?select=${encodeURIComponent(select)}`;
  for (const p of queryParams) url += `&${p}`;
  const r = await fetch(url, { headers: headers(), cache: "no-store" });
  if (!r.ok) throw new Error(await r.text().catch(() => r.statusText));
  return r.json();
}

export async function sbPost(table, data) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(Array.isArray(data) ? data : [data]),
  });
  if (!r.ok) throw new Error(await r.text().catch(() => r.statusText));
  return r.json();
}

export async function sbPatch(table, data, filters = {}) {
  let url = `${SUPABASE_URL}/rest/v1/${table}`;
  const params = Object.entries(filters).map(([k, v]) => `${k}=eq.${encodeURIComponent(v)}`);
  if (params.length) url += "?" + params.join("&");
  const r = await fetch(url, {
    method: "PATCH",
    headers: headers(),
    body: JSON.stringify(data),
  });
  if (!r.ok) throw new Error(await r.text().catch(() => r.statusText));
  return r.json();
}

export async function sbRpc(fn, params = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(params),
  });
  if (!r.ok) throw new Error(await r.text().catch(() => r.statusText));
  return r.json();
}

export { SUPABASE_URL, SUPABASE_ANON_KEY };
