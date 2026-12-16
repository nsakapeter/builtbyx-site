// Checks a member number against /members.json, which holds only SHA-256
// hashes of normalized member numbers, never the numbers or names.
(function () {
  const form = document.getElementById("verify");
  const out = document.getElementById("result");
  const norm = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const fmt = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  async function sha256(s) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  function show(cls, html) { out.className = "result " + cls; out.innerHTML = html; }
  const help = 'If someone sent you an invite you can\'t verify, email <a class="ex" href="mailto:pitch@builtbyxcapital.com">pitch@builtbyxcapital.com</a> before you reply to anything. We never ask members for payment or bank details.';
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const n = norm(form.num.value);
    if (n.length < 8) return show("no", "That doesn't look like a full member number. It's on your invite and your member card.");
    show("", "Checking…");
    try {
      const res = await fetch("/members.json", { cache: "no-store" });
      const data = await res.json();
      const m = data.members[await sha256(n)];
      if (!m) return show("no", "We can't find that member number. " + help);
      const today = new Date().toISOString().slice(0, 10);
      if (m.status === "claimed") return show("ok", `<b>Valid.</b> Member No. ${m.no}. This offer was claimed on ${fmt(m.claimed)}.`);
      if (m.status === "revoked") return show("no", `Member No. ${m.no} is no longer active. ` + help);
      if (m.expires < today) return show("no", `Member No. ${m.no} was a real invite, but the offer expired on ${fmt(m.expires)}.`);
      show("ok", `<b>Valid.</b> Member No. ${m.no}, invited ${fmt(m.invited)}. This offer is valid until ${fmt(m.expires)}.`);
    } catch (err) {
      show("no", "We couldn't check right now. Try again in a minute, or email pitch@builtbyxcapital.com.");
    }
  });
})();
