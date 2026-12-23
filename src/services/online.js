import { supabase } from './supabase';

// Supabase ka error throw karo, warna data do
export async function get(query) {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

export async function myUserId() {
  if (!supabase) throw new Error('Supabase keys nahi milin');
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error('Pehle login karein');
  return data.session.user.id;
}

export const isAuto = (q) => q.type === 'mcq' || q.type === 'tf';
const round = (n) => Math.round(n * 100) / 100;

export function onlineScore(questions, submission) {
  let score = Number(submission.auto_score);
  let pending = 0;
  questions.filter((q) => !isAuto(q)).forEach((q) => {
    const mark = submission.manual[q.id];
    if (mark !== undefined) score += Number(mark);
    else if (String(submission.answers[q.id] || '').trim()) pending += 1;
  });
  const total = round(questions.reduce((s, q) => s + Number(q.marks), 0));
  return { score: round(score), total, pending };
}

export const scoreText = (r) =>
  r.pending ? `Marking baqi (abhi ${r.score}/${r.total})` : `${r.score}/${r.total}`;