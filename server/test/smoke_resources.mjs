import { CloudStore } from '../src/store.js';
import { startServer } from '../src/app.js';

const store = new CloudStore(new URL('../data/db.json', import.meta.url).pathname.replace(/^\//, ''));
const server = await startServer({ store, port: 8899, host: '127.0.0.1' });
const base = 'http://127.0.0.1:8899';

try {
  const username = `smoke_${Date.now()}`;
  const reg = await (await fetch(`${base}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password: 'SmokePass123' }),
  })).json();
  if (!reg.token) { console.log('REGISTER FAILED', reg); process.exit(1); }
  console.log('register ok:', reg.user.username, '| CEFR', reg.level.cefrLevel);

  const headers = { Authorization: `Bearer ${reg.token}` };
  const daily = await (await fetch(`${base}/api/daily-practice`, { headers })).json();
  console.log('daily:', daily.date, '| items', daily.items.length, '| completed', daily.completedCount);

  const profile = await (await fetch(`${base}/api/users/me/profile`, { headers })).json();
  console.log('profile XP:', profile.progress.totalXp, '| streak', profile.progress.streakDays, '| attempts', profile.stats.totalAttempts);

  const state = await (await fetch(`${base}/api/users/me/state`, { headers })).json();
  console.log('state lessons:', state.lessons.length, '| attempts', state.attempts.length);

  const vocab = await (await fetch(`${base}/api/resources/vocabulary?level=C1&limit=3`)).json();
  console.log('C1 vocab:', vocab.items.map((v) => v.word).join(', '));

  const stories = await (await fetch(`${base}/api/resources/stories`)).json();
  console.log('stories:', stories.total);

  const story = await (await fetch(`${base}/api/resources/stories/${stories.items[0].id}`)).json();
  console.log('story:', story.story.title, '| sentences', story.story.sentences.length);

  const home = await (await fetch(`${base}/`)).text();
  console.log('homepage:', Buffer.byteLength(home), 'bytes | vocab tab:', home.includes('分级词汇'), '| stories tab:', home.includes('分级绘本'));
} finally {
  server.close();
}
