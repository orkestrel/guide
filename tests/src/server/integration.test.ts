import { fileURLToPath } from 'node:url'
import {
	appendMatrixConflict,
	collectMatrixOwed,
	dropMatrixRow,
	executeScenarios,
	filterMatrixDistinct,
	replaceMatrixOutcome,
	replaceMatrixWhy,
	scanMatrix,
	scanMatrixCases,
	scanMatrixConflicts,
	scanMatrixIdle,
	scanMatrixSilent,
	scanMatrixSpoken,
	scanMatrixTransitions,
	scanMatrixUnlisted,
} from '@orkestrel/test'
import { readMatrix } from '@orkestrel/test/server'
import { describe, expect, it } from 'vitest'
import {
	cloneMatrixCaseWithObserved,
	collectGuideMatrixCases,
	collectParityLifecycleCases,
	collectParityRewriteCases,
	createParityScenarioContext,
	GUIDE_MATRIX_SURFACES,
	GUIDE_PARITY_SCENARIOS,
	GUIDE_SPOKEN_RULES,
	PARITY_LIFECYCLE_AUTHORITIES,
	PARITY_LIFECYCLE_EVENTS,
	PARITY_LIFECYCLE_STATES,
	PARITY_REWRITE_CATEGORIES,
	PARITY_REWRITE_DIRECTIONS,
	PARITY_SIDE_PRESENCE,
} from '../../setupServer.js'

const MATRIX_DIRECTORY = fileURLToPath(new URL('../../fixtures/matrices', import.meta.url))
const GUIDE_MATRIX = readMatrix(MATRIX_DIRECTORY, 'guide')
const LIFECYCLE_GUARDS = PARITY_LIFECYCLE_AUTHORITIES.map((authority) => ({
	surface: 'parityLifecycle',
	authority,
}))

describe('integration — guide parity decision matrix', () => {
	it('passes structural and static conflict scans across ruled and today views', () => {
		expect(GUIDE_MATRIX.rows).toHaveLength(17)
		expect(GUIDE_MATRIX.findings).toEqual([])
		expect(scanMatrix(GUIDE_MATRIX)).toEqual([])
		expect(scanMatrixConflicts(GUIDE_MATRIX.rows, 'ruled')).toEqual([])
		expect(scanMatrixConflicts(GUIDE_MATRIX.rows, 'today')).toEqual([])
		expect(collectMatrixOwed([GUIDE_MATRIX])).toEqual([])
	})

	it('proves convergence state-event completeness, determinism, reachability, and zero sinks', () => {
		expect(
			scanMatrixTransitions(GUIDE_MATRIX, {
				states: PARITY_LIFECYCLE_STATES,
				events: PARITY_LIFECYCLE_EVENTS,
				initial: ['drifted'],
				terminal: ['aligned'],
				guards: LIFECYCLE_GUARDS,
				time: 'ruled',
			}),
		).toEqual([])
		expect(
			scanMatrixTransitions(GUIDE_MATRIX, {
				states: PARITY_LIFECYCLE_STATES,
				events: PARITY_LIFECYCLE_EVENTS,
				initial: ['drifted'],
				terminal: ['aligned'],
				guards: LIFECYCLE_GUARDS,
				time: 'today',
			}),
		).toEqual([])
	})

	it('covers every declared surface, convergence, and rewrite catalog value', () => {
		expect(scanMatrixUnlisted(GUIDE_MATRIX, 'surface', GUIDE_MATRIX_SURFACES)).toEqual([])
		expect(scanMatrixUnlisted(GUIDE_MATRIX, 'from', PARITY_LIFECYCLE_STATES)).toEqual([])
		expect(scanMatrixUnlisted(GUIDE_MATRIX, 'event', PARITY_LIFECYCLE_EVENTS)).toEqual([])
		expect(scanMatrixUnlisted(GUIDE_MATRIX, 'authority', PARITY_LIFECYCLE_AUTHORITIES)).toEqual([])
		expect(scanMatrixUnlisted(GUIDE_MATRIX, 'direction', PARITY_REWRITE_DIRECTIONS)).toEqual([])
		expect(scanMatrixUnlisted(GUIDE_MATRIX, 'category', PARITY_REWRITE_CATEGORIES)).toEqual([])
		expect(scanMatrixUnlisted(GUIDE_MATRIX, 'guideSide', PARITY_SIDE_PRESENCE)).toEqual([])
		expect(scanMatrixUnlisted(GUIDE_MATRIX, 'sourceSide', PARITY_SIDE_PRESENCE)).toEqual([])
	})

	it('matches real Parity executions with zero silent or idle rows', () => {
		const lifecycleCases = filterMatrixDistinct(collectParityLifecycleCases())
		const rewriteCases = filterMatrixDistinct(collectParityRewriteCases())
		const cases = collectGuideMatrixCases()
		const subjects = cases.map((entry) => entry.subject)

		expect(cases).toHaveLength(28)
		expect(scanMatrixCases(GUIDE_MATRIX, cases, 'today')).toEqual([])
		expect(scanMatrixCases(GUIDE_MATRIX, cases, 'ruled')).toEqual([])
		expect(
			scanMatrixSilent(
				GUIDE_MATRIX,
				lifecycleCases.map((entry) => entry.subject),
				'to',
				'today',
			),
		).toEqual([])
		expect(scanMatrixSilent(GUIDE_MATRIX, subjects, 'outcome', 'today')).toEqual([])
		expect(scanMatrixSilent(GUIDE_MATRIX, subjects, 'change', 'today')).toEqual([])
		expect(
			scanMatrixSilent(
				GUIDE_MATRIX,
				rewriteCases.map((entry) => entry.subject),
				'outcome',
				'today',
			),
		).toEqual([])
		expect(scanMatrixIdle(GUIDE_MATRIX, subjects, 'today')).toEqual([])
		expect(scanMatrixIdle(GUIDE_MATRIX, subjects, 'ruled')).toEqual([])
	})

	it('grounds every prose rationale concept in its checked condition columns', () => {
		expect(scanMatrixSpoken(GUIDE_MATRIX, GUIDE_SPOKEN_RULES)).toEqual([])
	})

	it('executes sequential statechart scenarios against real Parity inventories', async () => {
		await expect(
			executeScenarios(GUIDE_PARITY_SCENARIOS, () => createParityScenarioContext('both')),
		).resolves.toBeUndefined()
	})
})

describe('integration — matrix planted-fault negative controls', () => {
	it('catches a dropped transition row through transition and case scanners', () => {
		const mutated = dropMatrixRow(GUIDE_MATRIX, 'guide-1')
		const transitionFindings = scanMatrixTransitions(mutated, {
			states: PARITY_LIFECYCLE_STATES,
			events: PARITY_LIFECYCLE_EVENTS,
			initial: ['drifted'],
			terminal: ['aligned'],
			guards: LIFECYCLE_GUARDS,
			time: 'ruled',
		})
		const caseFindings = scanMatrixCases(mutated, collectGuideMatrixCases(), 'today')

		expect(transitionFindings.some((finding) => finding.id === 'drifted/document')).toBe(true)
		expect(caseFindings.some((finding) => finding.rule === 'outcome')).toBe(true)
	})

	it('catches a planted conflicting outcome through scanMatrix', () => {
		const mutated = appendMatrixConflict(GUIDE_MATRIX, 'guide-1', 'outcome', 'refused', 'guide-999')
		const findings = scanMatrix(mutated)

		expect(findings.some((finding) => finding.rule === 'conflict')).toBe(true)
	})

	it('catches an unlisted catalog value through scanMatrixUnlisted', () => {
		const findings = scanMatrixUnlisted(GUIDE_MATRIX, 'category', [
			...PARITY_REWRITE_CATEGORIES,
			'tagline',
		])

		expect(findings.map((finding) => finding.id)).toEqual(['tagline'])
	})

	it('catches an unreachable state through scanMatrixTransitions', () => {
		const findings = scanMatrixTransitions(GUIDE_MATRIX, {
			states: [...PARITY_LIFECYCLE_STATES, 'orphaned'],
			events: PARITY_LIFECYCLE_EVENTS,
			initial: ['drifted'],
			terminal: ['aligned'],
			guards: LIFECYCLE_GUARDS,
			time: 'ruled',
		})

		expect(
			findings.some(
				(finding) =>
					finding.id === 'orphaned' && finding.detail === 'state is unreachable from initial',
			),
		).toBe(true)
	})

	it('catches a terminal-state exit through scanMatrixTransitions', () => {
		const mutated = replaceMatrixOutcome(GUIDE_MATRIX, 'guide-6', 'to', 'drifted')
		const findings = scanMatrixTransitions(mutated, {
			states: PARITY_LIFECYCLE_STATES,
			events: PARITY_LIFECYCLE_EVENTS,
			initial: ['drifted'],
			terminal: ['aligned'],
			guards: LIFECYCLE_GUARDS,
			time: 'ruled',
		})

		expect(
			findings.some(
				(finding) =>
					finding.id === 'aligned/document' &&
					finding.detail.includes('terminal state transitions to drifted'),
			),
		).toBe(true)
	})

	it('catches an ungrounded prose concept through scanMatrixSpoken', () => {
		const mutated = replaceMatrixWhy(
			GUIDE_MATRIX,
			'guide-9',
			'Converges to aligned without checking from state.',
		)
		const findings = scanMatrixSpoken(mutated, GUIDE_SPOKEN_RULES)

		expect(
			findings.some((finding) => finding.id === 'guide-9' && finding.rule === 'condition'),
		).toBe(true)
	})

	it('catches diverged subject outcomes through scanMatrixCases', () => {
		const cases = collectParityLifecycleCases()
		const target = cases.find((entry) => entry.label === 'drifted/document/both')
		expect(target).toBeDefined()

		const diverged =
			target !== undefined ? cloneMatrixCaseWithObserved(target, 'change', 'none') : undefined
		const findings =
			diverged !== undefined ? scanMatrixCases(GUIDE_MATRIX, [diverged], 'today') : []

		expect(
			findings.some(
				(finding) =>
					finding.id === 'guide-1' &&
					finding.rule === 'outcome' &&
					finding.detail.includes('change'),
			),
		).toBe(true)
	})
})
