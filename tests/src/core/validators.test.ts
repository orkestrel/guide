import {
	extractMethods,
	extractSurface,
	isDrift,
	isManifestEntry,
	isMethodEntry,
	isMethodGroup,
	isSourceExample,
	isSurfaceSymbol,
	parseManifest,
} from '@src/core'
import { createMarkdown } from '@orkestrel/markdown'
import { describe, expect, it } from 'vitest'
import { readInventory } from '@orkestrel/test/server'
import { requireText } from '../../setup.js'

const FIXTURES = readInventory(new URL('../../fixtures/', import.meta.url), ['.'])

// The from-unknown guards a parsed guide/manifest value crosses on its
// way into a typed shape — each total (never throws), each accepting real
// extracted values and rejecting near-misses
// (.claude/rules/patterns.md § Validation and contracts).

describe('isExportKeyword (through isSurfaceSymbol)', () => {
	it('accepts every real extracted value', () => {
		const document = createMarkdown(requireText(FIXTURES, 'good/guides/src/widget.md')).document
		for (const symbol of extractSurface(document)) {
			expect(isSurfaceSymbol(symbol)).toBe(true)
		}
	})

	it('rejects an unrecognized keyword string', () => {
		expect(isSurfaceSymbol({ name: 'X', keyword: 'enum' })).toBe(false)
	})
})

describe('isSurfaceSymbol', () => {
	it('accepts a string signature and rejects a signature of another type', () => {
		expect(
			isSurfaceSymbol({
				name: 'Widget',
				keyword: 'class',
				signature: '`new () => WidgetInterface`',
			}),
		).toBe(true)
		expect(isSurfaceSymbol({ name: 'Widget', keyword: 'class', signature: 42 })).toBe(false)
	})

	it('accepts a well-formed symbol', () => {
		expect(isSurfaceSymbol({ name: 'Widget', keyword: 'class' })).toBe(true)
	})

	it('rejects a missing field', () => {
		expect(isSurfaceSymbol({ name: 'Widget' })).toBe(false)
	})

	it('rejects a wrong-type field', () => {
		expect(isSurfaceSymbol({ name: 1, keyword: 'class' })).toBe(false)
	})

	it('rejects an extra key', () => {
		expect(isSurfaceSymbol({ name: 'Widget', keyword: 'class', extra: true })).toBe(false)
	})

	it('rejects primitives', () => {
		expect(isSurfaceSymbol('Widget')).toBe(false)
		expect(isSurfaceSymbol(1)).toBe(false)
		expect(isSurfaceSymbol(true)).toBe(false)
	})

	it('rejects null and undefined', () => {
		expect(isSurfaceSymbol(null)).toBe(false)
		expect(isSurfaceSymbol(undefined)).toBe(false)
	})

	it('never throws on a hostile getter object', () => {
		const hostile = Object.defineProperty({ keyword: 'class' }, 'name', {
			enumerable: true,
			configurable: true,
			get(): string {
				throw new Error('boom')
			},
		})
		expect(() => isSurfaceSymbol(hostile)).not.toThrow()
	})
})

describe('isMethodGroup', () => {
	it('accepts every real extracted method group', () => {
		const document = createMarkdown(requireText(FIXTURES, 'good/guides/src/widget.md')).document
		for (const group of extractMethods(document)) {
			expect(isMethodGroup(group)).toBe(true)
		}
	})

	it('accepts a well-formed group', () => {
		expect(isMethodGroup({ interface: 'WidgetInterface', methods: [{ name: 'inspect' }] })).toBe(
			true,
		)
	})

	it('rejects a missing field', () => {
		expect(isMethodGroup({ interface: 'WidgetInterface' })).toBe(false)
	})

	it('rejects a methods array with a wrong element type', () => {
		expect(isMethodGroup({ interface: 'WidgetInterface', methods: [1] })).toBe(false)
	})

	it('rejects an extra key', () => {
		expect(isMethodGroup({ interface: 'WidgetInterface', methods: [], extra: true })).toBe(false)
	})

	it('rejects primitives and null', () => {
		expect(isMethodGroup('X')).toBe(false)
		expect(isMethodGroup(null)).toBe(false)
	})

	it('never throws on a hostile getter object', () => {
		const hostile = Object.defineProperty({ interface: 'X' }, 'methods', {
			enumerable: true,
			configurable: true,
			get(): readonly string[] {
				throw new Error('boom')
			},
		})
		expect(() => isMethodGroup(hostile)).not.toThrow()
	})
})

describe('isManifestEntry', () => {
	it('accepts every real parsed manifest entry', () => {
		const entries = parseManifest(requireText(FIXTURES, 'good/guides/README.md'), 'guides')
		expect(entries).toBeDefined()
		for (const entry of entries ?? []) {
			expect(isManifestEntry(entry)).toBe(true)
		}
	})

	it('accepts a well-formed entry with a single-string source', () => {
		expect(
			isManifestEntry({ concept: 'X', spec: 'x.md', source: 'src/core', tests: 'tests/src/core' }),
		).toBe(true)
	})

	it('accepts a well-formed entry with a multi-directory source', () => {
		expect(
			isManifestEntry({
				concept: 'X',
				spec: 'x.md',
				source: ['src/core', 'src/browser'],
				tests: 'tests/src/core',
			}),
		).toBe(true)
	})

	it('rejects a missing field', () => {
		expect(isManifestEntry({ concept: 1 })).toBe(false)
	})

	it('rejects a wrong-type source (neither string nor string array)', () => {
		expect(isManifestEntry({ concept: 'X', spec: 'x.md', source: 1, tests: 't' })).toBe(false)
	})

	it('rejects an extra key', () => {
		expect(
			isManifestEntry({ concept: 'X', spec: 'x.md', source: 'src', tests: 't', extra: true }),
		).toBe(false)
	})

	it('rejects primitives and null', () => {
		expect(isManifestEntry('X')).toBe(false)
		expect(isManifestEntry(null)).toBe(false)
	})

	it('never throws on a hostile getter object', () => {
		const hostile = Object.defineProperty({ concept: 'X', spec: 'x.md', tests: 't' }, 'source', {
			enumerable: true,
			configurable: true,
			get(): string {
				throw new Error('boom')
			},
		})
		expect(() => isManifestEntry(hostile)).not.toThrow()
	})
})

describe('isMethodEntry', () => {
	it('accepts an entry with and without its summary', () => {
		expect(isMethodEntry({ name: 'render' })).toBe(true)
		expect(isMethodEntry({ name: 'render', summary: 'Renders the widget.' })).toBe(true)
	})

	it('accepts every real extracted entry', () => {
		const document = createMarkdown(requireText(FIXTURES, 'good/guides/src/widget.md')).document
		for (const group of extractMethods(document)) {
			for (const entry of group.methods) expect(isMethodEntry(entry)).toBe(true)
		}
	})

	it('rejects a missing name', () => {
		expect(isMethodEntry({ summary: 'Renders the widget.' })).toBe(false)
	})

	it('rejects an extra key', () => {
		expect(isMethodEntry({ name: 'render', extra: true })).toBe(false)
	})

	it('never throws on adversarial input', () => {
		expect(isMethodEntry(null)).toBe(false)
		expect(isMethodEntry([])).toBe(false)
	})
})

describe('isSourceExample', () => {
	it('accepts a block with and without its title and language', () => {
		expect(isSourceExample({ name: 'render', code: 'widget.render()' })).toBe(true)
		expect(
			isSourceExample({
				name: 'render',
				title: 'Render a widget',
				code: 'widget.render()',
				language: 'ts',
			}),
		).toBe(true)
	})

	it('rejects a block with no code', () => {
		expect(isSourceExample({ name: 'render' })).toBe(false)
	})

	it('never throws on adversarial input', () => {
		expect(isSourceExample(undefined)).toBe(false)
		expect(isSourceExample('render')).toBe(false)
	})
})

describe('isDrift', () => {
	it('accepts a drift naming one side and a drift naming both', () => {
		expect(
			isDrift({ key: 'class Widget', category: 'summary', source: 'Represents a widget.' }),
		).toBe(true)
		expect(
			isDrift({
				key: 'class Widget',
				category: 'summary',
				guide: 'A widget.',
				source: 'A widget!',
			}),
		).toBe(true)
	})

	it('accepts a drift naming neither side', () => {
		expect(isDrift({ key: 'class Widget', category: 'example' })).toBe(true)
	})

	it('rejects a drift with no key', () => {
		expect(isDrift({ guide: 'A widget.' })).toBe(false)
	})

	it('never throws on adversarial input', () => {
		expect(isDrift(null)).toBe(false)
		expect(isDrift(0)).toBe(false)
	})
})
