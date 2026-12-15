import assert from "node:assert/strict";
import {build,retrieve,pathBetween} from "../public/graph.js";

const pages=[
 "Mira Chen leads the Aurora Project.",
 "The Aurora Project operates from Fjord Station.",
 "Northstar Lab runs Fjord Station.",
 "Snow Radar measures ice at West Ridge."
];
const graph=build(pages);
const question="How is Mira Chen connected to Northstar Lab?";
const result=retrieve(graph,question,3);
assert.deepEqual(result.path,["mira chen","aurora project","fjord station","northstar lab"]);
assert.deepEqual(result.sources.map(s=>s.page),[1,2,3]);
assert.ok(!result.direct.some(s=>s.page===2),"The connecting page has no query keywords.");
assert.deepEqual(retrieve(graph,question,2).path,[]);
assert.deepEqual(pathBetween(graph,"mira chen","west ridge",3),[]);
assert.deepEqual(retrieve(graph,"tangerine").sources,[]);
assert.equal(retrieve(graph,"Who runs Fjord Station?").sources[0].page,3);
assert.throws(()=>build([""]),/readable/);
assert.equal(build(["Delta Lab visits Nova Station. Delta Lab visits Nova Station."]).nodes.get("delta lab").adj.get("nova station").refs.length,2);
console.log("Passed graph traversal, depth, evidence, keyword baseline and empty-input checks.");
