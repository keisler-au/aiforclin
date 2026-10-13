const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const vm = require("node:vm");

function setup() {
  const elements = new Map();
  const widgets = [];
  const removed = [];
  const requests = [];
  const timers = new Map();
  let timerId = 0;
  const element = (id) => {
    if (!elements.has(id)) elements.set(id, {
      value: id.startsWith("website") ? "" : `value-${id}`,
      textContent: "Send",
      disabled: false,
      style: {},
      resets: 0,
      reset() { this.resets++; },
      addEventListener() {},
    });
    return elements.get(id);
  };
  const context = vm.createContext({
    FormData,
    console: { error() {} },
    window: { location: { hostname: "localhost" }, addEventListener() {} },
    document: { getElementById: element },
    turnstile: {
      render(id, options) {
        const widgetId = `widget-${widgets.length}`;
        widgets.push({ id, options, widgetId });
        return widgetId;
      },
      remove(id) { removed.push(id); },
    },
    setTimeout(callback) { timers.set(++timerId, callback); return timerId; },
    clearTimeout(id) { timers.delete(id); },
    fetch(url, options) {
      return new Promise((resolve) => requests.push({ url, ...options, resolve }));
    },
  });
  vm.runInContext(readFileSync(`${__dirname}/../assets/js/main.js`, "utf8"), context);
  return { context, element, widgets, removed, requests, timers };
}

for (const type of ["Contact", "Booking"]) {
  test(`${type}: repeated clicks and 50 CAPTCHA callbacks send only one request`, async () => {
    const h = setup();
    const submit = h.context[`submitForm${type}`];
    const button = h.element(type === "Contact" ? "submit-btn-contact" : "submit-btn");
    await submit();
    await submit();
    assert.equal(h.widgets.length, 1);
    const callback = h.widgets[0].options.callback;
    const pending = callback("first-token");
    for (let i = 0; i < 50; i++) await callback(`refreshed-${i}`);
    await submit();
    assert.equal(h.requests.length, 1);
    assert.equal(button.disabled, true);
    assert.deepEqual(h.removed, [h.widgets[0].widgetId]);
    assert.deepEqual(h.requests[0].body.getAll("cf-turnstile-response"), ["first-token"]);
    assert.ok(h.requests[0].body.get("phone"));
    h.requests[0].resolve({ ok: true });
    await pending;
    await callback("after-completion");
    assert.equal(h.requests.length, 1);
    assert.equal(button.disabled, false);
    assert.equal(button.textContent, "Send");
    assert.equal(h.timers.size, 0);
    assert.equal(h.element(type === "Contact" ? "form-contact" : "form").resets, 1);
  });
}

test("failed requests allow a new click, while stale callbacks cannot send", async () => {
  const h = setup();
  await h.context.submitFormContact();
  const oldCallback = h.widgets[0].options.callback;
  const pending = oldCallback("first");
  h.requests[0].resolve({ ok: false, status: 502, text: async () => "Email failed" });
  await pending;
  assert.equal(h.element("form-contact").resets, 0);
  assert.match(h.element("email-status-contact").textContent, /problem submitting/);
  await h.context.submitFormContact();
  await oldCallback("stale");
  assert.equal(h.requests.length, 1);
  const retry = h.widgets[1].options.callback("retry");
  h.requests[1].resolve({ ok: true });
  await retry;
  assert.equal(h.requests.length, 2);
});

for (const error of ["error-callback", "expired-callback", "timeout-callback"]) {
  test(`${error} unlocks the form and invalidates old callbacks`, async () => {
    const h = setup();
    await h.context.submitFormContact();
    h.widgets[0].options[error]();
    assert.equal(h.element("submit-btn-contact").disabled, false);
    await h.context.submitFormContact();
    await h.widgets[0].options.callback("stale-token");
    assert.equal(h.requests.length, 0);
    assert.equal(h.widgets.length, 2);
  });
}

test("unavailable CAPTCHA restores the button without sending", async () => {
  const h = setup();
  delete h.context.turnstile;
  await h.context.submitFormContact();
  assert.equal(h.element("submit-btn-contact").disabled, false);
  assert.equal(h.requests.length, 0);
});

test("honeypot stops submission before rendering CAPTCHA", async () => {
  const h = setup();
  h.element("website-contact").value = "spam";
  await h.context.submitFormContact();
  assert.equal(h.widgets.length, 0);
  assert.equal(h.requests.length, 0);
});

test("contact and booking submissions keep independent timers and buttons", async () => {
  const h = setup();
  await h.context.submitFormContact();
  await h.context.submitFormBooking();
  const contact = h.widgets[0].options.callback("contact");
  const booking = h.widgets[1].options.callback("booking");
  assert.equal(h.timers.size, 2);
  h.requests[0].resolve({ ok: true });
  await contact;
  assert.equal(h.timers.size, 1);
  assert.equal(h.element("submit-btn").disabled, true);
  h.requests[1].resolve({ ok: true });
  await booking;
  assert.equal(h.timers.size, 0);
  assert.equal(h.element("submit-btn").disabled, false);
});
