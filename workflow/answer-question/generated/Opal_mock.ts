// Code generated — DO NOT EDIT.
import { addSolanaContractMock, type SolanaContractMock, type SolanaMock } from '@chainlink/cre-sdk/test'

import { OPAL_PROGRAM_ID } from './Opal'

export type OpalMock = SolanaContractMock

/**
 * Registers a Opal program mock on a SolanaMock instance.
 * The Solana CRE capability is write-only, so the mock routes writeReport
 * calls targeting this program's ID; set the returned mock's writeReport
 * property to define the reply.
 */
export function newOpalMock(
  solanaMock: SolanaMock,
  programId: string | Uint8Array = OPAL_PROGRAM_ID,
): OpalMock {
  return addSolanaContractMock(solanaMock, { programId })
}
