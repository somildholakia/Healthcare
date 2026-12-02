import test from 'node:test';
import assert from 'node:assert/strict';
import {routes,initialView,moveView,renderSize,projectFloorPoint} from '../wayfinding-data.mjs';
test('the four fictional routes begin at the same entry and end at their stop without diagonal shortcuts',()=>{
 assert.equal(Object.keys(routes).length,4);
 for(const [id,route] of Object.entries(routes)){
   assert.deepEqual(route.path[0],[0,2.12]);
   assert.deepEqual(route.path.at(-1),route.point);
   assert.ok(route.path.every(([x,z])=>Math.abs(x)<3.2&&Math.abs(z)<2.36));
   for(let i=1;i<route.path.length;i++)assert.ok(route.path[i][0]===route.path[i-1][0]||route.path[i][1]===route.path[i-1][1],id);
   assert.ok(route.steps.length>=2);
 }
});
test('camera clamps tilt and projection moves a label with the view',()=>{
 assert.equal(moveView(initialView,0,20).tilt,1.2);
 assert.equal(moveView(initialView,0,-20).tilt,.30);
 const marker=[...routes.reception.point];
 const first=projectFloorPoint([marker[0],.25,marker[1]],initialView,1.5);
 const turned=projectFloorPoint([marker[0],.25,marker[1]],moveView(initialView,.5),1.5);
 assert.notEqual(first.left,turned.left);
 assert.ok(Object.values(turned).every(number=>number>0&&number<100));
});
test('rendering resolution is bounded on high-density screens',()=>{
 assert.deepEqual(renderSize(320,245,3),{width:512,height:392});
 const high=renderSize(2500,1800,4);assert.ok(high.width<=960&&high.height<=720);
 assert.deepEqual(renderSize(0,0,0),{width:1,height:1});
});
