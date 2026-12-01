import {
	EXPORT_KEYWORDS,
	driftShape,
	isExportKeyword,
	manifestEntryShape,
	methodEntryShape,
	methodGroupShape,
	sourceExampleShape,
	surfaceSymbolShape,
} from '@src/core'
import { createContract, isArray, isString, seededRandom } from '@orkestrel/contract'
import { describe, expect, it } from 'vitest'
import { TEST_SEED } from '../../setup.js'

// The ContractShape blueprints — surfaceSymbolShape, methodEntryShape,
// sourceExampleShape, driftShape, methodGroupShape, manifestEntryShape — each
// compiled (through createContract) into a guard / parser / schema / generator
// that must agree in lockstep
// (.claude/rules/patterns.md § Validation and contracts).

describe('surfaceSymbolShape', () => {
	const contract = createContract(surfaceSymbolShape)

	it('accepts and preserves an optional string signature and rejects a non-string', () => {
		const symbol = { name: 'Widget', keyword: 'class', signature: '`new () => WidgetInterface`' }
		expect(contract.is(symbol)).toBe(true)
		expect(contract.parse(symbol)).toEqual(symbol)
		expect(contract.schema.properties?.signature?.type).toBe('string')
		expect(contract.schema.required).toEqual(['name', 'keyword'])
		expect(contract.is({ ...symbol, signature: 42 })).toBe(false)
	})

	it('is: accepts a well-formed value', () => {
		expect(contract.is({ name: 'Widget', keyword: 'class' })).toBe(true)
	})

	it('is: rejects a wrong keyword literal', () => {
		expect(contract.is({ name: 'Widget', keyword: 'enum' })).toBe(false)
	})

	it('`schema` defines a closed object with a name string and a keyword literal enum', () => {
		expect(contract.schema.type).toBe('object')
		expect(contract.schema.required).toEqual(['name', 'keyword'])
		expect(contract.schema.additionalProperties).toBe(false)
		expect(contract.schema.properties?.name?.type).toBe('string')
		expect(contract.schema.properties?.keyword?.enum).toEqual(EXPORT_KEYWORDS)
	})

	it('is: agrees with isExportKeyword on every declared keyword and on a non-member', () => {
		for (const keyword of EXPORT_KEYWORDS) {
			expect(isExportKeyword(keyword)).toBe(true)
			expect(contract.is({ name: 'Widget', keyword })).toBe(true)
		}
		expect(isExportKeyword('enum')).toBe(false)
		expect(contract.is({ name: 'Widget', keyword: 'enum' })).toBe(false)
	})

	it('`generate` round-trips through is and parse', () => {
		const value = contract.generate(seededRandom(TEST_SEED))
		expect(contract.is(value)).toBe(true)
		expect(contract.parse(value)).toEqual(value)
	})

	it('`generate` produces deterministic output per seed', () => {
		const a = contract.generate(seededRandom(TEST_SEED))
		const b = contract.generate(seededRandom(TEST_SEED))
		const c = contract.generate(seededRandom(TEST_SEED + 1))
		expect(a).toEqual(b)
		expect(a).not.toEqual(c)
	})

	it('`parse` rejects an invalid value', () => {
		expect(contract.parse({ name: 'Widget' })).toBeUndefined()
	})
})

describe('methodGroupShape', () => {
	const contract = createContract(methodGroupShape)

	it('is: accepts a well-formed value', () => {
		expect(contract.is({ interface: 'WidgetInterface', methods: [{ name: 'inspect' }] })).toBe(true)
	})

	it('is: rejects a non-array methods field', () => {
		expect(contract.is({ interface: 'WidgetInterface', methods: 'inspect' })).toBe(false)
	})

	it('`schema` defines a closed object with an interface string and a methods entry array', () => {
		expect(contract.schema.type).toBe('object')
		expect(contract.schema.required).toEqual(['interface', 'methods'])
		expect(contract.schema.additionalProperties).toBe(false)
		expect(contract.schema.properties?.interface?.type).toBe('string')
		expect(contract.schema.properties?.methods?.type).toBe('array')
	})

	it('`generate` round-trips through is and parse, deterministically', () => {
		const a = contract.generate(seededRandom(TEST_SEED))
		const b = contract.generate(seededRandom(TEST_SEED))
		expect(contract.is(a)).toBe(true)
		expect(contract.parse(a)).toEqual(a)
		expect(a).toEqual(b)
	})

	it('`parse` rejects a missing required field', () => {
		expect(contract.parse({ interface: 'WidgetInterface' })).toBeUndefined()
	})
})

describe('manifestEntryShape', () => {
	const contract = createContract(manifestEntryShape)

	it('is: accepts a single-string source', () => {
		expect(
			contract.is({ concept: 'X', spec: 'x.md', source: 'src/core', tests: 'tests/src/core' }),
		).toBe(true)
	})

	it('is: accepts a multi-directory source array', () => {
		expect(
			contract.is({
				concept: 'X',
				spec: 'x.md',
				source: ['src/core', 'src/browser'],
				tests: 'tests/src/core',
			}),
		).toBe(true)
	})

	it('is: rejects a numeric source', () => {
		expect(contract.is({ concept: 'X', spec: 'x.md', source: 1, tests: 't' })).toBe(false)
	})

	it('`schema` defines a closed object with a union-typed source', () => {
		expect(contract.schema.type).toBe('object')
		expect(contract.schema.required).toEqual(['concept', 'spec', 'source', 'tests'])
		expect(contract.schema.additionalProperties).toBe(false)
		expect(
			contract.schema.properties?.source?.anyOf ?? contract.schema.properties?.source?.oneOf,
		).toBeDefined()
	})

	it('`generate` produces either a string or an array for GuideModule and satisfies is()', () => {
		const observations = Array.from({ length: 50 }, (_, index) => {
			const value = contract.generate(seededRandom(TEST_SEED + index))
			expect(contract.is(value)).toBe(true)
			return { string: isString(value.source), array: isArray(value.source) }
		})

		expect(observations.some((value) => value.string || value.array)).toBe(true)
	})

	it('`generate` produces deterministic output per seed', () => {
		const a = contract.generate(seededRandom(TEST_SEED))
		const b = contract.generate(seededRandom(TEST_SEED))
		expect(a).toEqual(b)
	})

	it('`parse` round-trips a valid value to a structurally-equal rebuilt value', () => {
		const input = { concept: 'X', spec: 'x.md', source: 'src/core', tests: 'tests/src/core' }
		expect(contract.parse(input)).toEqual(input)
	})

	it('`parse` rejects an invalid value', () => {
		expect(contract.parse({ concept: 1 })).toBeUndefined()
	})
})

describe('methodEntryShape', () => {
	const contract = createContract(methodEntryShape)

	it('is: accepts a well-formed value with and without its summary', () => {
		expect(contract.is({ name: 'render' })).toBe(true)
		expect(contract.is({ name: 'render', summary: 'Renders the widget.' })).toBe(true)
	})

	it('is: rejects a summary of the wrong type', () => {
		expect(contract.is({ name: 'render', summary: 1 })).toBe(false)
	})

	it('`schema` requires the name alone', () => {
		expect(contract.schema.required).toEqual(['name'])
		expect(contract.schema.additionalProperties).toBe(false)
	})

	it('`generate` round-trips through is and parse, deterministically', () => {
		const a = contract.generate(seededRandom(TEST_SEED))
		const b = contract.generate(seededRandom(TEST_SEED))
		expect(contract.is(a)).toBe(true)
		expect(contract.parse(a)).toEqual(a)
		expect(a).toEqual(b)
	})

	it('`parse` rejects a missing required field', () => {
		expect(contract.parse({ summary: 'Renders the widget.' })).toBeUndefined()
	})
})

describe('sourceExampleShape', () => {
	const contract = createContract(sourceExampleShape)

	it('is: accepts a block with and without its title and language', () => {
		expect(contract.is({ name: 'render', code: 'widget.render()' })).toBe(true)
		expect(
			contract.is({
				name: 'render',
				title: 'Render a widget',
				code: 'widget.render()',
				language: 'ts',
			}),
		).toBe(true)
	})

	it('is: rejects a block with no code', () => {
		expect(contract.is({ name: 'render' })).toBe(false)
	})

	it('`schema` requires the name and the code', () => {
		expect(contract.schema.required).toEqual(['name', 'code'])
		expect(contract.schema.additionalProperties).toBe(false)
	})

	it('`generate` round-trips through is and parse, deterministically', () => {
		const a = contract.generate(seededRandom(TEST_SEED))
		const b = contract.generate(seededRandom(TEST_SEED))
		expect(contract.is(a)).toBe(true)
		expect(contract.parse(a)).toEqual(a)
		expect(a).toEqual(b)
	})
})

describe('driftShape', () => {
	const contract = createContract(driftShape)

	it('is: accepts a drift naming one side and a drift naming both', () => {
		expect(
			contract.is({ key: 'class Widget', category: 'summary', source: 'Represents a widget.' }),
		).toBe(true)
		expect(
			contract.is({
				key: 'class Widget',
				category: 'summary',
				guide: 'A widget.',
				source: 'A widget!',
			}),
		).toBe(true)
	})

	it('is: rejects a drift with no key', () => {
		expect(contract.is({ guide: 'A widget.' })).toBe(false)
	})

	it('`schema` requires the key and category', () => {
		expect(contract.schema.required).toEqual(['key', 'category'])
		expect(contract.schema.additionalProperties).toBe(false)
	})

	it('`generate` round-trips through is and parse, deterministically', () => {
		const a = contract.generate(seededRandom(TEST_SEED))
		const b = contract.generate(seededRandom(TEST_SEED))
		expect(contract.is(a)).toBe(true)
		expect(contract.parse(a)).toEqual(a)
		expect(a).toEqual(b)
	})
})
