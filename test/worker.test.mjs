import test from 'node:test';import assert from 'node:assert/strict';import {normalize,mintEvidence} from '../src/worker.mjs';
const mint='A'.repeat(44),signature='B'.repeat(88);
test('valid creation is explicitly unverified',()=>{const v=normalize({mint,signature,txType:'create',marketCapSol:42},0);assert.equal(v.kind,'create');assert.equal(v.marketCapSol,42);assert.equal(v.verification,'unverified');assert.equal(v.observedAt,'1970-01-01T00:00:00.000Z')});
test('rejects invalid and trade messages',()=>{for(const v of [null,{}, {mint,signature,txType:'buy'}, {mint:'bad',signature,txType:'create'}])assert.equal(normalize(v),null)});
test('missing data remains unknown',()=>{assert.equal(normalize({mint,signature,txType:'migration'}).marketCapSol,null);assert.equal(mintEvidence({value:null}),null)});
test('authority checks require explicit values',()=>{assert.equal(mintEvidence({value:{data:{parsed:{info:{mintAuthority:null}}}}}),null);assert.equal(mintEvidence({value:{data:{parsed:{info:{mintAuthority:null,freezeAuthority:'abc'}}}}}).freezeRevoked,false)});
