'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('../extension/watchdog-core.js');

test('owned composer whitespace reconciliation retains non-space characters',()=>{
 assert.ok(core.sameComposerWhitespace('متن\n\nادامه بده','متن ادامه بده'));
 assert.ok(core.sameComposerWhitespace('First line\n  Second line','First line Second line'));
 assert.ok(!core.sameComposerWhitespace('Send 100','Send 1000'));
 assert.ok(!core.sameComposerWhitespace('A B','AB'));
});
test('fenced code is not loosely normalized across line boundaries',()=>{
 const ticks=String.fromCharCode(96,96,96);
 const expected='Run:\n'+ticks+'js\nconst x = 1;\n'+ticks;
 const altered=expected.replace('\nconst x = 1;',' const x = 1;');
 assert.equal(core.sameComposerWhitespace(expected,altered),false);
 assert.equal(core.sameComposerWhitespace(expected,expected),true);
});
