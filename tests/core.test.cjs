const test=require("node:test"),assert=require("node:assert/strict"),{toMarkdown}=require("../core.js");
test("default redaction and explicit query opt-in",()=>{const x={text:"abc",title:"Demo",url:"https://example.org/path?q=secret#part"};assert.match(toMarkdown(x),/https:\/\/example.org\/path>/);assert.doesNotMatch(toMarkdown(x),/secret|part/);assert.match(toMarkdown({...x,includeQuery:true}),/q=secret/);});
test("fence escapes text",()=>{const md=toMarkdown({text:"a\n```\nb",title:"X",url:"https://example.org"});assert.match(md,/\n````text\na\n```\nb\n````/);});
test("unsupported URL and empty selection",()=>{assert.throws(()=>toMarkdown({text:"x",url:"file:///tmp/a"}));assert.throws(()=>toMarkdown({text:"",url:"https://example.org"}));});
