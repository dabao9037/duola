// Run only inside an isolated fixture network with a disposable panel and three real gost nodes.
import assert from 'node:assert/strict';
let token;
async function api(path, body = {}, ok = true) {
  const response = await fetch('http://panel:6365/api/v1/' + path, { method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: token } : {}) }, body: JSON.stringify(body) });
  const r = await response.json();
  if (ok) assert.equal(r.code, 0, path + ': ' + r.msg); else assert.notEqual(r.code, 0, path);
  return r.data;
}
token = (await api('user/login', { username: 'admin_user', password: process.env.FIXTURE_PASSWORD })).token;
assert.ok(token);
const spec = { name: 'e2e-' + Date.now(), inNodeIds: [1,2], outNodeId: 3, type: 2, protocol: 'tls',
  tcpListenAddr: '0.0.0.0', udpListenAddr: '0.0.0.0', flow: 1, trafficRatio: 1, interfaceName: '' };
await api('tunnel/create', {...spec, inNodeIds:[1,3]}, false);
await api('tunnel/create', spec);
const t = (await api('tunnel/list')).find(t => t.name === spec.name);
assert.deepEqual(t.inNodeIds, [1,2]); assert.equal(t.inIp, 'entry-a,entry-b');
await api('forward/create', { tunnelId: t.id, name: spec.name, remoteAddr: 'target:8888', inPort: 19025, strategy: 'fifo' });
const f = (await api('forward/list')).find(f => f.name === spec.name);
assert.equal(f.inIp, 'entry-a,entry-b');
const { inNodeIds, ...legacy } = spec;
await api('tunnel/update', {...legacy, id:t.id, inNodeId:1});
assert.deepEqual((await api('tunnel/list')).find(i=>i.id === t.id).inNodeIds, [1,2]);
console.log('PASS legacy edit preserves both entries');
// A legacy single-entry tunnel cannot claim B’s port while B is a secondary entry.
await api('tunnel/create', {...legacy, name:spec.name+'-single', inNodeId:2});
const single = (await api('tunnel/list')).find(i=>i.name === spec.name+'-single');
assert.deepEqual(single.inNodeIds, [2]);
await api('forward/create', {tunnelId:single.id, name:'conflict', remoteAddr:'target:8888', inPort:19025, strategy:'fifo'}, false);
await api('tunnel/delete', {id:single.id});
console.log('PASS single-entry API and secondary port conflict');
async function via(n) {
  const r = await fetch('http://entry-' + n + ':19025', { headers: { Connection: 'close' }, signal: AbortSignal.timeout(3500) });
  assert.equal(await r.text(), 'multi-entry-ok');
}
await via('a'); await via('b'); console.log('PASS A and B -> C -> target');
await api('forward/pause', {id:f.id}); await assert.rejects(()=>via('a')); await assert.rejects(()=>via('b'));
await api('forward/resume', {id:f.id}); await via('a'); await via('b'); console.log('PASS pause/resume both');
await api('tunnel/update', {...spec, id:t.id, inNodeIds:[2]}); await via('b'); await assert.rejects(()=>via('a'));
console.log('PASS remove A without removing B or C');
await api('tunnel/update', {...spec, id:t.id}); await via('a'); await via('b'); console.log('PASS add A back');
await api('forward/delete', {id:f.id}); await assert.rejects(()=>via('a')); await assert.rejects(()=>via('b'));
await api('tunnel/delete', {id:t.id}); console.log('PASS delete both');
