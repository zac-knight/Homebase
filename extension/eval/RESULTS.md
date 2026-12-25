# Assistant evaluation

Written by `node eval/report.mjs` on 2026-12-25. To rerun the default setup: `npm run eval`
(needs Ollama). Another one: `EVAL_MODEL=llama3.2:3b npx vitest run -c vitest.eval.config.ts agent`.

**Limits:** the library is the 58-page demo set plus two planted duplicates, the questions were written by
the same author as the assistant, and each was asked once at temperature 0. The similarity cut-off was
chosen on these same questions. Treat this as a regression check, not as proof of accuracy on a real library.
Every question is asked in a fresh chat, so follow-ups are not tested. One follow-up fault was found by hand
and fixed: “where was I?” searched for the previous question's topic.

## Models and search methods

| Model | Search | Passed | Right tool | Pages found | Right change | Invented something | Median seconds |
| --- | --- | --- | --- | --- | --- | --- | --- |
| qwen3:8b | words and meaning | 73/78 | 99% | 91% | 100% | 0% | 7.1 |
| qwen3:8b | words only | 62/78 | 99% | 74% | 100% | 0% | 5.6 |
| llama3.2:3b | words and meaning | 46/78 | 87% | 74% | 33% | 9% | 3.9 |

`qwen3:4b` was also tried: it did not finish the 78 questions within an hour, where `qwen3:8b` took
about 13 minutes, so it has no score.

### Passed, by type of question

| Model | Search | words | meaning | none | usage | duplicates | folders | change | recent |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| qwen3:8b | words and meaning | 18/18 | 13/18 | 8/8 | 8/8 | 4/4 | 4/4 | 12/12 | 6/6 |
| qwen3:8b | words only | 18/18 | 4/18 | 6/8 | 8/8 | 4/4 | 4/4 | 12/12 | 6/6 |
| llama3.2:3b | words and meaning | 12/18 | 8/18 | 3/8 | 6/8 | 4/4 | 4/4 | 4/12 | 5/6 |

## Before and after the fixes

| Setup | Passed before | Passed after |
| --- | --- | --- |
| qwen3:8b, words and meaning | 66/78 | 73/78 |
| qwen3:8b, words only | 58/78 | 62/78 |
| llama3.2:3b, words and meaning | 43/78 | 46/78 |
| 12 fresh questions (qwen3:8b) | 6/12 | 12/12 |

"Nothing saved" answers with unrelated links under them (qwen3:8b): **7/8 before, 2/8 after**.
The evaluation did not check this at first, so it passed answers a user would have found confusing.

What changed:

1. A suggested change can name a bookmark by its title when only one page fits, because small models
   often skipped the search that gives them an id. Nothing changes without approval either way.
2. The instructions now say to search even when a question sounds general, to propose removing spare
   copies when asked to clean up, and to retry after a tool error.
3. "change", "shift", "edit" and "call it" now count as asking for a change.
4. Links under an answer follow it: the pages it names, none when it says there are none.
   Any still counted in "after" came from phrasings this missed ("No yoga videos found"). The filter
   was widened afterwards; that is covered by a unit test but the questions were not run again.

One side effect of point 2: the example in the instructions, "how do I fix a dripping tap?", was copied
by `llama3.2:3b`, which searched for it instead of some questions. `qwen3:8b` did not. A smaller
model would need that example taken out.

One test was also wrong: asked to clean up duplicates, suggesting both spare copies was marked as a
mistake. It was corrected, and the saved results re-marked.

The fixes came from reading failures on the 78 questions, so the "after" score on those flatters them.
The 12 fresh questions were written before the fixes and are the fairer check, though 12 is very few and
one of them tests the wording added in point 3.

## Search alone (no language model)

The raw question is used as the search, which is harder than what happens in chat, where the model
picks the words. Merging the two is not automatically better than meaning alone: compare the
reworded rows. Meaning alone was not run with a language model.

| Method | Questions | Found in top 5 | Mean reciprocal rank | ms per query |
| --- | --- | --- | --- | --- |
| words | naming the page | 100% | 0.96 | 0.1 |
| words | reworded | 22% | 0.17 | 0.1 |
| meaning | naming the page | 100% | 1.00 | 59.0 |
| meaning | reworded | 72% | 0.59 | 19.3 |
| both | naming the page | 100% | 0.97 | 0.1 |
| both | reworded | 67% | 0.46 | 0.1 |

### Similarity cut-off

| Cut-off | Found in top 5 (both) | Absent topics with no meaning match |
| --- | --- | --- |
| 0 | 86% | 0% |
| 0.5 | 83% | 0% |
| 0.55 | 75% | 0% |
| 0.6 | 69% | 50% |
| 0.65 | 67% | 75% |
