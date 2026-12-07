import type { ManifestEntry } from './types.js'
import { createMarkdown } from '@orkestrel/markdown'
import { extractManifest } from './helpers.js'

/**
 * Parses a `## By concept` manifest table into its {@link ManifestEntry} rows —
 * each row's Concept cell (flattened text), Spec / Tests cells (a single link
 * href, resolved against `directory`), and Source cell (every link href,
 * resolved against `directory`; Source links canonicalize through
 * `normalizeDirectories`, one directory collapses to a `string`, and several become
 * a `readonly string[]`). A row missing a concept, spec link, tests link, or
 * source link is skipped as malformed, and `undefined` is returned when no
 * `## By concept` manifest table matches `MANIFEST_HEADER`.
 *
 * @param markdown - The manifest markdown source, for example the content of `guides/README.md`
 * @param directory - The root-relative directory containing the manifest
 * @returns The manifest's entries in row order, or `undefined` when no `## By concept` manifest table matches `MANIFEST_HEADER`
 *
 * @example
 * ```ts
 * parseManifest(readme, 'guides') // [{ concept: 'Markdown', spec: 'guides/src/markdown.md', ... }]
 * ```
 */
export function parseManifest(
	markdown: string,
	directory: string,
): readonly ManifestEntry[] | undefined {
	return extractManifest(createMarkdown(markdown).document, directory)
}
