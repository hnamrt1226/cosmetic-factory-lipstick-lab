// Runs every suite, several at a time, longest first.
import{spawn}from'node:child_process';import{fileURLToPath}from'node:url';import{availableParallelism}from'node:os';
const jobs=[['palette.mjs','8'],['logic.mjs'],['liquid.mjs'],['glitter.mjs'],['score.mjs'],['color.mjs'],['makeup.mjs'],['makeup.mjs','faces','0','7'],['makeup.mjs','faces','7','14'],['makeup.mjs','faces','14','20'],['makeup.mjs','faces','20','25'],['makeup.mjs','faces','25','30'],...['1a','1b','1c','2','3','4'].map(n=>['feel.mjs',n]),...['1','2','3','4','5','6,7'].map(n=>['palette.mjs',n])];let bad=0;
const run=([f,...a])=>new Promise(r=>{let o='';const p=spawn(process.execPath,[fileURLToPath(new URL(f,import.meta.url)),...a]);p.stdout.on('data',d=>o+=d);p.stderr.on('data',d=>o+=d);p.on('close',c=>{if(c)bad++;console.log(`--- ${f} ${a}\n${o}`);r();});});
await Promise.all(Array.from({length:Math.max(2,Math.min(9,availableParallelism()-3))},async()=>{while(jobs.length)await run(jobs.shift());}));
console.log(bad?`${bad} suite(s) failed`:'all suites passed');process.exitCode=bad?1:0;
