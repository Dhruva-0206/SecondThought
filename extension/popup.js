const $ = (id) => document.getElementById(id);
async function load() {
  const r = await chrome.runtime.sendMessage({ type: "state" });
  const s = r.ok ? r.data : await chrome.storage.sync.get({ apiUrl: "https://api-production-fcf5f59c.up.railway.app", userEnsName: "dhruva.secondthought.eth", enabled: true });
  $("enabled").checked = s.enabled;
  $("userEnsName").value = s.userEnsName;
  $("apiUrl").value = s.apiUrl;
  $("status").textContent = !r.ok ? r.error : !s.enabled ? "Off." : s.flag ? "On: checkout buttons are checked." : "The server has this feature switched off.";
}
$("save").onclick = async () => {
  await chrome.storage.sync.set({ enabled: $("enabled").checked, userEnsName: $("userEnsName").value.trim().toLowerCase(), apiUrl: $("apiUrl").value.trim() });
  await load();
};
load();
