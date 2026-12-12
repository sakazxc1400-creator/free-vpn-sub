import test from "node:test";
import assert from "node:assert/strict";
import worker, {check} from "./worker.mjs";

const now = Date.parse("2026-12-12T16:00:00Z");
const env = {GITHUB_TOKEN: "mock-token"};
const finished = {status:"completed",updated_at:"2026-12-12T13:00:00Z"};
const snapshot = {updated:"2026-12-12 12:00:00 UTC"};
const ok = data => ({ok:true,status:200,json:async()=>data});
function mock(...replies) {
  const calls = [];
  return {calls, request:async(url, init)=>{
    calls.push({url,init});
    assert.ok(replies.length, "unexpected fetch");
    return replies.shift();
  }};
}
test("fresh data is a no-op; GitHub token never goes to the raw URL", async()=>{
  const {request,calls}=mock(ok({updated:"2026-12-12 15:45:00 UTC"}));
  assert.equal(await check(env,now,request),"fresh");
  assert.equal(calls.length,1);
  assert.equal(calls[0].init.headers,undefined);
});
for (const status of ["in_progress","queued","waiting"]) test(`skips ${status} runs`, async()=>{
  const {request,calls}=mock(ok(snapshot),ok({workflow_runs:[{...finished,status}]}));
  assert.equal(await check(env,now,request),"active");
  assert.equal(calls.length,2);
});
test("recent completed attempt suppresses backup", async()=>{
  const {request}=mock(ok(snapshot),ok({workflow_runs:[{...finished,updated_at:"2026-12-12T15:40:00Z"}]}));
  assert.equal(await check(env,now,request),"cooldown");
});
test("dispatches once on main without permitting shrink", async()=>{
  const {request,calls}=mock(ok(snapshot),ok({workflow_runs:[finished]}),{ok:true,status:204});
  assert.equal(await check(env,now,request),"dispatched");
  assert.equal(calls.length,3);
  assert.match(calls[1].url,/update\.yml\/runs\?branch=main/);
  assert.match(calls[2].url,/update\.yml\/dispatches$/);
  assert.equal(calls[2].init.method,"POST");
  assert.deepEqual(JSON.parse(calls[2].init.body),{ref:"main",inputs:{allow_shrink:false}});
});
test("missing secret fails before network I/O", async()=>{
  const {request,calls}=mock();
  await assert.rejects(check({},now,request),/Missing GITHUB_TOKEN/);
  assert.equal(calls.length,0);
});
test("invalid stats or API failure cannot dispatch", async()=>{
  const badStats=mock(ok({updated:"yesterday"}));
  await assert.rejects(check(env,now,badStats.request),/Invalid snapshot timestamp/);
  assert.equal(badStats.calls.length,1);
  const badRuns=mock(ok(snapshot),{ok:false,status:403});
  await assert.rejects(check(env,now,badRuns.request),/runs: HTTP 403/);
  assert.equal(badRuns.calls.length,2);
});
test("scheduled entry point surfaces missing configuration", async()=>{
  await assert.rejects(worker.scheduled({},{}),/Missing GITHUB_TOKEN/);
});
