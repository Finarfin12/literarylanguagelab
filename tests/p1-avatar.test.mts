import assert from "node:assert/strict";
import { avatarUploadPath } from "../lib/avatar-path.ts";
const a="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const b="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
assert.equal(avatarUploadPath(a,b,"photo.PNG"),`${a}/${b}.png`);
for (const name of ["../x", "a.../../evil", "a.<svg>", "a.reallylongsuffix"]) {
  const result=avatarUploadPath(a,b,name);
  assert.match(result,/^[a-f0-9-]+\/[a-f0-9-]+\.[a-z0-9]{1,10}$/);
  assert.equal(result.split("/").length,2);
}
assert.throws(()=>avatarUploadPath("../other",b,"a.png"));
assert.throws(()=>avatarUploadPath(a,"../other","a.png"));
console.log("PASS avatar namespace, extension sanitization and invalid identity rejection");
