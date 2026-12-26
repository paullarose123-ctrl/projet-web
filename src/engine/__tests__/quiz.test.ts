import { describe, expect, it } from 'vitest';
import { QUIZ } from '../../data/quiz';
import { ACTUS } from '../../data/actus';
import { ATHLETES_BY_ID } from '../../data/athletes';
import { EMPTY_QUIZ, QUIZ_STREAK, actuOf, answerQuiz, currentStreak, previousDay, questionOf, quizPackOf } from '../quiz';

const next = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
};

describe('banque de questions', () => {
  it('chaque question a un identifiant unique, une espèce du jeu et 4 réponses différentes', () => {
    expect(new Set(QUIZ.map((q) => q.id)).size).toBe(QUIZ.length);
    for (const q of QUIZ) {
      expect(ATHLETES_BY_ID[q.animal], q.id).toBeTruthy();
      expect(q.choices).toHaveLength(4);
      expect(new Set(q.choices.map((c) => c[0])).size).toBe(4);
      expect(new Set(q.choices.map((c) => c[1])).size).toBe(4);
    }
  });

  it('la question du jour ne dépend que de la date et change le lendemain', () => {
    expect(questionOf('2026-12-26')).toEqual(questionOf('2026-12-26'));
    expect(questionOf('2026-12-27').question.id).not.toBe(questionOf('2026-12-26').question.id);
    expect([...questionOf('2026-12-26').order].sort()).toEqual([0, 1, 2, 3]);
    expect(questionOf('2026-12-26').question.id).toBe('renard-cri');
  });

  it('toutes les questions passent avant de revenir', () => {
    const seen = new Set<string>();
    let day = '2027-01-01';
    for (let i = 0; i < QUIZ.length; i++, day = next(day)) seen.add(questionOf(day).question.id);
    expect(seen.size).toBe(QUIZ.length);
  });
});

describe('réponses et série', () => {
  it('une seule réponse par jour', () => {
    const first = answerQuiz(EMPTY_QUIZ, '2026-12-26', 2)!;
    expect(first.right).toBe(false);
    expect(answerQuiz(first.state, '2026-12-26', 0)).toBeNull();
  });

  it('sept bonnes réponses de suite donnent le bonus, puis la série repart', () => {
    let state = EMPTY_QUIZ;
    let day = '2026-12-26';
    for (let i = 1; i <= QUIZ_STREAK; i++, day = next(day)) {
      const r = answerQuiz(state, day, 0)!;
      expect(r.bonus).toBe(i === QUIZ_STREAK);
      state = r.state;
      expect(state.streak).toBe(i);
    }
    expect(answerQuiz(state, day, 0)!.state.streak).toBe(1);
  });

  it('un jour sauté ou une mauvaise réponse remet la série à zéro', () => {
    const a = answerQuiz(EMPTY_QUIZ, '2026-12-26', 0)!.state;
    expect(currentStreak(a, '2026-12-27')).toBe(1);
    expect(currentStreak(a, '2026-12-28')).toBe(0);
    expect(answerQuiz(a, '2026-12-27', 1)!.state.streak).toBe(0);
    expect(previousDay('2027-01-01')).toBe('2026-12-31');
  });
});

describe('pack gagné', () => {
  it('Découverte en semaine, Pro le samedi, Élite le dimanche', () => {
    expect(quizPackOf('2026-12-26')).toBe('pro');
    expect(quizPackOf('2026-12-27')).toBe('elite');
    expect(quizPackOf('2026-12-28')).toBe('decouverte');
    expect(quizPackOf('2027-01-01')).toBe('decouverte');
  });
});

describe('actus', () => {
  it('une actu par jour au plus, avec une source et une photo', () => {
    expect(new Set(ACTUS.map((a) => a.date)).size).toBe(ACTUS.length);
    for (const a of ACTUS) {
      expect(a.source.url.startsWith('https://')).toBe(true);
      expect(a.source.date <= a.date, a.date).toBe(true);
      if (a.image) expect(a.image.file).toMatch(/^[a-z0-9-]+\.webp$/);
      else expect(a.animal && ATHLETES_BY_ID[a.animal], a.date).toBeTruthy();
    }
  });

  it("sans actu ce jour-là, on montre la plus récente déjà passée", () => {
    expect(actuOf('2026-12-26')?.date).toBe('2026-12-26');
    const last = [...ACTUS].sort((x, y) => (x.date < y.date ? 1 : -1))[0];
    expect(actuOf('2099-01-01')?.date).toBe(last.date);
    expect(actuOf('2000-01-01')).toBeUndefined();
  });
});

describe('cadrage des bandeaux', () => {
  it('ne recadre que des espèces du jeu, entre 0 et 100 %', async () => {
    const cadrage = (await import('../../data/cadrage-bandeau.json')).default as Record<string, number | number[]>;
    for (const [id, c] of Object.entries(cadrage)) {
      expect(ATHLETES_BY_ID[id], id).toBeTruthy();
      const [y, part] = typeof c === 'number' ? [c, 1] : c;
      expect(y >= 0 && y <= 100 && part > 0 && part <= 1, id).toBe(true);
    }
    for (const a of ACTUS) if (a.image?.cadrage !== undefined) expect(a.image.cadrage >= 0 && a.image.cadrage <= 100, a.date).toBe(true);
  });
});
