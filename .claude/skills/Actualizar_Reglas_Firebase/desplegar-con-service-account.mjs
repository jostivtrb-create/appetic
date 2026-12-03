import fs from 'fs'; import crypto from 'crypto'
const [,, keyPath, rulesPath, proj] = process.argv
const k = JSON.parse(fs.readFileSync(keyPath, 'utf8'))
const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url')
const now = Math.floor(Date.now() / 1000)
const un = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/firebase', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })
const jwt = un + '.' + crypto.sign('RSA-SHA256', Buffer.from(un), k.private_key).toString('base64url')
const tok = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}` })).json()).access_token
if (!tok) { console.log('sin token'); process.exit(1) }
const api = 'https://firebaserules.googleapis.com/v1/projects/' + proj
const H = { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }
const rs = await (await fetch(api + '/rulesets', { method: 'POST', headers: H, body: JSON.stringify({ source: { files: [{ name: 'firestore.rules', content: fs.readFileSync(rulesPath, 'utf8') }] } }) })).json()
if (!rs.name) { console.log('ruleset:', JSON.stringify(rs).slice(0, 600)); process.exit(1) }
console.log('ruleset creado:', rs.name)
const rel = await (await fetch(`${api}/releases/cloud.firestore`, { method: 'PATCH', headers: H, body: JSON.stringify({ release: { name: `projects/${proj}/releases/cloud.firestore`, rulesetName: rs.name } }) })).json()
console.log('release:', JSON.stringify(rel).slice(0, 400))
