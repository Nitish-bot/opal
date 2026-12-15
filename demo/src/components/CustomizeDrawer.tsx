import { isAddress } from '@solana/kit'
import { useEffect } from 'react'
import {
	getMajorityThreshold,
	isSlotSelected,
} from '../../../workflow/answer-question/opal'
import {
	MAX_ATTEMPT_INTERVAL,
	MAX_OUTCOME_COUNT,
	MAX_PANEL_MEMBERS,
	MAX_REVIEW_WINDOW,
	MAX_SPECIFICATION_LENGTH,
	MIN_ATTEMPT_INTERVAL,
	MIN_DEADLINE_AFTER_ASK_TIME,
	MIN_MINIMUM_CONFIDENCE,
	MIN_OUTCOME_COUNT,
	MIN_REVIEW_WINDOW,
} from '../../../workflow/answer-question/opal-client'
import { parseSpecification } from '../../../workflow/answer-question/specification'
import type { HealthResponse } from '../lib/api'
import {
	type CustomSpecificationDraft,
	DEFAULT_DEADLINE_SECONDS,
	type StepConfigurationDraft,
	truncateAddress,
} from '../lib/types'
import { formatConfidenceBps } from '../shared/opal'
import { PRESETS, type PresetId, type RouteKind } from '../shared/presets'
import { StrokeIcon } from './StrokeIcon'

type CustomizeDrawerProps = {
	open: boolean
	onClose: () => void
	routeKind: RouteKind
	health: HealthResponse | null
	selectedPreset: PresetId | 'custom'
	onClonePresetToCustom: () => void
	customDraft: CustomSpecificationDraft
	onChangeCustomDraft: (draft: CustomSpecificationDraft) => void
	stepConfig: StepConfigurationDraft
	onChangeStepConfig: (next: StepConfigurationDraft) => void
	defaultSignerAddress: string | null
	onResetDefaults: () => void
}

const textEncoder = new TextEncoder()

export function CustomizeDrawer({
	open,
	onClose,
	routeKind,
	health,
	selectedPreset,
	onClonePresetToCustom,
	customDraft,
	onChangeCustomDraft,
	stepConfig,
	onChangeStepConfig,
	defaultSignerAddress,
	onResetDefaults,
}: CustomizeDrawerProps) {
	useEffect(() => {
		if (!open) return
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') onClose()
		}
		window.addEventListener('keydown', onKeyDown)
		return () => window.removeEventListener('keydown', onKeyDown)
	}, [open, onClose])

	if (!open) return null

	const isPanelRoute = routeKind !== 'TrustedAttester'
	const panelMembers = health?.panelMembers ?? []
	const currentMask = stepConfig.panelMembersMask ?? health?.defaultPanelMembers ?? 0

	const selectedSlots = panelMembers.filter((m) => isSlotSelected(currentMask, m.slot))
	const selectedCount = Math.max(1, selectedSlots.length)
	const minThreshold = getMajorityThreshold(selectedCount)
	const maxThreshold = selectedCount
	const activeThreshold = Math.min(
		maxThreshold,
		Math.max(minThreshold, stepConfig.threshold ?? minThreshold),
	)

	const toggleMemberSlot = (slot: number) => {
		const currentlyOn = isSlotSelected(currentMask, slot)
		let nextMask = currentlyOn ? currentMask & ~(1 << slot) : currentMask | (1 << slot)
		const nextCount = panelMembers.filter((m) => isSlotSelected(nextMask, m.slot)).length
		if (nextCount < 1 || nextCount > MAX_PANEL_MEMBERS) return
		const nextMin = getMajorityThreshold(nextCount)
		const nextThreshold = Math.min(nextCount, Math.max(nextMin, activeThreshold))
		onChangeStepConfig({
			...stepConfig,
			panelMembersMask: nextMask,
			threshold: nextThreshold,
		})
	}

	// Canonical JSON byte meter + parseSpecification check when editing Custom
	const activeSpec =
		selectedPreset === 'custom'
			? {
					version: 1 as const,
					title: customDraft.title,
					outcomes: customDraft.outcomes.map((o) =>
						o.description && o.description.trim() !== ''
							? { name: o.name, description: o.description }
							: { name: o.name },
					),
					rules: customDraft.rules,
				}
			: PRESETS[selectedPreset].specification

	const serializedBytes = textEncoder.encode(JSON.stringify(activeSpec))
	const byteLength = serializedBytes.length
	const byteRatio = Math.min(100, Math.round((byteLength / MAX_SPECIFICATION_LENGTH) * 100))
	const specCheck =
		byteLength > MAX_SPECIFICATION_LENGTH
			? { success: false as const, error: `Exceeds ${MAX_SPECIFICATION_LENGTH}-byte limit (${byteLength} bytes)` }
			: parseSpecification(serializedBytes)

	const customAddressToCheck =
		routeKind === 'ReviewedPanel'
			? stepConfig.reviewerAddress.trim()
			: routeKind === 'TrustedAttester'
				? stepConfig.attesterAddress.trim()
				: ''
	const addressValid = customAddressToCheck === '' || isAddress(customAddressToCheck)

	return (
		<div
			className="drawer-backdrop"
			role="presentation"
			onClick={(event) => {
				if (event.target === event.currentTarget) onClose()
			}}
		>
			<div className="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="customize-title">
				<div className="drawer-header">
					<div>
						<h2 id="customize-title" style={{ fontSize: 'var(--text-xl)' }}>
							Customize Question
						</h2>
						<p className="field-hint">
							Adjust the Specification, Step configuration, and Deadline.
						</p>
					</div>
					<button
						type="button"
						className="pill-btn compact"
						onClick={onClose}
						aria-label="Close customize drawer"
					>
						<StrokeIcon name="close" size={16} />
					</button>
				</div>

				<div className="drawer-body">
					{/* ── Specification Section ───────────────────────────────── */}
					<div className="field-group">
						<div className="field-label">
							<span>Specification</span>
							{selectedPreset !== 'custom' && (
								<button
									type="button"
									className="pill-btn secondary compact"
									onClick={onClonePresetToCustom}
								>
									<StrokeIcon name="edit" size={14} />
									<span>Edit as custom</span>
								</button>
							)}
						</div>

						{selectedPreset !== 'custom' ? (
							<div className="notice-box">
								<StrokeIcon name="file" size={18} />
								<div>
									<strong>{PRESETS[selectedPreset].label}</strong> — using this preset Specification. Click{' '}
									<strong>Edit as custom</strong> to modify the Title, Outcomes, or Rules.
								</div>
							</div>
						) : (
							<>
								<div className="field-group">
									<label className="field-label" htmlFor="spec-title-input">
										<span>Title</span>
										<span className="field-hint">{[...customDraft.title.trim()].length}/200 chars</span>
									</label>
									<input
										id="spec-title-input"
										type="text"
										className="text-input"
										value={customDraft.title}
										onChange={(event) =>
											onChangeCustomDraft({ ...customDraft, title: event.target.value })
										}
										placeholder="Who won the 2026 FIFA World Cup?"
									/>
								</div>

								<div className="field-group">
									<div className="field-label">
										<span>
											Outcomes ({customDraft.outcomes.length}/{MAX_OUTCOME_COUNT})
										</span>
										<button
											type="button"
											className="chip-btn"
											disabled={customDraft.outcomes.length >= MAX_OUTCOME_COUNT}
											onClick={() =>
												onChangeCustomDraft({
													...customDraft,
													outcomes: [...customDraft.outcomes, { name: '' }],
												})
											}
										>
											<StrokeIcon name="add" size={14} /> Add Outcome
										</button>
									</div>

									{customDraft.outcomes.map((outcome, index) => (
										<div key={index} className="outcome-editor-row">
											<input
												type="text"
												className="text-input"
												aria-label={`Outcome ${index + 1} name`}
												placeholder={`Outcome ${index}`}
												value={outcome.name}
												onChange={(event) => {
													const next = [...customDraft.outcomes]
													next[index] = { ...next[index], name: event.target.value }
													onChangeCustomDraft({ ...customDraft, outcomes: next })
												}}
											/>
											<input
												type="text"
												className="text-input outcome-desc-input"
												aria-label={`Outcome ${index + 1} description`}
												placeholder="Description (optional)"
												value={outcome.description ?? ''}
												onChange={(event) => {
													const next = [...customDraft.outcomes]
													next[index] = { ...next[index], description: event.target.value }
													onChangeCustomDraft({ ...customDraft, outcomes: next })
												}}
											/>
											<button
												type="button"
												className="pill-btn compact"
												aria-label={`Remove Outcome ${index + 1}`}
												disabled={customDraft.outcomes.length <= MIN_OUTCOME_COUNT}
												onClick={() => {
													if (customDraft.outcomes.length <= MIN_OUTCOME_COUNT) return
													const next = customDraft.outcomes.filter((_, i) => i !== index)
													onChangeCustomDraft({ ...customDraft, outcomes: next })
												}}
											>
												<StrokeIcon name="delete" size={15} />
											</button>
										</div>
									))}
								</div>

								<div className="field-group">
									<label className="field-label" htmlFor="spec-rules-input">
										<span>Rules</span>
									</label>
									<textarea
										id="spec-rules-input"
										className="text-area"
										value={customDraft.rules}
										onChange={(event) =>
											onChangeCustomDraft({ ...customDraft, rules: event.target.value })
										}
										placeholder="Specify authoritative sources and edge-case rules."
									/>
								</div>

								<div className="field-group">
									<div className="field-label">
										<span>Specification size</span>
										<span className="mono" style={{ fontSize: '0.78rem' }}>
											{byteLength} / {MAX_SPECIFICATION_LENGTH} bytes
										</span>
									</div>
									<div className="byte-meter" aria-hidden="true">
										<div
											className={`byte-meter-fill${byteLength > MAX_SPECIFICATION_LENGTH ? ' over' : ''}`}
											style={{ width: `${byteRatio}%` }}
										/>
									</div>
									{!specCheck.success && (
										<div className="notice-box error" role="alert">
											<StrokeIcon name="alert" size={16} />
											<span>{specCheck.error}</span>
										</div>
									)}
								</div>
							</>
						)}
					</div>

					{/* ── Panel Step configuration ────────────────────────────── */}
					{isPanelRoute && (
						<>
							<div className="field-group">
								<div className="field-label">
									<span>Panel members</span>
									<span className="field-hint">
										Select 1 to {MAX_PANEL_MEMBERS} open members
									</span>
								</div>
								<div className="member-toggle-list">
									{panelMembers.map((member) => {
										const checked = isSlotSelected(currentMask, member.slot)
										const canToggle =
											member.open &&
											!(checked && selectedSlots.length <= 1) &&
											!(!checked && selectedSlots.length >= MAX_PANEL_MEMBERS)
										return (
											<label key={member.slot} className="member-toggle">
												<span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
													<input
														type="checkbox"
														checked={checked}
														disabled={!canToggle}
														onChange={() => toggleMemberSlot(member.slot)}
													/>
													<span className="mono" style={{ fontSize: '0.85rem' }}>
														{member.name}
													</span>
												</span>
												<span className="field-hint">
													slot {member.slot} · {member.open ? 'open' : 'closed'}
												</span>
											</label>
										)
									})}
								</div>
							</div>

							<div className="field-group">
								<div className="field-label">
									<span>Threshold</span>
									<span className="field-hint">
										Majority ({minThreshold}) up to {maxThreshold}
									</span>
								</div>
								<div className="stepper">
									<button
										type="button"
										className="pill-btn compact"
										disabled={activeThreshold <= minThreshold}
										onClick={() =>
											onChangeStepConfig({
												...stepConfig,
												threshold: Math.max(minThreshold, activeThreshold - 1),
											})
										}
									>
										−
									</button>
									<span className="mono" style={{ minWidth: '4rem', textAlign: 'center' }}>
										{activeThreshold} / {selectedCount}
									</span>
									<button
										type="button"
										className="pill-btn compact"
										disabled={activeThreshold >= maxThreshold}
										onClick={() =>
											onChangeStepConfig({
												...stepConfig,
												threshold: Math.min(maxThreshold, activeThreshold + 1),
											})
										}
									>
										+
									</button>
								</div>
							</div>

							<div className="field-group">
								<label className="field-label" htmlFor="min-confidence-range">
									<span>Minimum confidence</span>
									<span className="mono" style={{ fontSize: '0.85rem' }}>
										{formatConfidenceBps(stepConfig.minimumConfidence)} ({stepConfig.minimumConfidence} bps)
									</span>
								</label>
								<input
									id="min-confidence-range"
									type="range"
									min={MIN_MINIMUM_CONFIDENCE}
									max={10000}
									step={100}
									value={stepConfig.minimumConfidence}
									onChange={(event) =>
										onChangeStepConfig({
											...stepConfig,
											minimumConfidence: Number(event.target.value),
										})
									}
								/>
							</div>

							<div className="field-group">
								<label className="field-label" htmlFor="attempt-interval-input">
									<span>Attempt interval (seconds)</span>
									<span className="field-hint">0s default for Demo</span>
								</label>
								<div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
									{[0, 60, 43200].map((val) => (
										<button
											key={val}
											type="button"
											className="chip-btn"
											aria-pressed={stepConfig.attemptIntervalSeconds === val}
											onClick={() =>
												onChangeStepConfig({ ...stepConfig, attemptIntervalSeconds: val })
											}
										>
											{val === 0 ? '0s' : val === 60 ? '60s' : '12h'}
										</button>
									))}
									<input
										id="attempt-interval-input"
										type="number"
										className="text-input mono"
										style={{ width: '8rem' }}
										min={Number(MIN_ATTEMPT_INTERVAL)}
										max={Number(MAX_ATTEMPT_INTERVAL)}
										value={stepConfig.attemptIntervalSeconds}
										onChange={(event) => {
											const parsed = Math.max(
												Number(MIN_ATTEMPT_INTERVAL),
												Math.min(Number(MAX_ATTEMPT_INTERVAL), Number(event.target.value) || 0),
											)
											onChangeStepConfig({ ...stepConfig, attemptIntervalSeconds: parsed })
										}}
									/>
								</div>
							</div>
						</>
					)}

					{/* ── Review Step configuration ───────────────────────────── */}
					{routeKind === 'ReviewedPanel' && (
						<>
							<div className="field-group">
								<label className="field-label" htmlFor="review-window-input">
									<span>Review window (seconds)</span>
									<span className="field-hint">60s default in Demo</span>
								</label>
								<div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
									{[30, 60, 300].map((val) => (
										<button
											key={val}
											type="button"
											className="chip-btn"
											aria-pressed={stepConfig.reviewWindowSeconds === val}
											onClick={() =>
												onChangeStepConfig({ ...stepConfig, reviewWindowSeconds: val })
											}
										>
											{val < 60 ? `${val}s` : `${val / 60}m`}
										</button>
									))}
									<input
										id="review-window-input"
										type="number"
										className="text-input mono"
										style={{ width: '8rem' }}
										min={Number(MIN_REVIEW_WINDOW)}
										max={Number(MAX_REVIEW_WINDOW)}
										value={stepConfig.reviewWindowSeconds}
										onChange={(event) => {
											const parsed = Math.max(
												Number(MIN_REVIEW_WINDOW),
												Math.min(Number(MAX_REVIEW_WINDOW), Number(event.target.value) || 0),
											)
											onChangeStepConfig({ ...stepConfig, reviewWindowSeconds: parsed })
										}}
									/>
								</div>
							</div>

							<label className="toggle-row">
								<span>
									<strong>Allow Reviewer to Overrule</strong>
									<div className="field-hint">
										Reviewer can pick a replacement Outcome while Answered.
									</div>
								</span>
								<input
									type="checkbox"
									checked={stepConfig.reviewerCanOverrule}
									onChange={(event) =>
										onChangeStepConfig({
											...stepConfig,
											reviewerCanOverrule: event.target.checked,
										})
									}
								/>
							</label>

							<div className="field-group">
								<label className="field-label" htmlFor="reviewer-address-input">
									<span>Custom Reviewer address</span>
									<span className="field-hint">
										Blank uses {defaultSignerAddress ? truncateAddress(defaultSignerAddress) : 'current signer'}
									</span>
								</label>
								<input
									id="reviewer-address-input"
									type="text"
									className="text-input mono"
									placeholder={defaultSignerAddress ?? 'Solana address'}
									value={stepConfig.reviewerAddress}
									onChange={(event) =>
										onChangeStepConfig({ ...stepConfig, reviewerAddress: event.target.value })
									}
								/>
								{!addressValid && (
									<div className="notice-box error" role="alert">
										<StrokeIcon name="alert" size={16} />
										<span>Must be a valid Solana address.</span>
									</div>
								)}
							</div>
						</>
					)}

					{/* ── Attest Step configuration ───────────────────────────── */}
					{routeKind === 'TrustedAttester' && (
						<div className="field-group">
							<label className="field-label" htmlFor="attester-address-input">
								<span>Custom Attester address</span>
								<span className="field-hint">
									Blank uses {defaultSignerAddress ? truncateAddress(defaultSignerAddress) : 'current signer'}
								</span>
							</label>
							<input
								id="attester-address-input"
								type="text"
								className="text-input mono"
								placeholder={defaultSignerAddress ?? 'Solana address'}
								value={stepConfig.attesterAddress}
								onChange={(event) =>
									onChangeStepConfig({ ...stepConfig, attesterAddress: event.target.value })
								}
							/>
							{!addressValid && (
								<div className="notice-box error" role="alert">
									<StrokeIcon name="alert" size={16} />
									<span>Must be a valid Solana address.</span>
								</div>
							)}
						</div>
					)}

					{/* ── Deadline selector ───────────────────────────────────── */}
					<div className="field-group">
						<label className="field-label" htmlFor="deadline-input">
							<span>Deadline after Ask time</span>
							<span className="field-hint">Use 2 min to test Void after deadline</span>
						</label>
						<div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
							{[
								{ label: '2 min', value: 120 },
								{ label: '1 hour', value: 3600 },
								{ label: '7 days', value: DEFAULT_DEADLINE_SECONDS },
							].map((preset) => (
								<button
									key={preset.value}
									type="button"
									className="chip-btn"
									aria-pressed={stepConfig.deadlineOffsetSeconds === preset.value}
									onClick={() =>
										onChangeStepConfig({ ...stepConfig, deadlineOffsetSeconds: preset.value })
									}
								>
									{preset.label}
								</button>
							))}
							<input
								id="deadline-input"
								type="number"
								className="text-input mono"
								style={{ width: '9rem' }}
								min={Number(MIN_DEADLINE_AFTER_ASK_TIME)}
								value={stepConfig.deadlineOffsetSeconds}
								onChange={(event) => {
									const parsed = Math.max(
										Number(MIN_DEADLINE_AFTER_ASK_TIME),
										Number(event.target.value) || DEFAULT_DEADLINE_SECONDS,
									)
									onChangeStepConfig({ ...stepConfig, deadlineOffsetSeconds: parsed })
								}}
							/>
						</div>
					</div>
				</div>

				<div className="drawer-footer">
					<button type="button" className="pill-btn compact" onClick={onResetDefaults}>
						Reset defaults
					</button>
					<button type="button" className="pill-btn primary compact" onClick={onClose}>
						Done
					</button>
				</div>
			</div>
		</div>
	)
}
