/* Seed data for a browser pass. Not shipped: this is the fixture the
 * prototype faked with two alternating days, made real so every screen has
 * something to show.
 *
 * Paste-able into the page console, or read by the driving script.
 */

export const SEED = `
const D = window.__disciple, store = D.store, today = D.today;
const add = (n) => { const x = new Date(today + 'T12:00'); x.setDate(x.getDate() + n);
  return x.getFullYear() + '-' + String(x.getMonth()+1).padStart(2,'0') + '-' + String(x.getDate()).padStart(2,'0'); };
const M = await import('/js/model.js');
const R = await import('/js/recurrence.js');
const now = new Date().toISOString();

const tag = (name, color, icon) => store.addTag({ name, color, icon }).id;
const health = tag('Health', '#f0a04b', 'dumbbell');
const work   = tag('Work',   '#5b8def', 'briefcase');
const home   = tag('Home',   '#46a758', 'house');
const study  = tag('Study',  '#a66ddb', 'book');
const admin  = tag('Admin',  '#7a8699', 'file');
const general = store.doc.tags[0].id;

const T = (fields, created = now) =>
  store.addTask(M.makeTask({ ...fields, createdAt: created, updatedAt: created }, created));

const pages = T({ title: 'Morning pages', time: '07:00', lengthMin: 20, tagIds: [study],
  rule: { freq: 'daily', start: add(-30) }, streakEnabled: true });
for (let i = 30; i >= 1; i--) store.toggleDone(pages.id, add(-i));

const gym = T({ title: 'Gym', time: '18:30', lengthMin: 45, tagIds: [health],
  rule: { freq: 'weekly', byWeekday: [1, 3, 5], start: add(-21) }, streakEnabled: true });
for (const d of R.anchorsBetween(gym.rule, gym.rule.start, today)) if (d < today) store.toggleDone(gym.id, d);

T({ title: 'Stand-up', date: today, time: '09:00', lengthMin: 15, tagIds: [work] });
T({ title: 'Check the deploy', date: today, time: '09:20', lengthMin: 15, tagIds: [work] });
T({ title: 'Design review', date: today, time: '11:00', lengthMin: 90, tagIds: [work], location: 'Studio' });
T({ title: 'Overlapping call', date: today, time: '11:30', lengthMin: 30, tagIds: [work] });
T({ title: 'Pick up the parcel', date: today, tagIds: [home] });
T({ title: 'Read a chapter', date: today, time: '21:30', lengthMin: 30, tagIds: [study] });

T({ title: 'Call the dentist', date: add(-2), tagIds: [admin] });
T({ title: 'Renew the car insurance', date: add(-6), lengthMin: 30, tagIds: [admin] });

T({ title: 'Dentist', date: add(1), time: '08:30', lengthMin: 30, tagIds: [health] });
T({ title: 'Laundry', date: add(2), time: '19:00', lengthMin: 60, tagIds: [home] });
T({ title: 'Monthly accounts', time: '20:00', lengthMin: 60, tagIds: [admin],
  rule: { freq: 'monthly', byMonthDay: 28, start: add(-60) } });
T({ title: 'Team retro', time: '15:00', lengthMin: 60, tagIds: [work],
  rule: { freq: 'monthly', byWeekday: [4], byWeekdayPos: 3, start: add(-40) } });

T({ title: 'Book the dentist for a check-up', tagIds: [health] }, add(-22) + 'T09:00:00.000Z');
T({ title: 'Research standing desks', lengthMin: 45, tagIds: [home] }, add(-15) + 'T09:00:00.000Z');
T({ title: 'Reply to Tom about the weekend', tagIds: [general] }, add(-6) + 'T09:00:00.000Z');
T({ title: 'Sort out the loft', lengthMin: 120, tagIds: [home] }, add(-5) + 'T09:00:00.000Z');
T({ title: 'Read that article on deliberate practice', tagIds: [study] }, add(-1) + 'T09:00:00.000Z');

store.addQuote({ text: 'We are what we repeatedly do. Excellence, then, is not an act but a habit.', author: 'Will Durant' });
store.flush();
D.render();
return JSON.stringify({ tasks: store.doc.tasks.length, tags: store.doc.tags.length });
`;
