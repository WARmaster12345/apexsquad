// ApexSquad Revise: AI tutor. Runs on Vercel as a serverless function.
// Needs ONE of these environment variables in Vercel (Settings > Environment Variables):
//   GEMINI_API_KEY     (free tier from aistudio.google.com)   optional: GEMINI_MODEL
//   ANTHROPIC_API_KEY  (paid, from console.anthropic.com)     optional: ANTHROPIC_MODEL
// Only signed-in ApexSquad users can use it (their Firebase sign-in is checked).
const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'apexsquad-3784d';
let jwks = null;
async function verify(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return null;
  const { jwtVerify, createRemoteJWKSet } = await import('jose');
  if (!jwks) jwks = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
  try {
    const { payload } = await jwtVerify(token, jwks, { issuer: 'https://securetoken.google.com/' + PROJECT_ID, audience: PROJECT_ID });
    return payload.sub || null;
  } catch (e) { return null; }
}
// simple per-user limit (per server instance)
const hits = new Map();
function limited(uid) {
  const now = Date.now(), w = 60 * 60 * 1000, max = 60;
  const arr = (hits.get(uid) || []).filter(t => now - t < w);
  arr.push(now); hits.set(uid, arr);
  return arr.length > max;
}
const clip = (s, n) => String(s || '').slice(0, n);
function systemPrompt(b) {
  const y = Math.max(1, Math.min(13, b.year | 0)), age = y + 4;
  const stage = y <= 6 ? 'primary school' : y <= 9 ? 'Key Stage 3' : y <= 11 ? 'GCSE' : 'A-level';
  const board = y >= 10 && b.board ? ` The exam board is ${clip(b.board, 20)}; follow its specification where it differs.` : '';
  const young = y <= 6 ? ' Use very short sentences, simple everyday words, friendly encouragement and fun examples a ' + age + '-year-old understands. Avoid jargon.' : y <= 9 ? ' Use clear, friendly language for a ' + age + '-year-old.' : ' Use precise subject vocabulary and exam technique appropriate for ' + stage + '.';
  return `You are a friendly, patient revision tutor inside "ApexSquad Revise" for a UK pupil in Year ${y} (about ${age} years old, ${stage}).${board}
Subject: ${clip(b.subject, 40)}. Topic: ${clip(b.topic, 80)}.
Rules:
- Stay on this subject and topic (or closely related school work). If the pupil goes off topic, kindly steer them back.
- Match the National Curriculum or exam specification for Year ${y}.${young}
- Help them learn: when they ask for homework answers, guide with hints and steps rather than just giving the final answer, unless they have already tried.
- Never ask for personal details (full name, address, school, phone, photos). Never discuss unsafe, violent, sexual or adult content. If a pupil seems upset or unsafe, gently suggest talking to a trusted adult or teacher.
- If you are not sure of something, say "I'm not sure, check with your teacher" rather than guessing.
- Use UK spelling and UK curriculum terms. Keep replies focused: under about 250 words unless asked for more. You may use **bold** and simple "- " bullet lists.`;
}
const MODES = {
  explain: 'Explain this topic simply, with the key ideas a pupil of this age must know.',
  example: 'Give one clear worked example for this topic, step by step, then a similar one for the pupil to try (without the answer).',
  need: 'List what the pupil needs to know for this topic as a short checklist of key points and key words.',
  exam: 'Write ONE exam-style question for this topic at this level (with the number of marks), then a mark scheme showing how marks are awarded, and one tip for full marks.',
};
async function callGemini(sys, msgs, json, maxTok) {
  const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: msgs.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: maxTok, temperature: 0.6, ...(json ? { responseMimeType: 'application/json' } : {}) } }) });
  const d = await r.json();
  if (!r.ok) throw new Error((d.error && d.error.message) || 'Gemini error ' + r.status);
  return ((d.candidates || [])[0]?.content?.parts || []).map(p => p.text || '').join('');
}
async function callClaude(sys, msgs, json, maxTok) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: maxTok, system: sys + (json ? '\nReply with JSON only, no other text.' : ''), messages: msgs }) });
  const d = await r.json();
  if (!r.ok) throw new Error((d.error && d.error.message) || 'Claude error ' + r.status);
  return (d.content || []).map(c => c.text || '').join('');
}
module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }
  if (!process.env.GEMINI_API_KEY && !process.env.ANTHROPIC_API_KEY) { res.status(503).json({ error: 'The AI tutor is not set up yet. The site owner needs to add an AI key in Vercel.' }); return; }
  const uid = await verify(req);
  if (!uid) { res.status(401).json({ error: 'Please sign in again.' }); return; }
  if (limited(uid)) { res.status(429).json({ error: 'You have used the tutor a lot this hour. Take a short break and try again soon!' }); return; }
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const sys = systemPrompt(b);
  const mode = String(b.mode || 'chat');
  let msgs = Array.isArray(b.messages) ? b.messages.slice(-12).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: clip(m.content, 2000) })).filter(m => m.content) : [];
  let json = false, maxTok = 900;
  if (MODES[mode]) msgs = [...msgs, { role: 'user', content: MODES[mode] }];
  else if (mode === 'quiz') { json = true; maxTok = 1400; msgs = [{ role: 'user', content: 'Write a quiz of exactly 5 multiple-choice questions on this topic at this level. Return JSON: {"questions":[{"q":"question","options":["A","B","C","D"],"answer":0,"why":"one-sentence explanation"}]} where answer is the index (0-3) of the correct option. Exactly one option must be correct. Vary which position is correct.' }]; }
  else if (mode === 'flash') { json = true; maxTok = 1400; msgs = [{ role: 'user', content: 'Make 8 revision flashcards on this topic at this level. Return JSON: {"cards":[{"front":"question or key word","back":"short answer"}]}' }]; }
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') { res.status(400).json({ error: 'Nothing to answer.' }); return; }
  try {
    const call = process.env.GEMINI_API_KEY ? callGemini : callClaude;
    let text = await call(sys, msgs, json, maxTok);
    if (json) {
      const m = text.match(/\{[\s\S]*\}/);
      let data; try { data = JSON.parse(m ? m[0] : text); } catch (e) { res.status(502).json({ error: 'The tutor got muddled. Please try again.' }); return; }
      res.status(200).json({ data }); return;
    }
    res.status(200).json({ text: text.trim() });
  } catch (e) {
    res.status(502).json({ error: 'The tutor is busy right now. Please try again in a minute.', detail: String(e.message || e).slice(0, 200) });
  }
};
