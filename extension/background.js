// All API calls go through the service worker: host_permissions let it call our API from any shop page.
const DEFAULTS = { apiUrl: "https://api-production-fcf5f59c.up.railway.app", userEnsName: "dhruva.secondthought.eth", enabled: true };
const settings = () => chrome.storage.sync.get(DEFAULTS);

async function call(path, body) {
  const { apiUrl } = await settings();
  const res = await fetch(`${apiUrl.replace(/\/$/, "")}${path}`, {
    ...(body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(90_000), // a friend answer waits for a Sepolia block
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status < 500 && json.error ? json.error : "Something went wrong on our side.");
  return json;
}

const ID = /^[0-9a-f-]{36}$/i;
const handlers = {
  async state() {
    const s = await settings();
    // The server's FEATURE_EXTENSION flag switches interception on and off for every installed copy.
    const flag = s.enabled ? (await call("/features")).extension === true : false;
    return { on: s.enabled && flag, flag, ...s };
  },
  async decide({ item, merchant, amount }) {
    const { userEnsName } = await settings();
    return { user: userEnsName, decision: await call("/decide", { kind: "PURCHASE", userEnsName, amount, item, merchant }) };
  },
  async approval({ id }) {
    if (!ID.test(id)) throw new Error("bad id");
    return call(`/approval/${id}`);
  },
  async friend({ id, value }) {
    if (!ID.test(id) || (value !== "APPROVED" && value !== "REFUSED")) throw new Error("bad request");
    return call(`/demo/friend/${id}/${value}`, {});
  },
};

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  const h = handlers[msg?.type];
  if (!h) return false;
  h(msg).then((data) => reply({ ok: true, data }), (e) => reply({ ok: false, error: e.name === "TimeoutError" || e instanceof TypeError ? "Can't reach SecondThought right now." : e.message }));
  return true; // answer comes later
});
