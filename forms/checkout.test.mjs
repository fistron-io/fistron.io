import test from "node:test";
import assert from "node:assert/strict";
import { checkoutConfig } from "./checkout.mjs";
import worker from "./worker.mjs";
import { startCheckout } from "../public/checkout.js";

const transaction = "txn_" + "1".repeat(26);
const intent = "int_" + "a".repeat(32);
const url = "https://example.test/checkout/";
const get = (config) => async () => Response.json(config);

test("only /checkout/ allows the Paddle script and frames", async () => {
  const page = await worker.fetch(new Request(url), {
    ASSETS: { fetch: () => new Response("html", { headers: { "Content-Security-Policy": "default-src 'self'" } }) },
  });
  const policy = page.headers.get("content-security-policy").split("; ");
  assert.ok(policy.includes("script-src 'self' https://cdn.paddle.com"));
  assert.ok(policy.includes("frame-src https://buy.paddle.com https://sandbox-buy.paddle.com"));
  assert.equal(page.headers.get("cache-control"), "no-store");
  assert.equal(page.headers.get("referrer-policy"), "no-referrer");
  assert.equal(page.headers.get("set-cookie"), null);
});

test("one initialized Paddle default payment link, no second open, no query-controlled mode", async () => {
  const calls = [];
  const paddle = {
    Environment: { set: (mode) => calls.push(mode) },
    Initialize: (args) => calls.push(args.token),
    Checkout: { open: () => assert.fail() },
  };
  await startCheckout("?_ptxn="+transaction+"&intent="+intent, paddle, get({token:"test_example",sandbox:true}), assert.ok);
  await startCheckout("?_ptxn="+transaction+"&sandbox=true", paddle, get({token:"live_example",sandbox:false}), assert.ok);
  assert.deepEqual(calls, ["sandbox","test_example","live_example"]);
});

test("an existing intent keeps its quantity, attribution and discount", async () => {
  let opened;
  const paddle = { Initialize: () => {}, Checkout: { open: (args) => { opened = args; } } };
  await startCheckout("?intent="+intent, paddle, get({intent, quantity: 3, price:"pri_team", discount:"dsc_example"}), assert.ok);
  assert.equal(opened.customData.fistron_intent,intent);
  assert.equal(opened.discountId,"dsc_example");
  assert.deepEqual(opened.items,[{priceId:"pri_team", quantity:3}]);
});

test("only the correct identifier is forwarded and only public settings come back", async () => {
  const source = new Request(url+"?_ptxn="+transaction+"&other=value", {headers: {cookie:"unused"}});
  const result = await checkoutConfig(source, async (resource, options) => {
    assert.equal(resource.href, "https://account.fistron.io/checkout/config?_ptxn="+transaction);
    assert.equal(options.headers,undefined);
    return Response.json({sandbox:true,token:"test_example",email:"test@example.test",other:"unused"});
  });
  assert.deepEqual(await result.json(),{sandbox:true,token:"test_example"});
  assert.equal((await checkoutConfig(new Request(url+"?_ptxn=no"),assert.fail)).status,400);
  assert.equal((await checkoutConfig(source,get({sandbox:true,token:"live_example"}))).status,502);
});

test("the Worker rejects upstream redirects without following them", async () => {
  // workerd accepts only manual or follow. Node also allows error.
  const source = new Request(url + "?_ptxn=" + transaction);
  let mode;
  const result = await checkoutConfig(source, async (_, options) => {
    mode = options.redirect;
    return Response.redirect("https://other.example.test/");
  });
  assert.equal(mode, "manual");
  assert.equal(result.status, 502);
  assert.equal(result.headers.get("location"), null);
});
