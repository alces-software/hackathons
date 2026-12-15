# Interview Boss Fight

An interactive CLI game: survive a job interview with Stu, the boss.
Answer quiz questions, play blackjack/roulette/poker at the random casino,
slay dragons on quests, free the fish at the aquarium, and try to win an
improv comedy scene.

## Install dependencies

```bash
bundle install
```

## Run the game

```bash
bundle exec bin/interview-boss fight
```

Pick your interviewer and difficulty interactively, or skip the menus:

```bash
bundle exec bin/interview-boss fight --boss=deborah --difficulty=contractor
```

## Bosses

| Boss | HP | Notes |
|---|---|---|
| Stu | 100 | The Junior Interviewer. A gentle start. |
| Deborah | 150 | The Senior Interviewer. Hits harder. |
| The Panel | 200 | Final Round Nightmare. Good luck. |

## Difficulties

| Difficulty | Your HP | Lifelines | Damage taken | Score multiplier |
|---|---|---|---|---|
| Intern | 150 | 4 | x0.75 | x0.5 |
| Graduate | 100 | 2 | x1.0 | x1.0 |
| Contractor | 75 | 1 | x1.25 | x2.0 |

## How to play

- Answer Stu's interview questions by entering the number of your choice.
- **Combos** — consecutive correct answers build a streak. At 3+ your damage
  grows by +5 per extra streak level. One wrong answer resets it.
- **Lifelines** — when you answer wrong and have a lifeline left, you may spend
  one for a second chance at the same question. Miss twice and you take the hit.
- Stu will occasionally invite you to side activities:
  - **Casino** — blackjack, roulette, poker... or rob the place for one of the special endings.
  - **Quest** — pick a weapon, armour and dragon. Some combinations are deadlier than others.
  - **Aquarium** — smash the fish tank or take a selfie (opens an image viewer on macOS/Linux).
  - **Improv** — win a comedy battle. Judging requires an LLM server on the local network
    (`http://10.151.17.36:11434`); if it's unreachable the game continues with a fallback verdict.
- Reduce the boss's HP to 0 to win the interview. If your HP hits 0 first, you won't.

## High scores

Finished runs are scored on boss difficulty, remaining HP, best combo streak,
and unused lifelines — all multiplied by your difficulty multiplier. Dying
scores zero. View the local top 10:

```bash
bundle exec bin/interview-boss scores
```

Scores are stored in `data/scores.json`.

## Endings

There are several endings to unlock, including death by fish tank, financial
freedom, professional fugitive, and the classic "We'll be in touch."

