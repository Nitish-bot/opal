// Code generated — DO NOT EDIT.
import {
  getArrayCodec,
  getBooleanCodec,
  getEnumCodec,
  getI64Codec,
  getNullableCodec,
  getStructCodec,
  getU32Codec,
  getU64Codec,
  getU8Codec,
} from '@solana/codecs'
import { getAddressCodec, type Address } from '@solana/addresses'
import {
  adaptTrigger,
  anchorCPILogTriggerConfig,
  bytesToBase64,
  bytesToHex,
  calculateAccountsHash,
  encodeBorshVecU32,
  encodeForwarderReport,
  prepareSolanaReportRequest,
  prepareSubkeyValue,
  type Runtime,
  type SolanaAccountMeta,
  SolanaClient,
  solanaAccountMetasToJson,
  solanaAddressToBytes,
  type SolanaComputeConfig,
  type SolanaDecodedLog,
  type SolanaFilterLogTriggerRequestJson,
  type SolanaLog,
  type SolanaLogTriggerOptions,
  type SolanaSubkeyConfigJson,
  type SolanaValueComparatorJson,
  type Trigger,
} from '@chainlink/cre-sdk'

export const OPAL_PROGRAM_ID = '9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji'

export const OPAL_IDL = {"address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji","metadata":{"name":"opal","version":"0.1.0","spec":"0.1.0","description":"Opal answers Questions for markets on Solana"},"instructions":[{"name":"create_question","discriminator":[222,74,49,30,160,220,179,27],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"settings","type":{"defined":{"name":"QuestionSettings"}}}]},{"name":"finalize","discriminator":[171,61,218,56,127,115,12,217],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"initialize_config","discriminator":[208,127,21,1,194,190,196,70],"accounts":[{"name":"upgrade_authority","writable":true,"signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"program","address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji"},{"name":"program_data"},{"name":"treasury"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"settings","type":{"defined":{"name":"ConfigSettings"}}}]},{"name":"on_report","docs":["Receives a report from Chainlink's forwarder, which calls it by Anchor's","discriminator for the name `on_report`."],"discriminator":[214,173,18,221,173,148,151,208],"accounts":[{"name":"forwarder_state"},{"name":"forwarder_authority","docs":["The forwarder's authority for Opal, a PDA that only the forwarder can","sign for."],"signer":true},{"name":"question","writable":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}}],"args":[{"name":"metadata","type":"bytes"},{"name":"report","type":"bytes"}]},{"name":"overrule","discriminator":[45,112,237,150,209,83,76,127],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[{"name":"outcome","type":"u8"}]},{"name":"request_attempt","discriminator":[52,201,65,190,198,238,93,115],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"update_config","discriminator":[29,158,252,191,10,83,219,99],"accounts":[{"name":"admin","signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"treasury"}],"args":[{"name":"settings","type":{"defined":{"name":"ConfigSettings"}}}]},{"name":"veto","discriminator":[190,152,69,226,61,150,107,215],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[]},{"name":"void_after_deadline","discriminator":[193,216,161,42,22,228,160,254],"accounts":[{"name":"question","writable":true}],"args":[]}],"accounts":[{"name":"Config","discriminator":[155,12,170,224,30,250,204,130]},{"name":"Question","discriminator":[111,22,150,220,181,122,118,127]}],"events":[{"name":"AnswerPosted","discriminator":[243,13,89,129,82,91,239,41]},{"name":"AttemptRequested","discriminator":[70,204,5,108,173,181,183,62]},{"name":"Finalized","discriminator":[4,77,242,80,20,152,247,252]},{"name":"Overruled","discriminator":[39,183,13,159,155,250,26,179]},{"name":"Vetoed","discriminator":[68,12,174,48,226,126,86,56]}],"errors":[{"code":6000,"name":"NotUpgradeAuthority","msg":"Only the program's upgrade authority can initialize the Config"},{"code":6001,"name":"NotAdmin","msg":"Only the Admin can update the Config"},{"code":6002,"name":"Overflow","msg":"A time, duration or count is too large"},{"code":6003,"name":"BeforeAskTime","msg":"Attempts can't be requested before the Question's Ask time"},{"code":6004,"name":"AtOrAfterDeadline","msg":"Attempts can't be requested at or after the Question's Deadline"},{"code":6005,"name":"QuestionNotPending","msg":"The Question isn't Pending"},{"code":6006,"name":"AttemptIntervalNotPassed","msg":"The Question's Attempt interval hasn't passed since its last counted Attempt"},{"code":6007,"name":"RequestStillOpen","msg":"Another Attempt request is still open"},{"code":6008,"name":"BeforeDeadline","msg":"A Question can't be voided before its Deadline"},{"code":6009,"name":"WrongForwarderState","msg":"The report didn't come from the forwarder state in the Config"},{"code":6010,"name":"WrongForwarderAuthority","msg":"The report wasn't signed by the forwarder's authority for Opal"},{"code":6011,"name":"InvalidReportMetadata","msg":"The report's metadata isn't the 64 bytes CRE sends"},{"code":6012,"name":"WrongWorkflowOwner","msg":"The report came from a workflow owner the Config doesn't trust"},{"code":6013,"name":"WrongWorkflowName","msg":"The report came from a workflow name the Config doesn't trust"},{"code":6014,"name":"InvalidReportPayload","msg":"The report's payload isn't 5 bytes: a request number, then an Answer"},{"code":6015,"name":"InvalidOutcomeCount","msg":"The Question's Outcome count is out of range"},{"code":6016,"name":"InvalidSpecificationLength","msg":"The Specification's byte length is out of range"},{"code":6017,"name":"InvalidDeadline","msg":"The Deadline is out of range"},{"code":6018,"name":"InvalidAttemptInterval","msg":"The Attempt interval is out of range"},{"code":6019,"name":"InvalidMinimumConfidence","msg":"The minimum confidence is out of range"},{"code":6020,"name":"ReviewWithoutReviewer","msg":"Overrule permission and a Review window need a Reviewer"},{"code":6021,"name":"InvalidReviewWindow","msg":"The Review window is out of range"},{"code":6022,"name":"NotReviewer","msg":"Only the Question's Reviewer can Veto or Overrule it"},{"code":6023,"name":"AnswerFinal","msg":"The Question's Answer is final"},{"code":6024,"name":"QuestionNotAnswered","msg":"The Question isn't Answered"},{"code":6025,"name":"OverruleNotAllowed","msg":"The Question's Reviewer isn't allowed to Overrule"},{"code":6026,"name":"InvalidOutcome","msg":"The Question has no Outcome at that index"},{"code":6027,"name":"ReviewWindowOpen","msg":"The Question's Review window hasn't ended"}],"types":[{"name":"AnswerPosted","type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"answer","docs":["An Outcome index, or `VOID_ANSWER`."],"type":"u8"},{"name":"decided_by","type":{"defined":{"name":"Decider"}}}]}},{"name":"AttemptRequested","docs":["Emitted when anyone requests an Attempt. The CRE workflow's Solana log","trigger starts one run for each."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"request_number","type":"u32"}]}},{"name":"Config","type":{"kind":"struct","fields":[{"name":"settings","type":{"defined":{"name":"ConfigSettings"}}},{"name":"bump","type":"u8"}]}},{"name":"ConfigSettings","type":{"kind":"struct","fields":[{"name":"admin","type":"pubkey"},{"name":"fee_mint","type":"pubkey"},{"name":"fee_amount","type":"u64"},{"name":"treasury","docs":["Token account of `fee_mint` that receives Fees."],"type":"pubkey"},{"name":"forwarder_program","type":"pubkey"},{"name":"forwarder_state","type":"pubkey"},{"name":"workflow_owner","type":{"array":["u8",20]}},{"name":"workflow_name","type":{"array":["u8",10]}}]}},{"name":"Decider","type":{"kind":"enum","variants":[{"name":"Panel"},{"name":"Reviewer"},{"name":"AttemptsExceeded"},{"name":"DeadlineExceeded"}]}},{"name":"Finalized","docs":["Emitted when anyone records an Answered Question as Resolved after its","Review window has ended."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}},{"name":"Overruled","docs":["Emitted when the Reviewer Overrules a Question, whose Answer is then the","Outcome at index `outcome`."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"outcome","type":"u8"}]}},{"name":"Question","docs":["A Question, at the PDA with seeds `question`, its creator and the creator's","64-bit ID. The creator and the state come first, at fixed offsets, so","indexers can filter on them."],"type":{"kind":"struct","fields":[{"name":"creator","type":"pubkey"},{"name":"state","type":{"defined":{"name":"QuestionState"}}},{"name":"id","type":"u64"},{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"reviewer","type":{"option":"pubkey"}},{"name":"reviewer_can_overrule","type":"bool"},{"name":"review_window","docs":["Seconds after the Answer is posted during which the Reviewer can act."],"type":"u64"},{"name":"minimum_confidence","docs":["Whole percent, from 51 to 100."],"type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","type":"i64"},{"name":"attempt_interval","docs":["Seconds between counted Attempts."],"type":"u64"},{"name":"counted_attempts","type":"u8"},{"name":"request_number","docs":["The number of the latest Attempt request, or 0 before the first."],"type":"u32"},{"name":"requested_at","docs":["When the open Attempt request was made, or `None` if no request is open."],"type":{"option":"i64"}},{"name":"last_counted_attempt_at","type":{"option":"i64"}},{"name":"answer","docs":["The Outcome index the Answer names, or `VOID_ANSWER` if it is Void.","`None` while Pending."],"type":{"option":"u8"}},{"name":"decided_by","type":{"option":{"defined":{"name":"Decider"}}}},{"name":"posted_at","type":{"option":"i64"}},{"name":"bump","type":"u8"}]}},{"name":"QuestionSettings","docs":["What an Integrator chooses when creating a Question. `None` takes the","default."],"type":{"kind":"struct","fields":[{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","docs":["Defaults to 7 days after the Ask time."],"type":{"option":"i64"}},{"name":"attempt_interval","docs":["Defaults to 12 hours."],"type":{"option":"u64"}},{"name":"minimum_confidence","docs":["Defaults to 67."],"type":{"option":"u8"}},{"name":"reviewer","type":{"option":"pubkey"}},{"name":"reviewer_can_overrule","type":"bool"},{"name":"review_window","type":"u64"}]}},{"name":"QuestionState","type":{"kind":"enum","variants":[{"name":"Pending"},{"name":"Answered"},{"name":"Resolved"}]}},{"name":"Specification","docs":["The Question's Specification file on Arweave."],"type":{"kind":"struct","fields":[{"name":"arweave_transaction_id","docs":["The 32 bytes behind the 43-character base64url Arweave transaction ID."],"type":{"array":["u8",32]}},{"name":"length","docs":["Byte length."],"type":"u32"},{"name":"sha256","type":{"array":["u8",32]}}]}},{"name":"Vetoed","docs":["Emitted when the Reviewer Vetoes a Question, whose Answer is then Void."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}}],"constants":[{"name":"CONFIG_SEED","type":"bytes","value":"[99, 111, 110, 102, 105, 103]"},{"name":"MAX_COUNTED_ATTEMPTS","docs":["Counted Attempts a Question gets before its Answer is Void."],"type":"u8","value":"3"},{"name":"QUESTION_SEED","type":"bytes","value":"[113, 117, 101, 115, 116, 105, 111, 110]"},{"name":"REQUEST_LIFETIME","docs":["Seconds an Attempt request stays open without a report. After that, anyone","can renew it with a new request number."],"type":"i64","value":"900"},{"name":"VOID_ANSWER","docs":["The Answer a Void Question stores in place of an Outcome index. A Question","has at most 32 Outcomes, so no index reaches it."],"type":"u8","value":"255"}]} as const

// Base64 of the compact IDL JSON, passed to log triggers as contractIdlJson.
const OPAL_IDL_BASE64 = 'eyJhZGRyZXNzIjoiOWlNZTh5dkVpaXhUVGN4cEphRldrNVNBTGFQb1hmZUcyTXRvVmQ0Q1dRamkiLCJtZXRhZGF0YSI6eyJuYW1lIjoib3BhbCIsInZlcnNpb24iOiIwLjEuMCIsInNwZWMiOiIwLjEuMCIsImRlc2NyaXB0aW9uIjoiT3BhbCBhbnN3ZXJzIFF1ZXN0aW9ucyBmb3IgbWFya2V0cyBvbiBTb2xhbmEifSwiaW5zdHJ1Y3Rpb25zIjpbeyJuYW1lIjoiY3JlYXRlX3F1ZXN0aW9uIiwiZGlzY3JpbWluYXRvciI6WzIyMiw3NCw0OSwzMCwxNjAsMjIwLDE3OSwyN10sImFjY291bnRzIjpbeyJuYW1lIjoiY3JlYXRvciIsImRvY3MiOlsiVGhlIEludGVncmF0b3IncyBwcm9ncmFtLCBhIFBEQSBpdCBjb250cm9scywgb3IgYW55IG90aGVyIHNpZ25lci4iXSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJwYXllciIsIndyaXRhYmxlIjp0cnVlLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWUsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOlsxMTMsMTE3LDEwMSwxMTUsMTE2LDEwNSwxMTEsMTEwXX0seyJraW5kIjoiYWNjb3VudCIsInBhdGgiOiJjcmVhdG9yIn0seyJraW5kIjoiYXJnIiwicGF0aCI6ImlkIn1dfX0seyJuYW1lIjoiY29uZmlnIiwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJmZWVfbWludCJ9LHsibmFtZSI6InBheWVyX3Rva2VuX2FjY291bnQiLCJ3cml0YWJsZSI6dHJ1ZX0seyJuYW1lIjoidHJlYXN1cnkiLCJ3cml0YWJsZSI6dHJ1ZX0seyJuYW1lIjoidG9rZW5fcHJvZ3JhbSJ9LHsibmFtZSI6InN5c3RlbV9wcm9ncmFtIiwiYWRkcmVzcyI6IjExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExIn1dLCJhcmdzIjpbeyJuYW1lIjoiaWQiLCJ0eXBlIjoidTY0In0seyJuYW1lIjoic2V0dGluZ3MiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlF1ZXN0aW9uU2V0dGluZ3MifX19XX0seyJuYW1lIjoiZmluYWxpemUiLCJkaXNjcmltaW5hdG9yIjpbMTcxLDYxLDIxOCw1NiwxMjcsMTE1LDEyLDIxN10sImFjY291bnRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX0seyJuYW1lIjoiaW5pdGlhbGl6ZV9jb25maWciLCJkaXNjcmltaW5hdG9yIjpbMjA4LDEyNywyMSwxLDE5NCwxOTAsMTk2LDcwXSwiYWNjb3VudHMiOlt7Im5hbWUiOiJ1cGdyYWRlX2F1dGhvcml0eSIsIndyaXRhYmxlIjp0cnVlLCJzaWduZXIiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsIndyaXRhYmxlIjp0cnVlLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbOTksMTExLDExMCwxMDIsMTA1LDEwM119XX19LHsibmFtZSI6InByb2dyYW0iLCJhZGRyZXNzIjoiOWlNZTh5dkVpaXhUVGN4cEphRldrNVNBTGFQb1hmZUcyTXRvVmQ0Q1dRamkifSx7Im5hbWUiOiJwcm9ncmFtX2RhdGEifSx7Im5hbWUiOiJ0cmVhc3VyeSJ9LHsibmFtZSI6InN5c3RlbV9wcm9ncmFtIiwiYWRkcmVzcyI6IjExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExIn1dLCJhcmdzIjpbeyJuYW1lIjoic2V0dGluZ3MiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkNvbmZpZ1NldHRpbmdzIn19fV19LHsibmFtZSI6Im9uX3JlcG9ydCIsImRvY3MiOlsiUmVjZWl2ZXMgYSByZXBvcnQgZnJvbSBDaGFpbmxpbmsncyBmb3J3YXJkZXIsIHdoaWNoIGNhbGxzIGl0IGJ5IEFuY2hvcidzIiwiZGlzY3JpbWluYXRvciBmb3IgdGhlIG5hbWUgYG9uX3JlcG9ydGAuIl0sImRpc2NyaW1pbmF0b3IiOlsyMTQsMTczLDE4LDIyMSwxNzMsMTQ4LDE1MSwyMDhdLCJhY2NvdW50cyI6W3sibmFtZSI6ImZvcndhcmRlcl9zdGF0ZSJ9LHsibmFtZSI6ImZvcndhcmRlcl9hdXRob3JpdHkiLCJkb2NzIjpbIlRoZSBmb3J3YXJkZXIncyBhdXRob3JpdHkgZm9yIE9wYWwsIGEgUERBIHRoYXQgb25seSB0aGUgZm9yd2FyZGVyIGNhbiIsInNpZ24gZm9yLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX1dLCJhcmdzIjpbeyJuYW1lIjoibWV0YWRhdGEiLCJ0eXBlIjoiYnl0ZXMifSx7Im5hbWUiOiJyZXBvcnQiLCJ0eXBlIjoiYnl0ZXMifV19LHsibmFtZSI6Im92ZXJydWxlIiwiZGlzY3JpbWluYXRvciI6WzQ1LDExMiwyMzcsMTUwLDIwOSw4Myw3NiwxMjddLCJhY2NvdW50cyI6W3sibmFtZSI6InJldmlld2VyIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOlt7Im5hbWUiOiJvdXRjb21lIiwidHlwZSI6InU4In1dfSx7Im5hbWUiOiJyZXF1ZXN0X2F0dGVtcHQiLCJkaXNjcmltaW5hdG9yIjpbNTIsMjAxLDY1LDE5MCwxOTgsMjM4LDkzLDExNV0sImFjY291bnRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX0seyJuYW1lIjoidXBkYXRlX2NvbmZpZyIsImRpc2NyaW1pbmF0b3IiOlsyOSwxNTgsMjUyLDE5MSwxMCw4MywyMTksOTldLCJhY2NvdW50cyI6W3sibmFtZSI6ImFkbWluIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJjb25maWciLCJ3cml0YWJsZSI6dHJ1ZSwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJ0cmVhc3VyeSJ9XSwiYXJncyI6W3sibmFtZSI6InNldHRpbmdzIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJDb25maWdTZXR0aW5ncyJ9fX1dfSx7Im5hbWUiOiJ2ZXRvIiwiZGlzY3JpbWluYXRvciI6WzE5MCwxNTIsNjksMjI2LDYxLDE1MCwxMDcsMjE1XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJyZXZpZXdlciIsInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX0seyJuYW1lIjoidm9pZF9hZnRlcl9kZWFkbGluZSIsImRpc2NyaW1pbmF0b3IiOlsxOTMsMjE2LDE2MSw0MiwyMiwyMjgsMTYwLDI1NF0sImFjY291bnRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX1dLCJhY2NvdW50cyI6W3sibmFtZSI6IkNvbmZpZyIsImRpc2NyaW1pbmF0b3IiOlsxNTUsMTIsMTcwLDIyNCwzMCwyNTAsMjA0LDEzMF19LHsibmFtZSI6IlF1ZXN0aW9uIiwiZGlzY3JpbWluYXRvciI6WzExMSwyMiwxNTAsMjIwLDE4MSwxMjIsMTE4LDEyN119XSwiZXZlbnRzIjpbeyJuYW1lIjoiQW5zd2VyUG9zdGVkIiwiZGlzY3JpbWluYXRvciI6WzI0MywxMyw4OSwxMjksODIsOTEsMjM5LDQxXX0seyJuYW1lIjoiQXR0ZW1wdFJlcXVlc3RlZCIsImRpc2NyaW1pbmF0b3IiOls3MCwyMDQsNSwxMDgsMTczLDE4MSwxODMsNjJdfSx7Im5hbWUiOiJGaW5hbGl6ZWQiLCJkaXNjcmltaW5hdG9yIjpbNCw3NywyNDIsODAsMjAsMTUyLDI0NywyNTJdfSx7Im5hbWUiOiJPdmVycnVsZWQiLCJkaXNjcmltaW5hdG9yIjpbMzksMTgzLDEzLDE1OSwxNTUsMjUwLDI2LDE3OV19LHsibmFtZSI6IlZldG9lZCIsImRpc2NyaW1pbmF0b3IiOls2OCwxMiwxNzQsNDgsMjI2LDEyNiw4Niw1Nl19XSwiZXJyb3JzIjpbeyJjb2RlIjo2MDAwLCJuYW1lIjoiTm90VXBncmFkZUF1dGhvcml0eSIsIm1zZyI6Ik9ubHkgdGhlIHByb2dyYW0ncyB1cGdyYWRlIGF1dGhvcml0eSBjYW4gaW5pdGlhbGl6ZSB0aGUgQ29uZmlnIn0seyJjb2RlIjo2MDAxLCJuYW1lIjoiTm90QWRtaW4iLCJtc2ciOiJPbmx5IHRoZSBBZG1pbiBjYW4gdXBkYXRlIHRoZSBDb25maWcifSx7ImNvZGUiOjYwMDIsIm5hbWUiOiJPdmVyZmxvdyIsIm1zZyI6IkEgdGltZSwgZHVyYXRpb24gb3IgY291bnQgaXMgdG9vIGxhcmdlIn0seyJjb2RlIjo2MDAzLCJuYW1lIjoiQmVmb3JlQXNrVGltZSIsIm1zZyI6IkF0dGVtcHRzIGNhbid0IGJlIHJlcXVlc3RlZCBiZWZvcmUgdGhlIFF1ZXN0aW9uJ3MgQXNrIHRpbWUifSx7ImNvZGUiOjYwMDQsIm5hbWUiOiJBdE9yQWZ0ZXJEZWFkbGluZSIsIm1zZyI6IkF0dGVtcHRzIGNhbid0IGJlIHJlcXVlc3RlZCBhdCBvciBhZnRlciB0aGUgUXVlc3Rpb24ncyBEZWFkbGluZSJ9LHsiY29kZSI6NjAwNSwibmFtZSI6IlF1ZXN0aW9uTm90UGVuZGluZyIsIm1zZyI6IlRoZSBRdWVzdGlvbiBpc24ndCBQZW5kaW5nIn0seyJjb2RlIjo2MDA2LCJuYW1lIjoiQXR0ZW1wdEludGVydmFsTm90UGFzc2VkIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgQXR0ZW1wdCBpbnRlcnZhbCBoYXNuJ3QgcGFzc2VkIHNpbmNlIGl0cyBsYXN0IGNvdW50ZWQgQXR0ZW1wdCJ9LHsiY29kZSI6NjAwNywibmFtZSI6IlJlcXVlc3RTdGlsbE9wZW4iLCJtc2ciOiJBbm90aGVyIEF0dGVtcHQgcmVxdWVzdCBpcyBzdGlsbCBvcGVuIn0seyJjb2RlIjo2MDA4LCJuYW1lIjoiQmVmb3JlRGVhZGxpbmUiLCJtc2ciOiJBIFF1ZXN0aW9uIGNhbid0IGJlIHZvaWRlZCBiZWZvcmUgaXRzIERlYWRsaW5lIn0seyJjb2RlIjo2MDA5LCJuYW1lIjoiV3JvbmdGb3J3YXJkZXJTdGF0ZSIsIm1zZyI6IlRoZSByZXBvcnQgZGlkbid0IGNvbWUgZnJvbSB0aGUgZm9yd2FyZGVyIHN0YXRlIGluIHRoZSBDb25maWcifSx7ImNvZGUiOjYwMTAsIm5hbWUiOiJXcm9uZ0ZvcndhcmRlckF1dGhvcml0eSIsIm1zZyI6IlRoZSByZXBvcnQgd2Fzbid0IHNpZ25lZCBieSB0aGUgZm9yd2FyZGVyJ3MgYXV0aG9yaXR5IGZvciBPcGFsIn0seyJjb2RlIjo2MDExLCJuYW1lIjoiSW52YWxpZFJlcG9ydE1ldGFkYXRhIiwibXNnIjoiVGhlIHJlcG9ydCdzIG1ldGFkYXRhIGlzbid0IHRoZSA2NCBieXRlcyBDUkUgc2VuZHMifSx7ImNvZGUiOjYwMTIsIm5hbWUiOiJXcm9uZ1dvcmtmbG93T3duZXIiLCJtc2ciOiJUaGUgcmVwb3J0IGNhbWUgZnJvbSBhIHdvcmtmbG93IG93bmVyIHRoZSBDb25maWcgZG9lc24ndCB0cnVzdCJ9LHsiY29kZSI6NjAxMywibmFtZSI6Ildyb25nV29ya2Zsb3dOYW1lIiwibXNnIjoiVGhlIHJlcG9ydCBjYW1lIGZyb20gYSB3b3JrZmxvdyBuYW1lIHRoZSBDb25maWcgZG9lc24ndCB0cnVzdCJ9LHsiY29kZSI6NjAxNCwibmFtZSI6IkludmFsaWRSZXBvcnRQYXlsb2FkIiwibXNnIjoiVGhlIHJlcG9ydCdzIHBheWxvYWQgaXNuJ3QgNSBieXRlczogYSByZXF1ZXN0IG51bWJlciwgdGhlbiBhbiBBbnN3ZXIifSx7ImNvZGUiOjYwMTUsIm5hbWUiOiJJbnZhbGlkT3V0Y29tZUNvdW50IiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgT3V0Y29tZSBjb3VudCBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMTYsIm5hbWUiOiJJbnZhbGlkU3BlY2lmaWNhdGlvbkxlbmd0aCIsIm1zZyI6IlRoZSBTcGVjaWZpY2F0aW9uJ3MgYnl0ZSBsZW5ndGggaXMgb3V0IG9mIHJhbmdlIn0seyJjb2RlIjo2MDE3LCJuYW1lIjoiSW52YWxpZERlYWRsaW5lIiwibXNnIjoiVGhlIERlYWRsaW5lIGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAxOCwibmFtZSI6IkludmFsaWRBdHRlbXB0SW50ZXJ2YWwiLCJtc2ciOiJUaGUgQXR0ZW1wdCBpbnRlcnZhbCBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMTksIm5hbWUiOiJJbnZhbGlkTWluaW11bUNvbmZpZGVuY2UiLCJtc2ciOiJUaGUgbWluaW11bSBjb25maWRlbmNlIGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAyMCwibmFtZSI6IlJldmlld1dpdGhvdXRSZXZpZXdlciIsIm1zZyI6Ik92ZXJydWxlIHBlcm1pc3Npb24gYW5kIGEgUmV2aWV3IHdpbmRvdyBuZWVkIGEgUmV2aWV3ZXIifSx7ImNvZGUiOjYwMjEsIm5hbWUiOiJJbnZhbGlkUmV2aWV3V2luZG93IiwibXNnIjoiVGhlIFJldmlldyB3aW5kb3cgaXMgb3V0IG9mIHJhbmdlIn0seyJjb2RlIjo2MDIyLCJuYW1lIjoiTm90UmV2aWV3ZXIiLCJtc2ciOiJPbmx5IHRoZSBRdWVzdGlvbidzIFJldmlld2VyIGNhbiBWZXRvIG9yIE92ZXJydWxlIGl0In0seyJjb2RlIjo2MDIzLCJuYW1lIjoiQW5zd2VyRmluYWwiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBBbnN3ZXIgaXMgZmluYWwifSx7ImNvZGUiOjYwMjQsIm5hbWUiOiJRdWVzdGlvbk5vdEFuc3dlcmVkIiwibXNnIjoiVGhlIFF1ZXN0aW9uIGlzbid0IEFuc3dlcmVkIn0seyJjb2RlIjo2MDI1LCJuYW1lIjoiT3ZlcnJ1bGVOb3RBbGxvd2VkIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgUmV2aWV3ZXIgaXNuJ3QgYWxsb3dlZCB0byBPdmVycnVsZSJ9LHsiY29kZSI6NjAyNiwibmFtZSI6IkludmFsaWRPdXRjb21lIiwibXNnIjoiVGhlIFF1ZXN0aW9uIGhhcyBubyBPdXRjb21lIGF0IHRoYXQgaW5kZXgifSx7ImNvZGUiOjYwMjcsIm5hbWUiOiJSZXZpZXdXaW5kb3dPcGVuIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgUmV2aWV3IHdpbmRvdyBoYXNuJ3QgZW5kZWQifV0sInR5cGVzIjpbeyJuYW1lIjoiQW5zd2VyUG9zdGVkIiwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiYW5zd2VyIiwiZG9jcyI6WyJBbiBPdXRjb21lIGluZGV4LCBvciBgVk9JRF9BTlNXRVJgLiJdLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJkZWNpZGVkX2J5IiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJEZWNpZGVyIn19fV19fSx7Im5hbWUiOiJBdHRlbXB0UmVxdWVzdGVkIiwiZG9jcyI6WyJFbWl0dGVkIHdoZW4gYW55b25lIHJlcXVlc3RzIGFuIEF0dGVtcHQuIFRoZSBDUkUgd29ya2Zsb3cncyBTb2xhbmEgbG9nIiwidHJpZ2dlciBzdGFydHMgb25lIHJ1biBmb3IgZWFjaC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoicmVxdWVzdF9udW1iZXIiLCJ0eXBlIjoidTMyIn1dfX0seyJuYW1lIjoiQ29uZmlnIiwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoic2V0dGluZ3MiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkNvbmZpZ1NldHRpbmdzIn19fSx7Im5hbWUiOiJidW1wIiwidHlwZSI6InU4In1dfX0seyJuYW1lIjoiQ29uZmlnU2V0dGluZ3MiLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJhZG1pbiIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJmZWVfbWludCIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJmZWVfYW1vdW50IiwidHlwZSI6InU2NCJ9LHsibmFtZSI6InRyZWFzdXJ5IiwiZG9jcyI6WyJUb2tlbiBhY2NvdW50IG9mIGBmZWVfbWludGAgdGhhdCByZWNlaXZlcyBGZWVzLiJdLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiZm9yd2FyZGVyX3Byb2dyYW0iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiZm9yd2FyZGVyX3N0YXRlIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6IndvcmtmbG93X293bmVyIiwidHlwZSI6eyJhcnJheSI6WyJ1OCIsMjBdfX0seyJuYW1lIjoid29ya2Zsb3dfbmFtZSIsInR5cGUiOnsiYXJyYXkiOlsidTgiLDEwXX19XX19LHsibmFtZSI6IkRlY2lkZXIiLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJQYW5lbCJ9LHsibmFtZSI6IlJldmlld2VyIn0seyJuYW1lIjoiQXR0ZW1wdHNFeGNlZWRlZCJ9LHsibmFtZSI6IkRlYWRsaW5lRXhjZWVkZWQifV19fSx7Im5hbWUiOiJGaW5hbGl6ZWQiLCJkb2NzIjpbIkVtaXR0ZWQgd2hlbiBhbnlvbmUgcmVjb3JkcyBhbiBBbnN3ZXJlZCBRdWVzdGlvbiBhcyBSZXNvbHZlZCBhZnRlciBpdHMiLCJSZXZpZXcgd2luZG93IGhhcyBlbmRlZC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In1dfX0seyJuYW1lIjoiT3ZlcnJ1bGVkIiwiZG9jcyI6WyJFbWl0dGVkIHdoZW4gdGhlIFJldmlld2VyIE92ZXJydWxlcyBhIFF1ZXN0aW9uLCB3aG9zZSBBbnN3ZXIgaXMgdGhlbiB0aGUiLCJPdXRjb21lIGF0IGluZGV4IGBvdXRjb21lYC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoib3V0Y29tZSIsInR5cGUiOiJ1OCJ9XX19LHsibmFtZSI6IlF1ZXN0aW9uIiwiZG9jcyI6WyJBIFF1ZXN0aW9uLCBhdCB0aGUgUERBIHdpdGggc2VlZHMgYHF1ZXN0aW9uYCwgaXRzIGNyZWF0b3IgYW5kIHRoZSBjcmVhdG9yJ3MiLCI2NC1iaXQgSUQuIFRoZSBjcmVhdG9yIGFuZCB0aGUgc3RhdGUgY29tZSBmaXJzdCwgYXQgZml4ZWQgb2Zmc2V0cywgc28iLCJpbmRleGVycyBjYW4gZmlsdGVyIG9uIHRoZW0uIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImNyZWF0b3IiLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoic3RhdGUiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlF1ZXN0aW9uU3RhdGUifX19LHsibmFtZSI6ImlkIiwidHlwZSI6InU2NCJ9LHsibmFtZSI6InNwZWNpZmljYXRpb24iLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlNwZWNpZmljYXRpb24ifX19LHsibmFtZSI6Im91dGNvbWVfY291bnQiLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJyZXZpZXdlciIsInR5cGUiOnsib3B0aW9uIjoicHVia2V5In19LHsibmFtZSI6InJldmlld2VyX2Nhbl9vdmVycnVsZSIsInR5cGUiOiJib29sIn0seyJuYW1lIjoicmV2aWV3X3dpbmRvdyIsImRvY3MiOlsiU2Vjb25kcyBhZnRlciB0aGUgQW5zd2VyIGlzIHBvc3RlZCBkdXJpbmcgd2hpY2ggdGhlIFJldmlld2VyIGNhbiBhY3QuIl0sInR5cGUiOiJ1NjQifSx7Im5hbWUiOiJtaW5pbXVtX2NvbmZpZGVuY2UiLCJkb2NzIjpbIldob2xlIHBlcmNlbnQsIGZyb20gNTEgdG8gMTAwLiJdLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJhc2tfdGltZSIsInR5cGUiOiJpNjQifSx7Im5hbWUiOiJkZWFkbGluZSIsInR5cGUiOiJpNjQifSx7Im5hbWUiOiJhdHRlbXB0X2ludGVydmFsIiwiZG9jcyI6WyJTZWNvbmRzIGJldHdlZW4gY291bnRlZCBBdHRlbXB0cy4iXSwidHlwZSI6InU2NCJ9LHsibmFtZSI6ImNvdW50ZWRfYXR0ZW1wdHMiLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJyZXF1ZXN0X251bWJlciIsImRvY3MiOlsiVGhlIG51bWJlciBvZiB0aGUgbGF0ZXN0IEF0dGVtcHQgcmVxdWVzdCwgb3IgMCBiZWZvcmUgdGhlIGZpcnN0LiJdLCJ0eXBlIjoidTMyIn0seyJuYW1lIjoicmVxdWVzdGVkX2F0IiwiZG9jcyI6WyJXaGVuIHRoZSBvcGVuIEF0dGVtcHQgcmVxdWVzdCB3YXMgbWFkZSwgb3IgYE5vbmVgIGlmIG5vIHJlcXVlc3QgaXMgb3Blbi4iXSwidHlwZSI6eyJvcHRpb24iOiJpNjQifX0seyJuYW1lIjoibGFzdF9jb3VudGVkX2F0dGVtcHRfYXQiLCJ0eXBlIjp7Im9wdGlvbiI6Imk2NCJ9fSx7Im5hbWUiOiJhbnN3ZXIiLCJkb2NzIjpbIlRoZSBPdXRjb21lIGluZGV4IHRoZSBBbnN3ZXIgbmFtZXMsIG9yIGBWT0lEX0FOU1dFUmAgaWYgaXQgaXMgVm9pZC4iLCJgTm9uZWAgd2hpbGUgUGVuZGluZy4iXSwidHlwZSI6eyJvcHRpb24iOiJ1OCJ9fSx7Im5hbWUiOiJkZWNpZGVkX2J5IiwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiRGVjaWRlciJ9fX19LHsibmFtZSI6InBvc3RlZF9hdCIsInR5cGUiOnsib3B0aW9uIjoiaTY0In19LHsibmFtZSI6ImJ1bXAiLCJ0eXBlIjoidTgifV19fSx7Im5hbWUiOiJRdWVzdGlvblNldHRpbmdzIiwiZG9jcyI6WyJXaGF0IGFuIEludGVncmF0b3IgY2hvb3NlcyB3aGVuIGNyZWF0aW5nIGEgUXVlc3Rpb24uIGBOb25lYCB0YWtlcyB0aGUiLCJkZWZhdWx0LiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJzcGVjaWZpY2F0aW9uIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJTcGVjaWZpY2F0aW9uIn19fSx7Im5hbWUiOiJvdXRjb21lX2NvdW50IiwidHlwZSI6InU4In0seyJuYW1lIjoiYXNrX3RpbWUiLCJ0eXBlIjoiaTY0In0seyJuYW1lIjoiZGVhZGxpbmUiLCJkb2NzIjpbIkRlZmF1bHRzIHRvIDcgZGF5cyBhZnRlciB0aGUgQXNrIHRpbWUuIl0sInR5cGUiOnsib3B0aW9uIjoiaTY0In19LHsibmFtZSI6ImF0dGVtcHRfaW50ZXJ2YWwiLCJkb2NzIjpbIkRlZmF1bHRzIHRvIDEyIGhvdXJzLiJdLCJ0eXBlIjp7Im9wdGlvbiI6InU2NCJ9fSx7Im5hbWUiOiJtaW5pbXVtX2NvbmZpZGVuY2UiLCJkb2NzIjpbIkRlZmF1bHRzIHRvIDY3LiJdLCJ0eXBlIjp7Im9wdGlvbiI6InU4In19LHsibmFtZSI6InJldmlld2VyIiwidHlwZSI6eyJvcHRpb24iOiJwdWJrZXkifX0seyJuYW1lIjoicmV2aWV3ZXJfY2FuX292ZXJydWxlIiwidHlwZSI6ImJvb2wifSx7Im5hbWUiOiJyZXZpZXdfd2luZG93IiwidHlwZSI6InU2NCJ9XX19LHsibmFtZSI6IlF1ZXN0aW9uU3RhdGUiLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJQZW5kaW5nIn0seyJuYW1lIjoiQW5zd2VyZWQifSx7Im5hbWUiOiJSZXNvbHZlZCJ9XX19LHsibmFtZSI6IlNwZWNpZmljYXRpb24iLCJkb2NzIjpbIlRoZSBRdWVzdGlvbidzIFNwZWNpZmljYXRpb24gZmlsZSBvbiBBcndlYXZlLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJhcndlYXZlX3RyYW5zYWN0aW9uX2lkIiwiZG9jcyI6WyJUaGUgMzIgYnl0ZXMgYmVoaW5kIHRoZSA0My1jaGFyYWN0ZXIgYmFzZTY0dXJsIEFyd2VhdmUgdHJhbnNhY3Rpb24gSUQuIl0sInR5cGUiOnsiYXJyYXkiOlsidTgiLDMyXX19LHsibmFtZSI6Imxlbmd0aCIsImRvY3MiOlsiQnl0ZSBsZW5ndGguIl0sInR5cGUiOiJ1MzIifSx7Im5hbWUiOiJzaGEyNTYiLCJ0eXBlIjp7ImFycmF5IjpbInU4IiwzMl19fV19fSx7Im5hbWUiOiJWZXRvZWQiLCJkb2NzIjpbIkVtaXR0ZWQgd2hlbiB0aGUgUmV2aWV3ZXIgVmV0b2VzIGEgUXVlc3Rpb24sIHdob3NlIEFuc3dlciBpcyB0aGVuIFZvaWQuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InF1ZXN0aW9uIiwidHlwZSI6InB1YmtleSJ9XX19XSwiY29uc3RhbnRzIjpbeyJuYW1lIjoiQ09ORklHX1NFRUQiLCJ0eXBlIjoiYnl0ZXMiLCJ2YWx1ZSI6Ils5OSwgMTExLCAxMTAsIDEwMiwgMTA1LCAxMDNdIn0seyJuYW1lIjoiTUFYX0NPVU5URURfQVRURU1QVFMiLCJkb2NzIjpbIkNvdW50ZWQgQXR0ZW1wdHMgYSBRdWVzdGlvbiBnZXRzIGJlZm9yZSBpdHMgQW5zd2VyIGlzIFZvaWQuIl0sInR5cGUiOiJ1OCIsInZhbHVlIjoiMyJ9LHsibmFtZSI6IlFVRVNUSU9OX1NFRUQiLCJ0eXBlIjoiYnl0ZXMiLCJ2YWx1ZSI6IlsxMTMsIDExNywgMTAxLCAxMTUsIDExNiwgMTA1LCAxMTEsIDExMF0ifSx7Im5hbWUiOiJSRVFVRVNUX0xJRkVUSU1FIiwiZG9jcyI6WyJTZWNvbmRzIGFuIEF0dGVtcHQgcmVxdWVzdCBzdGF5cyBvcGVuIHdpdGhvdXQgYSByZXBvcnQuIEFmdGVyIHRoYXQsIGFueW9uZSIsImNhbiByZW5ldyBpdCB3aXRoIGEgbmV3IHJlcXVlc3QgbnVtYmVyLiJdLCJ0eXBlIjoiaTY0IiwidmFsdWUiOiI5MDAifSx7Im5hbWUiOiJWT0lEX0FOU1dFUiIsImRvY3MiOlsiVGhlIEFuc3dlciBhIFZvaWQgUXVlc3Rpb24gc3RvcmVzIGluIHBsYWNlIG9mIGFuIE91dGNvbWUgaW5kZXguIEEgUXVlc3Rpb24iLCJoYXMgYXQgbW9zdCAzMiBPdXRjb21lcywgc28gbm8gaW5kZXggcmVhY2hlcyBpdC4iXSwidHlwZSI6InU4IiwidmFsdWUiOiIyNTUifV19'

const DISCRIMINATOR_SIZE = 8

const expectDiscriminator = (label: string, expected: Uint8Array, data: Uint8Array): Uint8Array => {
  if (data.length < DISCRIMINATOR_SIZE) {
    throw new Error(`${label}: data too short for discriminator (${data.length} bytes)`)
  }
  for (let i = 0; i < DISCRIMINATOR_SIZE; i++) {
    if (data[i] !== expected[i]) {
      throw new Error(`${label}: discriminator mismatch`)
    }
  }
  return data.subarray(DISCRIMINATOR_SIZE)
}

export enum Decider {
  Panel = 0,
  Reviewer = 1,
  AttemptsExceeded = 2,
  DeadlineExceeded = 3,
}

export const deciderCodec = getEnumCodec(Decider)

export type AnswerPosted = {
  question: Address
  answer: number
  decidedBy: Decider
}

export const answerPostedCodec = getStructCodec([
  ['question', getAddressCodec()],
  ['answer', getU8Codec()],
  ['decidedBy', deciderCodec],
])

export type AttemptRequested = {
  question: Address
  requestNumber: number
}

export const attemptRequestedCodec = getStructCodec([
  ['question', getAddressCodec()],
  ['requestNumber', getU32Codec()],
])

export type ConfigSettings = {
  admin: Address
  feeMint: Address
  feeAmount: bigint
  treasury: Address
  forwarderProgram: Address
  forwarderState: Address
  workflowOwner: number[]
  workflowName: number[]
}

export const configSettingsCodec = getStructCodec([
  ['admin', getAddressCodec()],
  ['feeMint', getAddressCodec()],
  ['feeAmount', getU64Codec()],
  ['treasury', getAddressCodec()],
  ['forwarderProgram', getAddressCodec()],
  ['forwarderState', getAddressCodec()],
  ['workflowOwner', getArrayCodec(getU8Codec(), { size: 20 })],
  ['workflowName', getArrayCodec(getU8Codec(), { size: 10 })],
])

export type Config = {
  settings: ConfigSettings
  bump: number
}

export const configCodec = getStructCodec([
  ['settings', configSettingsCodec],
  ['bump', getU8Codec()],
])

export type Finalized = {
  question: Address
}

export const finalizedCodec = getStructCodec([
  ['question', getAddressCodec()],
])

export type Overruled = {
  question: Address
  outcome: number
}

export const overruledCodec = getStructCodec([
  ['question', getAddressCodec()],
  ['outcome', getU8Codec()],
])

export enum QuestionState {
  Pending = 0,
  Answered = 1,
  Resolved = 2,
}

export const questionStateCodec = getEnumCodec(QuestionState)

export type Specification = {
  arweaveTransactionId: number[]
  length: number
  sha256: number[]
}

export const specificationCodec = getStructCodec([
  ['arweaveTransactionId', getArrayCodec(getU8Codec(), { size: 32 })],
  ['length', getU32Codec()],
  ['sha256', getArrayCodec(getU8Codec(), { size: 32 })],
])

export type Question = {
  creator: Address
  state: QuestionState
  id: bigint
  specification: Specification
  outcomeCount: number
  reviewer: Address | null
  reviewerCanOverrule: boolean
  reviewWindow: bigint
  minimumConfidence: number
  askTime: bigint
  deadline: bigint
  attemptInterval: bigint
  countedAttempts: number
  requestNumber: number
  requestedAt: bigint | null
  lastCountedAttemptAt: bigint | null
  answer: number | null
  decidedBy: Decider | null
  postedAt: bigint | null
  bump: number
}

export const questionCodec = getStructCodec([
  ['creator', getAddressCodec()],
  ['state', questionStateCodec],
  ['id', getU64Codec()],
  ['specification', specificationCodec],
  ['outcomeCount', getU8Codec()],
  ['reviewer', getNullableCodec(getAddressCodec())],
  ['reviewerCanOverrule', getBooleanCodec()],
  ['reviewWindow', getU64Codec()],
  ['minimumConfidence', getU8Codec()],
  ['askTime', getI64Codec()],
  ['deadline', getI64Codec()],
  ['attemptInterval', getU64Codec()],
  ['countedAttempts', getU8Codec()],
  ['requestNumber', getU32Codec()],
  ['requestedAt', getNullableCodec(getI64Codec())],
  ['lastCountedAttemptAt', getNullableCodec(getI64Codec())],
  ['answer', getNullableCodec(getU8Codec())],
  ['decidedBy', getNullableCodec(deciderCodec)],
  ['postedAt', getNullableCodec(getI64Codec())],
  ['bump', getU8Codec()],
])

export type QuestionSettings = {
  specification: Specification
  outcomeCount: number
  askTime: bigint
  deadline: bigint | null
  attemptInterval: bigint | null
  minimumConfidence: number | null
  reviewer: Address | null
  reviewerCanOverrule: boolean
  reviewWindow: bigint
}

export const questionSettingsCodec = getStructCodec([
  ['specification', specificationCodec],
  ['outcomeCount', getU8Codec()],
  ['askTime', getI64Codec()],
  ['deadline', getNullableCodec(getI64Codec())],
  ['attemptInterval', getNullableCodec(getU64Codec())],
  ['minimumConfidence', getNullableCodec(getU8Codec())],
  ['reviewer', getNullableCodec(getAddressCodec())],
  ['reviewerCanOverrule', getBooleanCodec()],
  ['reviewWindow', getU64Codec()],
])

export type Vetoed = {
  question: Address
}

export const vetoedCodec = getStructCodec([
  ['question', getAddressCodec()],
])

export const ACCOUNT_CONFIG_DISCRIMINATOR = new Uint8Array([155, 12, 170, 224, 30, 250, 204, 130])

/**
 * Decodes raw Config account data (with its 8-byte discriminator) into Config.
 * Pure helper — there is no read capability; obtain the account bytes elsewhere.
 */
export const decodeConfigAccount = (data: Uint8Array): Config =>
  configCodec.decode(expectDiscriminator('account Config', ACCOUNT_CONFIG_DISCRIMINATOR, data)) as Config

export const ACCOUNT_QUESTION_DISCRIMINATOR = new Uint8Array([111, 22, 150, 220, 181, 122, 118, 127])

/**
 * Decodes raw Question account data (with its 8-byte discriminator) into Question.
 * Pure helper — there is no read capability; obtain the account bytes elsewhere.
 */
export const decodeQuestionAccount = (data: Uint8Array): Question =>
  questionCodec.decode(expectDiscriminator('account Question', ACCOUNT_QUESTION_DISCRIMINATOR, data)) as Question

export const EVENT_ANSWER_POSTED_DISCRIMINATOR = new Uint8Array([243, 13, 89, 129, 82, 91, 239, 41])

/**
 * Decodes raw AnswerPosted event data (with its 8-byte discriminator) into AnswerPosted.
 */
export const decodeAnswerPostedEvent = (data: Uint8Array): AnswerPosted =>
  answerPostedCodec.decode(expectDiscriminator('event AnswerPosted', EVENT_ANSWER_POSTED_DISCRIMINATOR, data)) as AnswerPosted

export const EVENT_ATTEMPT_REQUESTED_DISCRIMINATOR = new Uint8Array([70, 204, 5, 108, 173, 181, 183, 62])

/**
 * Decodes raw AttemptRequested event data (with its 8-byte discriminator) into AttemptRequested.
 */
export const decodeAttemptRequestedEvent = (data: Uint8Array): AttemptRequested =>
  attemptRequestedCodec.decode(expectDiscriminator('event AttemptRequested', EVENT_ATTEMPT_REQUESTED_DISCRIMINATOR, data)) as AttemptRequested

export const EVENT_FINALIZED_DISCRIMINATOR = new Uint8Array([4, 77, 242, 80, 20, 152, 247, 252])

/**
 * Decodes raw Finalized event data (with its 8-byte discriminator) into Finalized.
 */
export const decodeFinalizedEvent = (data: Uint8Array): Finalized =>
  finalizedCodec.decode(expectDiscriminator('event Finalized', EVENT_FINALIZED_DISCRIMINATOR, data)) as Finalized

export const EVENT_OVERRULED_DISCRIMINATOR = new Uint8Array([39, 183, 13, 159, 155, 250, 26, 179])

/**
 * Decodes raw Overruled event data (with its 8-byte discriminator) into Overruled.
 */
export const decodeOverruledEvent = (data: Uint8Array): Overruled =>
  overruledCodec.decode(expectDiscriminator('event Overruled', EVENT_OVERRULED_DISCRIMINATOR, data)) as Overruled

export const EVENT_VETOED_DISCRIMINATOR = new Uint8Array([68, 12, 174, 48, 226, 126, 86, 56])

/**
 * Decodes raw Vetoed event data (with its 8-byte discriminator) into Vetoed.
 */
export const decodeVetoedEvent = (data: Uint8Array): Vetoed =>
  vetoedCodec.decode(expectDiscriminator('event Vetoed', EVENT_VETOED_DISCRIMINATOR, data)) as Vetoed

export const parseAnyAccount = (data: Uint8Array): Config | Question => {
  const disc = data.subarray(0, DISCRIMINATOR_SIZE)
  const matches = (expected: Uint8Array) => expected.every((b, i) => disc[i] === b)
  if (matches(ACCOUNT_CONFIG_DISCRIMINATOR)) return decodeConfigAccount(data)
  if (matches(ACCOUNT_QUESTION_DISCRIMINATOR)) return decodeQuestionAccount(data)
  throw new Error(`unknown account discriminator: [${Array.from(disc).join(', ')}]`)
}

export const parseAnyEvent = (data: Uint8Array): AnswerPosted | AttemptRequested | Finalized | Overruled | Vetoed => {
  const disc = data.subarray(0, DISCRIMINATOR_SIZE)
  const matches = (expected: Uint8Array) => expected.every((b, i) => disc[i] === b)
  if (matches(EVENT_ANSWER_POSTED_DISCRIMINATOR)) return decodeAnswerPostedEvent(data)
  if (matches(EVENT_ATTEMPT_REQUESTED_DISCRIMINATOR)) return decodeAttemptRequestedEvent(data)
  if (matches(EVENT_FINALIZED_DISCRIMINATOR)) return decodeFinalizedEvent(data)
  if (matches(EVENT_OVERRULED_DISCRIMINATOR)) return decodeOverruledEvent(data)
  if (matches(EVENT_VETOED_DISCRIMINATOR)) return decodeVetoedEvent(data)
  throw new Error(`unknown event discriminator: [${Array.from(disc).join(', ')}]`)
}

/**
 * Optional filter values for AnswerPosted log triggers. Set fields in one row to
 * AND those predicates. Multiple rows are OR alternatives, but current trigger
 * configuration supports only a single row. Leave unset for wildcard. Only top-level
 * scalar fields with supported subkey encodings are auto-filterable — nested
 * structs, vecs, arrays, bool, u128, and i128 need a manual SubkeyConfig.
 */
export type AnswerPostedFilters = {
  question?: Address | null
  answer?: number | null
}

export const encodeAnswerPostedSubkeys = (filters: AnswerPostedFilters[]): SolanaSubkeyConfigJson[] => {
  if (filters.length > 1) {
    throw new Error('multiple filter rows are not supported for AnswerPosted; provide a single filter row')
  }
  const questionComparers: SolanaValueComparatorJson[] = []
  const answerComparers: SolanaValueComparatorJson[] = []
  for (const f of filters) {
    if (f.question != null) {
      questionComparers.push({
        operator: 'COMPARISON_OPERATOR_EQ',
        value: bytesToBase64(solanaAddressToBytes(f.question)),
      })
    }
    if (f.answer != null) {
      answerComparers.push({
        operator: 'COMPARISON_OPERATOR_EQ',
        value: bytesToBase64(prepareSubkeyValue(f.answer)),
      })
    }
  }
  const subkeys: SolanaSubkeyConfigJson[] = []
  if (questionComparers.length > 0) {
    subkeys.push({ path: ['Question'], comparers: questionComparers })
  }
  if (answerComparers.length > 0) {
    subkeys.push({ path: ['Answer'], comparers: answerComparers })
  }
  return subkeys
}

/**
 * Optional filter values for AttemptRequested log triggers. Set fields in one row to
 * AND those predicates. Multiple rows are OR alternatives, but current trigger
 * configuration supports only a single row. Leave unset for wildcard. Only top-level
 * scalar fields with supported subkey encodings are auto-filterable — nested
 * structs, vecs, arrays, bool, u128, and i128 need a manual SubkeyConfig.
 */
export type AttemptRequestedFilters = {
  question?: Address | null
  requestNumber?: number | null
}

export const encodeAttemptRequestedSubkeys = (filters: AttemptRequestedFilters[]): SolanaSubkeyConfigJson[] => {
  if (filters.length > 1) {
    throw new Error('multiple filter rows are not supported for AttemptRequested; provide a single filter row')
  }
  const questionComparers: SolanaValueComparatorJson[] = []
  const requestNumberComparers: SolanaValueComparatorJson[] = []
  for (const f of filters) {
    if (f.question != null) {
      questionComparers.push({
        operator: 'COMPARISON_OPERATOR_EQ',
        value: bytesToBase64(solanaAddressToBytes(f.question)),
      })
    }
    if (f.requestNumber != null) {
      requestNumberComparers.push({
        operator: 'COMPARISON_OPERATOR_EQ',
        value: bytesToBase64(prepareSubkeyValue(f.requestNumber)),
      })
    }
  }
  const subkeys: SolanaSubkeyConfigJson[] = []
  if (questionComparers.length > 0) {
    subkeys.push({ path: ['Question'], comparers: questionComparers })
  }
  if (requestNumberComparers.length > 0) {
    subkeys.push({ path: ['RequestNumber'], comparers: requestNumberComparers })
  }
  return subkeys
}

/**
 * Optional filter values for Finalized log triggers. Set fields in one row to
 * AND those predicates. Multiple rows are OR alternatives, but current trigger
 * configuration supports only a single row. Leave unset for wildcard. Only top-level
 * scalar fields with supported subkey encodings are auto-filterable — nested
 * structs, vecs, arrays, bool, u128, and i128 need a manual SubkeyConfig.
 */
export type FinalizedFilters = {
  question?: Address | null
}

export const encodeFinalizedSubkeys = (filters: FinalizedFilters[]): SolanaSubkeyConfigJson[] => {
  if (filters.length > 1) {
    throw new Error('multiple filter rows are not supported for Finalized; provide a single filter row')
  }
  const questionComparers: SolanaValueComparatorJson[] = []
  for (const f of filters) {
    if (f.question != null) {
      questionComparers.push({
        operator: 'COMPARISON_OPERATOR_EQ',
        value: bytesToBase64(solanaAddressToBytes(f.question)),
      })
    }
  }
  const subkeys: SolanaSubkeyConfigJson[] = []
  if (questionComparers.length > 0) {
    subkeys.push({ path: ['Question'], comparers: questionComparers })
  }
  return subkeys
}

/**
 * Optional filter values for Overruled log triggers. Set fields in one row to
 * AND those predicates. Multiple rows are OR alternatives, but current trigger
 * configuration supports only a single row. Leave unset for wildcard. Only top-level
 * scalar fields with supported subkey encodings are auto-filterable — nested
 * structs, vecs, arrays, bool, u128, and i128 need a manual SubkeyConfig.
 */
export type OverruledFilters = {
  question?: Address | null
  outcome?: number | null
}

export const encodeOverruledSubkeys = (filters: OverruledFilters[]): SolanaSubkeyConfigJson[] => {
  if (filters.length > 1) {
    throw new Error('multiple filter rows are not supported for Overruled; provide a single filter row')
  }
  const questionComparers: SolanaValueComparatorJson[] = []
  const outcomeComparers: SolanaValueComparatorJson[] = []
  for (const f of filters) {
    if (f.question != null) {
      questionComparers.push({
        operator: 'COMPARISON_OPERATOR_EQ',
        value: bytesToBase64(solanaAddressToBytes(f.question)),
      })
    }
    if (f.outcome != null) {
      outcomeComparers.push({
        operator: 'COMPARISON_OPERATOR_EQ',
        value: bytesToBase64(prepareSubkeyValue(f.outcome)),
      })
    }
  }
  const subkeys: SolanaSubkeyConfigJson[] = []
  if (questionComparers.length > 0) {
    subkeys.push({ path: ['Question'], comparers: questionComparers })
  }
  if (outcomeComparers.length > 0) {
    subkeys.push({ path: ['Outcome'], comparers: outcomeComparers })
  }
  return subkeys
}

/**
 * Optional filter values for Vetoed log triggers. Set fields in one row to
 * AND those predicates. Multiple rows are OR alternatives, but current trigger
 * configuration supports only a single row. Leave unset for wildcard. Only top-level
 * scalar fields with supported subkey encodings are auto-filterable — nested
 * structs, vecs, arrays, bool, u128, and i128 need a manual SubkeyConfig.
 */
export type VetoedFilters = {
  question?: Address | null
}

export const encodeVetoedSubkeys = (filters: VetoedFilters[]): SolanaSubkeyConfigJson[] => {
  if (filters.length > 1) {
    throw new Error('multiple filter rows are not supported for Vetoed; provide a single filter row')
  }
  const questionComparers: SolanaValueComparatorJson[] = []
  for (const f of filters) {
    if (f.question != null) {
      questionComparers.push({
        operator: 'COMPARISON_OPERATOR_EQ',
        value: bytesToBase64(solanaAddressToBytes(f.question)),
      })
    }
  }
  const subkeys: SolanaSubkeyConfigJson[] = []
  if (questionComparers.length > 0) {
    subkeys.push({ path: ['Question'], comparers: questionComparers })
  }
  return subkeys
}

export class Opal {
  readonly programId: Uint8Array

  // The program ID is baked into the IDL, so it defaults to the generated
  // const — unlike EVM bindings where the address is a runtime value.
  constructor(
    private readonly client: SolanaClient,
    programId: string | Uint8Array = OPAL_PROGRAM_ID,
  ) {
    this.programId = typeof programId === 'string' ? solanaAddressToBytes(programId) : programId
  }

  /**
   * Publishes a pre-encoded Borsh payload through the CRE signer to this
   * program's on_report entrypoint via the keystone-forwarder.
   *
   * remainingAccounts must follow the keystone-forwarder account layout:
   *   - Index 0: forwarderState – the forwarder program's state account.
   *   - Index 1: forwarderAuthority – PDA derived from seeds
   *     ["forwarder", forwarderState, receiverProgram] under the forwarder program ID.
   *   - Index 2+: receiver-specific accounts required by the target program.
   *
   * The full account list is hashed (via calculateAccountsHash) into the report.
   * The on-chain forwarder strips indices 0 and 1 before CPI-ing into the
   * receiver, so they must be present and correctly ordered.
   */
  writeReport(
    runtime: Runtime<unknown>,
    payload: Uint8Array,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    const report = runtime
      .report(
        prepareSolanaReportRequest(
          encodeForwarderReport({
            accountHash: calculateAccountsHash(remainingAccounts),
            payload,
          }),
        ),
      )
      .result()

    return this.client
      .writeReport(runtime, {
        remainingAccounts: solanaAccountMetasToJson(remainingAccounts),
        receiver: bytesToHex(this.programId),
        computeConfig,
        report,
      })
      .result()
  }

  /**
   * Publishes a Borsh Vec of pre-encoded element payloads (mirrors Go's
   * WriteReportFromBorshEncodedVec). Each element must already be fully
   * serialized for one Vec item on the wire.
   */
  writeReportFromBorshEncodedVec(
    runtime: Runtime<unknown>,
    elementPayloads: Uint8Array[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, encodeBorshVecU32(elementPayloads), remainingAccounts, computeConfig)
  }

  writeReportFromAnswerPosted(
    runtime: Runtime<unknown>,
    input: AnswerPosted,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(answerPostedCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromAnswerPosteds(
    runtime: Runtime<unknown>,
    inputs: AnswerPosted[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(answerPostedCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  writeReportFromAttemptRequested(
    runtime: Runtime<unknown>,
    input: AttemptRequested,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(attemptRequestedCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromAttemptRequesteds(
    runtime: Runtime<unknown>,
    inputs: AttemptRequested[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(attemptRequestedCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  writeReportFromConfigSettings(
    runtime: Runtime<unknown>,
    input: ConfigSettings,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(configSettingsCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromConfigSettingss(
    runtime: Runtime<unknown>,
    inputs: ConfigSettings[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(configSettingsCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  writeReportFromConfig(
    runtime: Runtime<unknown>,
    input: Config,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(configCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromConfigs(
    runtime: Runtime<unknown>,
    inputs: Config[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(configCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  writeReportFromFinalized(
    runtime: Runtime<unknown>,
    input: Finalized,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(finalizedCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromFinalizeds(
    runtime: Runtime<unknown>,
    inputs: Finalized[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(finalizedCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  writeReportFromOverruled(
    runtime: Runtime<unknown>,
    input: Overruled,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(overruledCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromOverruleds(
    runtime: Runtime<unknown>,
    inputs: Overruled[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(overruledCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  writeReportFromSpecification(
    runtime: Runtime<unknown>,
    input: Specification,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(specificationCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromSpecifications(
    runtime: Runtime<unknown>,
    inputs: Specification[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(specificationCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  writeReportFromQuestion(
    runtime: Runtime<unknown>,
    input: Question,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(questionCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromQuestions(
    runtime: Runtime<unknown>,
    inputs: Question[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(questionCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  writeReportFromQuestionSettings(
    runtime: Runtime<unknown>,
    input: QuestionSettings,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(questionSettingsCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromQuestionSettingss(
    runtime: Runtime<unknown>,
    inputs: QuestionSettings[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(questionSettingsCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  writeReportFromVetoed(
    runtime: Runtime<unknown>,
    input: Vetoed,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(vetoedCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromVetoeds(
    runtime: Runtime<unknown>,
    inputs: Vetoed[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(vetoedCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  /**
   * Registers a typed log trigger for AnswerPosted events. The trigger
   * output is adapted to the decoded AnswerPosted data alongside the raw log.
   * Pass opts.cpi for events emitted via Anchor's emit_cpi!.
   */
  logTriggerAnswerPostedLog(
    filterName: string,
    filters: AnswerPostedFilters[] = [],
    opts?: SolanaLogTriggerOptions,
  ): Trigger<SolanaLog, SolanaDecodedLog<AnswerPosted>> {
    const config: SolanaFilterLogTriggerRequestJson = {
      name: filterName,
      address: bytesToBase64(this.programId),
      eventName: 'AnswerPosted',
      contractIdlJson: OPAL_IDL_BASE64,
      subkeys: encodeAnswerPostedSubkeys(filters),
    }
    if (opts?.cpi) {
      config.cpiFilterConfig = anchorCPILogTriggerConfig(this.programId)
    }
    return adaptTrigger(this.client.logTrigger(config), (log) => ({
      log,
      data: decodeAnswerPostedEvent(log.data),
    }))
  }

  /**
   * Registers a typed log trigger for AttemptRequested events. The trigger
   * output is adapted to the decoded AttemptRequested data alongside the raw log.
   * Pass opts.cpi for events emitted via Anchor's emit_cpi!.
   */
  logTriggerAttemptRequestedLog(
    filterName: string,
    filters: AttemptRequestedFilters[] = [],
    opts?: SolanaLogTriggerOptions,
  ): Trigger<SolanaLog, SolanaDecodedLog<AttemptRequested>> {
    const config: SolanaFilterLogTriggerRequestJson = {
      name: filterName,
      address: bytesToBase64(this.programId),
      eventName: 'AttemptRequested',
      contractIdlJson: OPAL_IDL_BASE64,
      subkeys: encodeAttemptRequestedSubkeys(filters),
    }
    if (opts?.cpi) {
      config.cpiFilterConfig = anchorCPILogTriggerConfig(this.programId)
    }
    return adaptTrigger(this.client.logTrigger(config), (log) => ({
      log,
      data: decodeAttemptRequestedEvent(log.data),
    }))
  }

  /**
   * Registers a typed log trigger for Finalized events. The trigger
   * output is adapted to the decoded Finalized data alongside the raw log.
   * Pass opts.cpi for events emitted via Anchor's emit_cpi!.
   */
  logTriggerFinalizedLog(
    filterName: string,
    filters: FinalizedFilters[] = [],
    opts?: SolanaLogTriggerOptions,
  ): Trigger<SolanaLog, SolanaDecodedLog<Finalized>> {
    const config: SolanaFilterLogTriggerRequestJson = {
      name: filterName,
      address: bytesToBase64(this.programId),
      eventName: 'Finalized',
      contractIdlJson: OPAL_IDL_BASE64,
      subkeys: encodeFinalizedSubkeys(filters),
    }
    if (opts?.cpi) {
      config.cpiFilterConfig = anchorCPILogTriggerConfig(this.programId)
    }
    return adaptTrigger(this.client.logTrigger(config), (log) => ({
      log,
      data: decodeFinalizedEvent(log.data),
    }))
  }

  /**
   * Registers a typed log trigger for Overruled events. The trigger
   * output is adapted to the decoded Overruled data alongside the raw log.
   * Pass opts.cpi for events emitted via Anchor's emit_cpi!.
   */
  logTriggerOverruledLog(
    filterName: string,
    filters: OverruledFilters[] = [],
    opts?: SolanaLogTriggerOptions,
  ): Trigger<SolanaLog, SolanaDecodedLog<Overruled>> {
    const config: SolanaFilterLogTriggerRequestJson = {
      name: filterName,
      address: bytesToBase64(this.programId),
      eventName: 'Overruled',
      contractIdlJson: OPAL_IDL_BASE64,
      subkeys: encodeOverruledSubkeys(filters),
    }
    if (opts?.cpi) {
      config.cpiFilterConfig = anchorCPILogTriggerConfig(this.programId)
    }
    return adaptTrigger(this.client.logTrigger(config), (log) => ({
      log,
      data: decodeOverruledEvent(log.data),
    }))
  }

  /**
   * Registers a typed log trigger for Vetoed events. The trigger
   * output is adapted to the decoded Vetoed data alongside the raw log.
   * Pass opts.cpi for events emitted via Anchor's emit_cpi!.
   */
  logTriggerVetoedLog(
    filterName: string,
    filters: VetoedFilters[] = [],
    opts?: SolanaLogTriggerOptions,
  ): Trigger<SolanaLog, SolanaDecodedLog<Vetoed>> {
    const config: SolanaFilterLogTriggerRequestJson = {
      name: filterName,
      address: bytesToBase64(this.programId),
      eventName: 'Vetoed',
      contractIdlJson: OPAL_IDL_BASE64,
      subkeys: encodeVetoedSubkeys(filters),
    }
    if (opts?.cpi) {
      config.cpiFilterConfig = anchorCPILogTriggerConfig(this.programId)
    }
    return adaptTrigger(this.client.logTrigger(config), (log) => ({
      log,
      data: decodeVetoedEvent(log.data),
    }))
  }
}
