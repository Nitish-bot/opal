import { hmac } from '@noble/hashes/hmac.js'
import { sha256 } from '@noble/hashes/sha2.js'

const textEncoder = new TextEncoder()
const BASE64URL_32_REGEX = /^[A-Za-z0-9_-]{43}$/

const computeCreatorMac = (questionAddress: string, keypairBytes: Uint8Array): Uint8Array =>
	hmac(sha256, keypairBytes.subarray(0, 32), textEncoder.encode(`opal-demo-creator-token-v1:${questionAddress}`))

const toBase64Url = (bytes: Uint8Array): string => {
	let binary = ''
	for (const byte of bytes) {
		binary += String.fromCharCode(byte)
	}
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const fromBase64Url32 = (token: string): Uint8Array | null => {
	if (!BASE64URL_32_REGEX.test(token)) {
		return null
	}
	const base64 = `${token.replace(/-/g, '+').replace(/_/g, '/')}=`
	const binary = atob(base64)
	if (binary.length !== 32) {
		return null
	}
	const bytes = new Uint8Array(32)
	for (let i = 0; i < 32; i++) {
		bytes[i] = binary.charCodeAt(i)
	}
	return bytes
}

/** Signs a per-Question capability token authorizing Demo Reviewer and Attester actions. */
export const signCreatorToken = (questionAddress: string, keypairBytes: Uint8Array): string =>
	toBase64Url(computeCreatorMac(questionAddress, keypairBytes))

/** Verifies a per-Question creator token in constant time against the sponsor keypair. */
export const verifyCreatorToken = (questionAddress: string, token: string, keypairBytes: Uint8Array): boolean => {
	const provided = fromBase64Url32(token)
	if (!provided) {
		return false
	}
	const expected = computeCreatorMac(questionAddress, keypairBytes)
	let diff = 0
	for (let i = 0; i < expected.length; i++) {
		diff |= provided[i] ^ expected[i]
	}
	return diff === 0
}
