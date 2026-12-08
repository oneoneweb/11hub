/* No dependencies: node tests/crypto.test.js (Node 20+). Fake credentials only. */
'use strict';
const assert=require('node:assert/strict');
global.window=global;
require('../js/crypto.js');
(async()=>{
  const p={schema:1,accounts:[{name:'Demo',password:'Never in plain text',wallets:[{number:'123'}]}]};
  const master='test-only master passphrase';
  const {key,envelope}=await HubCrypto.create(p,master);
  assert(!JSON.stringify(envelope).includes(p.accounts[0].password));
  const recovered=await HubCrypto.open(envelope,master);assert.deepEqual(recovered.payload,p);
  await assert.rejects(()=>HubCrypto.open(envelope,'wrong passphrase'));
  const changed={...envelope,data:(envelope.data[0]==='A'?'B':'A')+envelope.data.slice(1)};
  await assert.rejects(()=>HubCrypto.open(changed,master));
  const second=await HubCrypto.seal(p,key,envelope.salt);assert.notEqual(second.iv,envelope.iv);assert.notEqual(second.data,envelope.data);
  assert.deepEqual((await HubCrypto.open(second,master)).payload,p);
  await assert.rejects(()=>HubCrypto.open({...envelope,iterations:1},master));
  assert.equal(HubCrypto.generate().length,24);
  console.log('PASS: round-trip, no plaintext, incorrect password, tamper detection, unique nonces, metadata validation, generator');
})().catch(e=>{console.error(e);process.exitCode=1;});
