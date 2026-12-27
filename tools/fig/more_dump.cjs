// Prints the library figures (more*.js, plyo2.js) as JSON, for more.py.
const fs=require('fs'),vm=require('vm'),w={};w.window=w;w.console=console;vm.createContext(w);
for(const f of['conv.js','poses.js','gym.js','more.js','more2.js','more3.js','more4.js','tricks.js','plyo.js','plyo2.js'])vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),w,{filename:f});
process.stdout.write(JSON.stringify(w.MORE));
