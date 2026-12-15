import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
const keyFile = process.env.CODESAGA_TUTOR_KEY_FILE;
const key = keyFile ? readFileSync(keyFile, 'utf8').trim() : process.env.OLLAMA_API_KEY;
if (!key) throw new Error('Provide CODESAGA_TUTOR_KEY_FILE or OLLAMA_API_KEY.');
const endpoint = process.env.CODESAGA_TUTOR_BACKEND || 'https://codesaga-app-3.onrender.com';
const base = new URL('/api/users/tutor-worker/', endpoint);
const headers = { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' };
const request = (path, options = {}) => fetch(new URL(path, base), { method:'POST', headers, signal: AbortSignal.timeout(9000), ...options });
let connected = false;
for (;;) {
  try {
    const response = await request('next', {body:JSON.stringify({wait:true})});
    if (![200,204].includes(response.status)) throw new Error('Render worker endpoint HTTP ' + response.status);
    if (!connected) { console.log('Connected to CodeSaga tutor queue'); connected = true; }
    if (response.status === 200) {
      const {id,payload} = await response.json();
      let answer = '';
      try {
        const modelResponse = await fetch('http://127.0.0.1:11434/api/chat', {
          method:'POST', headers:{'Content-Type':'application/json'},
          body:JSON.stringify(payload), signal:AbortSignal.timeout(30000)
        });
        if (!modelResponse.ok) throw new Error('Local Ollama HTTP ' + modelResponse.status);
        if (payload.stream) {
          const decoder = new TextDecoder();
          let buffer = '';
          let lastUpdate = 0;
          for await (const chunk of modelResponse.body) {
            buffer += decoder.decode(chunk, { stream: true });
            const records = buffer.split('\n');
            buffer = records.pop();
            for (const record of records) {
              if (record.trim()) answer += JSON.parse(record).message?.content || '';
            }
            if (answer.trim() && Date.now() - lastUpdate >= 350) {
              await request(encodeURIComponent(id)+'/result', {body:JSON.stringify({answer,partial:true})});
              lastUpdate = Date.now();
            }
          }
        } else {
          answer = (await modelResponse.json()).message?.content || '';
        }
      } catch (error) {
        console.error(error.message);
      }
      await request(encodeURIComponent(id)+'/result', {body:JSON.stringify({answer})});
      if (answer) console.log('Returned Llama answer');
    }
    await wait(250);
  } catch (error) {
    if (connected || error.message.includes('HTTP')) console.error(error.message);
    connected = false;
    await wait(5000);
  }
}
