# Guide Parity

How does `Parity` transition between drifted and aligned states and decide guide versus source rewrites?

## Reading

- Each row is one rule: all non-blank condition cells must match for the row to fire.
- Blank condition cells impose no restriction on that column.
- `holds` rows describe implemented behavior verified against `'ruled'` and `'today'`.
- `owed <unit>` rows record target behavior not yet delivered; `out` rows are retired.

## Axes

| column     | part      | from                                                                           |
| ---------- | --------- | ------------------------------------------------------------------------------ |
| surface    | condition | `parityLifecycle` or `parityRewrite`                                           |
| from       | condition | `Parity` convergence state (`drifted` or `aligned`)                            |
| event      | condition | `Parity` operation (`document`, `annotate`, or `inspect`)                      |
| authority  | condition | which side holds the summary (`both`, `sourceOnly`, or `guideOnly`)            |
| direction  | condition | rewrite target direction (`guide` or `source`)                                 |
| category   | condition | drift category (`summary`, `signature`, or `example`)                          |
| guideSide  | condition | whether the guide carries text on the drifted site                             |
| sourceSide | condition | whether the source carries text or declaration on the drifted site             |
| to         | outcome   | resulting `Parity` convergence state                                           |
| outcome    | outcome   | rewrite or inspection outcome (`aligned`, `unchanged`, `rewritten`, `refused`) |
| change     | outcome   | whether `changes` produced a file rewrite (`present` or `none`)                |

## Parity convergence

| id      | surface         | from    | event    | authority                       | to      | outcome   | change  | why                                                                                  | state | today |
| ------- | --------------- | ------- | -------- | ------------------------------- | ------- | --------- | ------- | ------------------------------------------------------------------------------------ | ----- | ----- |
| guide-1 | parityLifecycle | drifted | document | both \| sourceOnly              | aligned | aligned   | present | Rewrites the drifted guide summary from source authority and converges to aligned.   | holds |       |
| guide-2 | parityLifecycle | drifted | document | guideOnly                       | drifted | refused   | "none"  | Refuses guide rewrite and stays drifted when source authority is absent.             | holds |       |
| guide-3 | parityLifecycle | drifted | annotate | both \| guideOnly               | aligned | aligned   | present | Rewrites the drifted source summary from guide authority and converges to aligned.   | holds |       |
| guide-4 | parityLifecycle | drifted | annotate | sourceOnly                      | drifted | refused   | "none"  | Refuses source rewrite and stays drifted when guide authority is absent.             | holds |       |
| guide-5 | parityLifecycle | drifted | inspect  | both \| sourceOnly \| guideOnly | drifted | unchanged | "none"  | Reports drift without mutating files and stays drifted during inspect.               | holds |       |
| guide-6 | parityLifecycle | aligned | document |                                 | aligned | aligned   | "none"  | Emits no file change and remains aligned when document runs on an aligned inventory. | holds |       |
| guide-7 | parityLifecycle | aligned | annotate |                                 | aligned | aligned   | "none"  | Emits no file change and remains aligned when annotate runs on an aligned inventory. | holds |       |
| guide-8 | parityLifecycle | aligned | inspect  |                                 | aligned | aligned   | "none"  | Reports zero drift without mutating files and remains aligned during inspect.        | holds |       |

## Parity rewrite rules

| id       | surface       | direction | category  | guideSide         | sourceSide | outcome   | change  | why                                                                                  | state | today |
| -------- | ------------- | --------- | --------- | ----------------- | ---------- | --------- | ------- | ------------------------------------------------------------------------------------ | ----- | ----- |
| guide-9  | parityRewrite | guide     | summary   | present \| absent | present    | rewritten | present | Rewrites the guide summary cell whenever source summary authority is present.        | holds |       |
| guide-10 | parityRewrite | guide     | summary   | present           | absent     | refused   | "none"  | Refuses guide summary rewrite when source summary authority is absent.               | holds |       |
| guide-11 | parityRewrite | guide     | signature | present           | present    | rewritten | present | Rewrites the guide signature cell from the compiler-emitted declaration signature.   | holds |       |
| guide-12 | parityRewrite | guide     | example   | present           | present    | rewritten | present | Rewrites the titled guide fence from the paired source example block.                | holds |       |
| guide-13 | parityRewrite | source    | summary   | present           | present    | rewritten | present | Rewrites the source JSDoc summary from present guide summary authority.              | holds |       |
| guide-14 | parityRewrite | source    | summary   | present           | absent     | refused   | "none"  | Refuses source summary rewrite when the source declaration has no JSDoc doc block.   | holds |       |
| guide-15 | parityRewrite | source    | summary   | absent            | present    | refused   | "none"  | Refuses source summary rewrite when guide summary authority is absent.               | holds |       |
| guide-16 | parityRewrite | source    | signature | present           | present    | refused   | "none"  | Refuses source signature rewrite because signatures are always computed from source. | holds |       |
| guide-17 | parityRewrite | source    | example   | present           | present    | rewritten | present | Rewrites the paired source example block from present guide fence authority.         | holds |       |
