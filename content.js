// SAMPLE DATA: replace with real readings later. sessions = [label, tokens]
const DATA = {
  "claude.ai": { name: "Claude", left: 66, used: 34000, budget: 100000,
    sessions: [["Today", 34000], ["Yesterday", 71000], ["Mon", 22000], ["Sun", 48000]] },
  "chatgpt.com": { name: "ChatGPT", left: 42, used: 58000, budget: 100000,
    sessions: [["Today", 58000], ["Yesterday", 30000], ["Mon", 64000], ["Sun", 12000]] },
  "gemini.google.com": { name: "Gemini", left: 14, used: 86000, budget: 100000,
    sessions: [["Today", 86000], ["Yesterday", 9000], ["Mon", 41000], ["Sun", 27000]] },
};
const d = DATA[location.hostname];
const k = (n) => Math.round(n / 1000) + "k";
// teal = fine, amber = getting low, coral = nearly empty
const color = d.left > 50 ? "#2ee6c5" : d.left > 20 ? "#ffc15e" : "#ff6b6b";
const wave = "M0 0q25-7 50 0t50 0t50 0t50 0V120H0Z";

const host = document.createElement("div");
const root = host.attachShadow({ mode: "open" });
root.innerHTML = `
<style>
  .wrap { position: fixed; right: 20px; bottom: 96px; z-index: 2147483647;
          font: 13px system-ui, sans-serif; color: #e8fbff; }
  button { font: inherit; color: inherit; border: 0; cursor: pointer; background: none; }
  button:focus-visible { outline: 2px solid #7ff0ff; outline-offset: 2px; }
  .tank { position: relative; width: 72px; height: 96px; padding: 0; overflow: hidden;
          border-radius: 18px; background: #0a2239; box-shadow: 0 6px 20px #0007; }
  .tank svg { position: absolute; inset: 0; }
  .level { transform: translateY(100px); transition: transform 1.2s cubic-bezier(.3,1.3,.5,1); }
  .wave { animation: flow 3s linear infinite; }
  .back { animation-duration: 5s; animation-direction: reverse; opacity: .4; }
  @keyframes flow { to { transform: translateX(-100px); } }
  .read { position: absolute; left: 10px; top: 10px; text-align: left; text-shadow: 0 1px 4px #000a; }
  .read b { display: block; font-size: 20px; }
  .panel { position: absolute; right: 0; bottom: 106px; width: 230px; padding: 14px;
           border-radius: 16px; background: #071a2bf2; border: 1px solid #1d4a66;
           opacity: 0; visibility: hidden; transform: translateY(10px); transition: .25s; }
  .panel::after { content: ""; position: absolute; inset: 100% 0 auto; height: 12px; }
  .open .panel { opacity: 1; visibility: visible; transform: none; }
  .more { display: none; margin-top: 12px; }
  .pinned .more { display: block; }
  .row { display: grid; grid-template-columns: 64px 1fr 32px; gap: 8px; align-items: center; margin-top: 6px; }
  .bar { height: 6px; border-radius: 3px; background: ${color}; }
  .muted { color: #8fb6c9; }
  .min { padding: 8px 0 0; text-decoration: underline; }
  .tab { display: none; position: fixed; right: 0; bottom: 120px; padding: 12px 5px;
         border-radius: 10px 0 0 10px; background: #0a2239; color: ${color}; }
  .minimised .tank, .minimised .panel { display: none; }
  .minimised .tab { display: block; }
  @media (prefers-reduced-motion: reduce) { .wave { animation: none; } .level, .panel { transition: none; } }
</style>
<div class="wrap">
  <div class="panel">
    <strong>${d.name}</strong> <span class="muted">sample data</span>
    <div>${k(d.used)} used, ${k(d.budget - d.used)} left today</div>
    <div class="more">
      <div class="muted">Past days (tokens)</div>
      ${d.sessions.map(([day, n]) => `<div class="row"><span>${day}</span>
        <div><div class="bar" style="width:${(n / d.budget) * 100}%"></div></div><span>${k(n)}</span></div>`).join("")}
      <button class="min">Minimise</button>
    </div>
  </div>
  <button class="tank" aria-label="${d.name}: ${d.left}% left. Show details">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">
      <g class="level" fill="${color}">
        <path class="wave back" d="${wave}" transform="translate(0 -4)"/>
        <path class="wave" d="${wave}" opacity=".85"/>
      </g>
    </svg>
    <span class="read"><b>${d.left}%</b>left</span>
  </button>
  <button class="tab" aria-label="Restore fuel gauge">${d.left}%</button>
</div>`;
document.documentElement.appendChild(host);

const $ = (s) => root.querySelector(s);
const wrap = $(".wrap");
let timer;
const has = (c) => wrap.classList.contains(c);
const toggle = (c, on) => wrap.classList.toggle(c, on);
const close = () => { toggle("open", false); toggle("pinned", false); };

// fill the tank shortly after load, so it rises smoothly
setTimeout(() => { $(".level").style.transform = `translateY(${100 - d.left}px)`; }, 100);

wrap.addEventListener("mouseenter", () => {
  clearTimeout(timer);
  if (!has("minimised")) toggle("open", true);
});
wrap.addEventListener("mouseleave", () => { timer = setTimeout(close, 300); });
$(".tank").addEventListener("click", () => {
  toggle("open", true);
  toggle("pinned", !has("pinned")); // click shows or hides past days
});
wrap.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

function setMinimised(value) {
  close();
  toggle("minimised", value);
  chrome.storage.local.set({ minimised: value });
}
$(".min").addEventListener("click", () => setMinimised(true));
$(".tab").addEventListener("click", () => setMinimised(false));
chrome.storage.local.get("minimised", (s) => toggle("minimised", Boolean(s.minimised)));
