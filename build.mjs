// Cloudflare Pages build: public/ -> dist/ ve ortam değişkenlerinden dist/js/config.js üretir.
// Gizli anahtar kullanma: yalnızca Supabase "anon/publishable" anahtarı (tarayıcıda görünmesi tasarım gereği normaldir; güvenliği RLS sağlar).
import {cpSync,rmSync,mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs';
const dotenv=()=>{if(!existsSync('.env'))return{};const o={};for(const l of readFileSync('.env','utf8').split(/\r?\n/)){const m=l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);if(m)o[m[1]]=m[2].replace(/^["']|["']$/g,'')}return o};
const env={...dotenv(),...process.env};
const url=(env.SUPABASE_URL||'').trim().replace(/\/+$/,''),key=(env.SUPABASE_ANON_KEY||'').trim(),site=(env.SITE_URL||'').trim().replace(/\/+$/,'');
const fail=m=>{console.error('\nBUILD HATASI: '+m+'\n');process.exit(1)};
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))fail('SUPABASE_URL tanımlı değil ya da biçimi yanlış (örn. https://xxxx.supabase.co).');
if(!key)fail('SUPABASE_ANON_KEY tanımlı değil.');
let role='';try{if(key.startsWith('eyJ'))role=JSON.parse(Buffer.from(key.split('.')[1],'base64url').toString()).role}catch{}
if(role==='service_role'||/^sb_secret_/.test(key))fail('Bu bir GİZLİ (service_role/secret) anahtar. Tarayıcıya asla verilmez; yalnızca anon/publishable anahtarı kullan.');
if(site&&!/^https?:\/\/[^/\s]+$/.test(site))fail('SITE_URL yalnızca alan adı olmalı (örn. https://siten.pages.dev), sonunda yol olmadan.');
rmSync('dist',{recursive:true,force:true});mkdirSync('dist',{recursive:true});cpSync('public','dist',{recursive:true});
writeFileSync('dist/js/config.js','window.CFG='+JSON.stringify({url,key,...(site?{siteUrl:site}:{})})+';\n');
console.log('Build tamam -> dist/  (Supabase: '+url+(site?', SITE_URL: '+site:'')+')');
