// private/members.json 을 private/password.txt 의 비밀번호로 암호화해 docs/members.enc.json 을 만든다.
import {readFileSync as R, writeFileSync as W, existsSync as X} from 'node:fs';
import {webcrypto as c} from 'node:crypto';
const at = p => new URL('../' + p, import.meta.url), b64 = u => Buffer.from(u).toString('base64');
const pw = R(at('private/password.txt'), 'utf8').trim(), members = JSON.parse(R(at('private/members.json'), 'utf8'));
// 할 일마다 바뀌지 않는 번호를 붙인다. 체크와 파일이 이 번호에 달린다
const tasks = members.members.flatMap(m => m.mine), rand = n => Buffer.from(c.getRandomValues(new Uint8Array(n))).toString('hex');
tasks.forEach(t => t.id ??= 't' + rand(4));
if (new Set(tasks.map(t => t.id)).size !== tasks.length) throw new Error('할 일 번호(id)가 겹친다. 복사한 할 일의 id 를 지우고 다시 돌린다');
members.token ??= rand(24);
W(at('private/members.json'), JSON.stringify(members, null, 2) + '\n');
if (members.folder) W(at('private/apps-script.gs'), R(at('tools/apps-script.gs'), 'utf8').replace('__TOKEN__', members.token).replace('__FOLDER__', members.folder));
const data = JSON.stringify(members);
// 비밀번호가 같으면 salt 를 그대로 써서, 이미 연 사람은 다시 입력하지 않아도 된다
const old = X(at('private/salt.json')) ? JSON.parse(R(at('private/salt.json'))) : {};
const salt = old.pw === pw ? Buffer.from(old.salt, 'base64') : c.getRandomValues(new Uint8Array(16));
W(at('private/salt.json'), JSON.stringify({pw, salt: b64(salt)}));
const iter = 1500000, iv = c.getRandomValues(new Uint8Array(12));
const base = await c.subtle.importKey('raw', Buffer.from(pw), 'PBKDF2', false, ['deriveKey']);
const key = await c.subtle.deriveKey({name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt']);
const box = await c.subtle.encrypt({name: 'AES-GCM', iv}, key, Buffer.from(data));
W(at('docs/members.enc.json'), JSON.stringify({iter, salt: b64(salt), iv: b64(iv), data: b64(box)}) + '\n');
console.log('암호화함');
