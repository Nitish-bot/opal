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

export const OPAL_IDL = {"address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji","metadata":{"name":"opal","version":"0.1.0","spec":"0.1.0","description":"Opal answers Questions for markets on Solana"},"instructions":[{"name":"attest","discriminator":[83,148,120,119,144,139,117,160],"accounts":[{"name":"attester","docs":["The Question's Attester, which may sign through a CPI."],"signer":true},{"name":"question","writable":true}],"args":[{"name":"answer","type":"u8"}]},{"name":"create_independent_panel_question","discriminator":[226,231,178,150,82,158,110,163],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"question_config","type":{"defined":{"name":"QuestionConfig"}}},{"name":"panel_config","type":{"option":{"defined":{"name":"PanelConfig"}}}}]},{"name":"create_reviewed_panel_question","discriminator":[150,147,66,80,95,195,174,152],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"question_config","type":{"defined":{"name":"QuestionConfig"}}},{"name":"panel_config","type":{"option":{"defined":{"name":"PanelConfig"}}}},{"name":"review_config","type":{"defined":{"name":"ReviewConfig"}}}]},{"name":"create_trusted_attester_question","discriminator":[69,241,215,147,46,202,250,112],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"question_config","type":{"defined":{"name":"QuestionConfig"}}},{"name":"attest_config","type":{"defined":{"name":"AttestConfig"}}}]},{"name":"finalize","discriminator":[171,61,218,56,127,115,12,217],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"initialize_config","discriminator":[208,127,21,1,194,190,196,70],"accounts":[{"name":"upgrade_authority","writable":true,"signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"program","address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji"},{"name":"program_data"},{"name":"treasury"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}}]},{"name":"on_report","docs":["Receives a report from Chainlink's forwarder, which calls it by Anchor's","discriminator for the name `on_report`."],"discriminator":[214,173,18,221,173,148,151,208],"accounts":[{"name":"forwarder_state"},{"name":"forwarder_authority","docs":["The forwarder's authority for Opal, a PDA that only the forwarder can","sign for."],"signer":true},{"name":"question","writable":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}}],"args":[{"name":"metadata","type":"bytes"},{"name":"report","type":"bytes"}]},{"name":"overrule","discriminator":[45,112,237,150,209,83,76,127],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[{"name":"outcome","type":"u8"}]},{"name":"request_attempt","discriminator":[52,201,65,190,198,238,93,115],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"update_config","discriminator":[29,158,252,191,10,83,219,99],"accounts":[{"name":"admin","signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"treasury"}],"args":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}}]},{"name":"veto","discriminator":[190,152,69,226,61,150,107,215],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[]},{"name":"void_after_deadline","discriminator":[193,216,161,42,22,228,160,254],"accounts":[{"name":"question","writable":true}],"args":[]}],"accounts":[{"name":"Config","discriminator":[155,12,170,224,30,250,204,130]},{"name":"Question","discriminator":[111,22,150,220,181,122,118,127]}],"events":[{"name":"AnswerPosted","discriminator":[243,13,89,129,82,91,239,41]},{"name":"AttemptRequested","discriminator":[70,204,5,108,173,181,183,62]},{"name":"Finalized","discriminator":[4,77,242,80,20,152,247,252]},{"name":"Overruled","discriminator":[39,183,13,159,155,250,26,179]},{"name":"Vetoed","discriminator":[68,12,174,48,226,126,86,56]}],"errors":[{"code":6000,"name":"NotUpgradeAuthority","msg":"Only the program's upgrade authority can initialize the Config"},{"code":6001,"name":"NotAdmin","msg":"Only the Admin can update the Config"},{"code":6002,"name":"Overflow","msg":"A time, duration or count is too large"},{"code":6003,"name":"BeforeAskTime","msg":"The Question's Ask time hasn't come"},{"code":6004,"name":"AtOrAfterDeadline","msg":"The Question's Deadline has been reached"},{"code":6005,"name":"QuestionNotPending","msg":"The Question isn't Pending"},{"code":6006,"name":"AttemptIntervalNotPassed","msg":"The Question's Attempt interval hasn't passed since its last counted Attempt"},{"code":6007,"name":"RequestStillOpen","msg":"Another Attempt request is still open"},{"code":6008,"name":"BeforeDeadline","msg":"A Question can't be voided before its Deadline"},{"code":6009,"name":"WrongForwarderState","msg":"The report didn't come from the forwarder state in the Config"},{"code":6010,"name":"WrongForwarderAuthority","msg":"The report wasn't signed by the forwarder's authority for Opal"},{"code":6011,"name":"InvalidReportMetadata","msg":"The report's metadata isn't the 64 bytes CRE sends"},{"code":6012,"name":"WrongWorkflowOwner","msg":"The report came from a workflow owner the Config doesn't trust"},{"code":6013,"name":"WrongWorkflowName","msg":"The report came from a workflow name the Config doesn't trust"},{"code":6014,"name":"InvalidReportPayload","msg":"The report's payload isn't 5 bytes: a request number, then an Answer"},{"code":6015,"name":"InvalidOutcomeCount","msg":"The Question's Outcome count is out of range"},{"code":6016,"name":"InvalidSpecificationLength","msg":"The Specification's byte length is out of range"},{"code":6017,"name":"InvalidDeadline","msg":"The Deadline is out of range"},{"code":6018,"name":"InvalidAttemptInterval","msg":"The Attempt interval is out of range"},{"code":6019,"name":"InvalidMinimumConfidence","msg":"The minimum confidence is out of range"},{"code":6020,"name":"InvalidReviewWindow","msg":"The Review window is out of range"},{"code":6021,"name":"NoReviewStep","msg":"The Question's Route has no Review Step"},{"code":6022,"name":"NoPanelStep","msg":"The Question's Route has no Panel Step"},{"code":6023,"name":"NotReviewer","msg":"Only the Question's Reviewer can Veto or Overrule it"},{"code":6024,"name":"AnswerFinal","msg":"The Question's Answer is final"},{"code":6025,"name":"QuestionNotAnswered","msg":"The Question isn't Answered"},{"code":6026,"name":"OverruleNotAllowed","msg":"The Question's Reviewer isn't allowed to Overrule"},{"code":6027,"name":"InvalidOutcome","msg":"The Question has no Outcome at that index"},{"code":6028,"name":"ReviewWindowOpen","msg":"The Question's Review window hasn't ended"},{"code":6029,"name":"NoAttestStep","msg":"The Question's Route has no Attest Step"},{"code":6030,"name":"NotAttester","msg":"Only the Question's Attester can post its Answer"}],"types":[{"name":"AnswerPosted","type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"answer","docs":["An Outcome index, or `VOID_ANSWER`."],"type":"u8"},{"name":"decided_by","type":{"defined":{"name":"Decider"}}}]}},{"name":"AttemptRequested","docs":["Emitted when anyone requests an Attempt. The CRE workflow's Solana log","trigger starts one run for each."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"request_number","type":"u32"}]}},{"name":"AttestConfig","docs":["The Attest configuration on a Route with an Attest Step."],"type":{"kind":"struct","fields":[{"name":"attester","docs":["The address that posts the Answer, signing directly or through a CPI.","Opal checks nothing about its Answer but that it names an Outcome or","Void: checking the Specification's rules is up to the Attester."],"type":"pubkey"}]}},{"name":"Config","type":{"kind":"struct","fields":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}},{"name":"bump","type":"u8"}]}},{"name":"ConfigParams","type":{"kind":"struct","fields":[{"name":"admin","type":"pubkey"},{"name":"fee_mint","type":"pubkey"},{"name":"independent_panel_fee","type":"u64"},{"name":"reviewed_panel_fee","type":"u64"},{"name":"trusted_attester_fee","type":"u64"},{"name":"treasury","docs":["Token account of `fee_mint` that receives Fees."],"type":"pubkey"},{"name":"forwarder_program","type":"pubkey"},{"name":"forwarder_state","type":"pubkey"},{"name":"workflow_owner","type":{"array":["u8",20]}},{"name":"workflow_name","type":{"array":["u8",10]}}]}},{"name":"Decider","type":{"kind":"enum","variants":[{"name":"Panel"},{"name":"Reviewer"},{"name":"AttemptsExceeded"},{"name":"DeadlineExceeded"},{"name":"Attester"}]}},{"name":"Finalized","docs":["Emitted when anyone records an Answered Question as Resolved after its","Review window has ended."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}},{"name":"Overruled","docs":["Emitted when the Reviewer Overrules a Question, whose Answer is then the","Outcome at index `outcome`."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"outcome","type":"u8"}]}},{"name":"PanelConfig","docs":["The Panel configuration on a Route with a Panel Step. An Integrator that","gives none gets `DEFAULT_ATTEMPT_INTERVAL` and `DEFAULT_MINIMUM_CONFIDENCE`."],"type":{"kind":"struct","fields":[{"name":"attempt_interval","docs":["Seconds between counted Attempts, from 15 minutes to 10 days."],"type":"u64"},{"name":"minimum_confidence","docs":["Whole percent, from 51 to 100."],"type":"u8"}]}},{"name":"Question","docs":["A Question, at the PDA with seeds `question`, its creator and the creator's","64-bit ID. The creator, the state and the Route come first, at fixed","offsets, so indexers can filter on them."],"type":{"kind":"struct","fields":[{"name":"creator","type":"pubkey"},{"name":"state","type":{"defined":{"name":"QuestionState"}}},{"name":"route","type":{"defined":{"name":"Route"}}},{"name":"id","type":"u64"},{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","type":"i64"},{"name":"panel_config","docs":["`Some` if the Route has a Panel Step."],"type":{"option":{"defined":{"name":"PanelConfig"}}}},{"name":"review_config","docs":["`Some` if the Route has a Review Step."],"type":{"option":{"defined":{"name":"ReviewConfig"}}}},{"name":"attest_config","docs":["`Some` if the Route has an Attest Step."],"type":{"option":{"defined":{"name":"AttestConfig"}}}},{"name":"counted_attempts","type":"u8"},{"name":"request_number","docs":["The number of the latest Attempt request, or 0 before the first."],"type":"u32"},{"name":"requested_at","docs":["When the open Attempt request was made, or `None` if no request is open."],"type":{"option":"i64"}},{"name":"last_counted_attempt_at","type":{"option":"i64"}},{"name":"answer","docs":["The Outcome index the Answer names, or `VOID_ANSWER` if it is Void.","`None` while Pending."],"type":{"option":"u8"}},{"name":"decided_by","type":{"option":{"defined":{"name":"Decider"}}}},{"name":"posted_at","type":{"option":"i64"}},{"name":"final_at","docs":["When the Answer becomes final, so the Integrator can settle once","`final_at <= now`. `None` while Pending."],"type":{"option":"i64"}},{"name":"bump","type":"u8"}]}},{"name":"QuestionConfig","docs":["What an Integrator chooses for a Question on every Route."],"type":{"kind":"struct","fields":[{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","docs":["Defaults to 7 days after the Ask time."],"type":{"option":"i64"}}]}},{"name":"QuestionState","type":{"kind":"enum","variants":[{"name":"Pending"},{"name":"Answered"},{"name":"Resolved"}]}},{"name":"ReviewConfig","docs":["The Review configuration on a Route with a Review Step."],"type":{"kind":"struct","fields":[{"name":"reviewer","type":"pubkey"},{"name":"reviewer_can_overrule","type":"bool"},{"name":"review_window","docs":["Seconds after the Answer is posted during which the Reviewer can act,","from 1 second to 10 days."],"type":"u64"}]}},{"name":"Route","docs":["How a Question gets its Answer. The Integrator picks it by calling that","Route's creation instruction, and it never changes."],"type":{"kind":"enum","variants":[{"name":"IndependentPanel"},{"name":"ReviewedPanel"},{"name":"TrustedAttester"}]}},{"name":"Specification","docs":["The Question's Specification file on Arweave."],"type":{"kind":"struct","fields":[{"name":"arweave_transaction_id","docs":["The 32 bytes behind the 43-character base64url Arweave transaction ID."],"type":{"array":["u8",32]}},{"name":"length","docs":["Byte length."],"type":"u32"},{"name":"sha256","type":{"array":["u8",32]}}]}},{"name":"Vetoed","docs":["Emitted when the Reviewer Vetoes a Question, whose Answer is then Void."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}}],"constants":[{"name":"CONFIG_SEED","type":"bytes","value":"[99, 111, 110, 102, 105, 103]"},{"name":"DEFAULT_ATTEMPT_INTERVAL","docs":["The Attempt interval of a Question created without Panel configuration."],"type":"u64","value":"43200"},{"name":"DEFAULT_MINIMUM_CONFIDENCE","docs":["The minimum confidence of a Question created without Panel configuration."],"type":"u8","value":"67"},{"name":"FORWARDER_AUTHORITY_SEED","docs":["The first seed of the forwarder's authority for Opal, a PDA of Chainlink's","forwarder program."],"type":"bytes","value":"[102, 111, 114, 119, 97, 114, 100, 101, 114]"},{"name":"MAX_COUNTED_ATTEMPTS","docs":["Counted Attempts a Question gets before its Answer is Void."],"type":"u8","value":"3"},{"name":"QUESTION_SEED","type":"bytes","value":"[113, 117, 101, 115, 116, 105, 111, 110]"},{"name":"REQUEST_LIFETIME","docs":["Seconds an Attempt request stays open without a report. After that, anyone","can renew it with a new request number."],"type":"i64","value":"900"},{"name":"VOID_ANSWER","docs":["The Answer a Void Question stores in place of an Outcome index. A Question","has at most 32 Outcomes, so no index reaches it."],"type":"u8","value":"255"}]} as const

// Base64 of the compact IDL JSON, passed to log triggers as contractIdlJson.
const OPAL_IDL_BASE64 = 'eyJhZGRyZXNzIjoiOWlNZTh5dkVpaXhUVGN4cEphRldrNVNBTGFQb1hmZUcyTXRvVmQ0Q1dRamkiLCJtZXRhZGF0YSI6eyJuYW1lIjoib3BhbCIsInZlcnNpb24iOiIwLjEuMCIsInNwZWMiOiIwLjEuMCIsImRlc2NyaXB0aW9uIjoiT3BhbCBhbnN3ZXJzIFF1ZXN0aW9ucyBmb3IgbWFya2V0cyBvbiBTb2xhbmEifSwiaW5zdHJ1Y3Rpb25zIjpbeyJuYW1lIjoiYXR0ZXN0IiwiZGlzY3JpbWluYXRvciI6WzgzLDE0OCwxMjAsMTE5LDE0NCwxMzksMTE3LDE2MF0sImFjY291bnRzIjpbeyJuYW1lIjoiYXR0ZXN0ZXIiLCJkb2NzIjpbIlRoZSBRdWVzdGlvbidzIEF0dGVzdGVyLCB3aGljaCBtYXkgc2lnbiB0aHJvdWdoIGEgQ1BJLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9XSwiYXJncyI6W3sibmFtZSI6ImFuc3dlciIsInR5cGUiOiJ1OCJ9XX0seyJuYW1lIjoiY3JlYXRlX2luZGVwZW5kZW50X3BhbmVsX3F1ZXN0aW9uIiwiZGlzY3JpbWluYXRvciI6WzIyNiwyMzEsMTc4LDE1MCw4MiwxNTgsMTEwLDE2M10sImFjY291bnRzIjpbeyJuYW1lIjoiY3JlYXRvciIsImRvY3MiOlsiVGhlIEludGVncmF0b3IncyBwcm9ncmFtLCBhIFBEQSBpdCBjb250cm9scywgb3IgYW55IG90aGVyIHNpZ25lci4iXSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJwYXllciIsIndyaXRhYmxlIjp0cnVlLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWUsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOlsxMTMsMTE3LDEwMSwxMTUsMTE2LDEwNSwxMTEsMTEwXX0seyJraW5kIjoiYWNjb3VudCIsInBhdGgiOiJjcmVhdG9yIn0seyJraW5kIjoiYXJnIiwicGF0aCI6ImlkIn1dfX0seyJuYW1lIjoiY29uZmlnIiwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJmZWVfbWludCJ9LHsibmFtZSI6InBheWVyX3Rva2VuX2FjY291bnQiLCJ3cml0YWJsZSI6dHJ1ZX0seyJuYW1lIjoidHJlYXN1cnkiLCJ3cml0YWJsZSI6dHJ1ZX0seyJuYW1lIjoidG9rZW5fcHJvZ3JhbSJ9LHsibmFtZSI6InN5c3RlbV9wcm9ncmFtIiwiYWRkcmVzcyI6IjExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExIn1dLCJhcmdzIjpbeyJuYW1lIjoiaWQiLCJ0eXBlIjoidTY0In0seyJuYW1lIjoicXVlc3Rpb25fY29uZmlnIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJRdWVzdGlvbkNvbmZpZyJ9fX0seyJuYW1lIjoicGFuZWxfY29uZmlnIiwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiUGFuZWxDb25maWcifX19fV19LHsibmFtZSI6ImNyZWF0ZV9yZXZpZXdlZF9wYW5lbF9xdWVzdGlvbiIsImRpc2NyaW1pbmF0b3IiOlsxNTAsMTQ3LDY2LDgwLDk1LDE5NSwxNzQsMTUyXSwiYWNjb3VudHMiOlt7Im5hbWUiOiJjcmVhdG9yIiwiZG9jcyI6WyJUaGUgSW50ZWdyYXRvcidzIHByb2dyYW0sIGEgUERBIGl0IGNvbnRyb2xzLCBvciBhbnkgb3RoZXIgc2lnbmVyLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InBheWVyIiwid3JpdGFibGUiOnRydWUsInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZSwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6WzExMywxMTcsMTAxLDExNSwxMTYsMTA1LDExMSwxMTBdfSx7ImtpbmQiOiJhY2NvdW50IiwicGF0aCI6ImNyZWF0b3IifSx7ImtpbmQiOiJhcmciLCJwYXRoIjoiaWQifV19fSx7Im5hbWUiOiJjb25maWciLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbOTksMTExLDExMCwxMDIsMTA1LDEwM119XX19LHsibmFtZSI6ImZlZV9taW50In0seyJuYW1lIjoicGF5ZXJfdG9rZW5fYWNjb3VudCIsIndyaXRhYmxlIjp0cnVlfSx7Im5hbWUiOiJ0cmVhc3VyeSIsIndyaXRhYmxlIjp0cnVlfSx7Im5hbWUiOiJ0b2tlbl9wcm9ncmFtIn0seyJuYW1lIjoic3lzdGVtX3Byb2dyYW0iLCJhZGRyZXNzIjoiMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTEifV0sImFyZ3MiOlt7Im5hbWUiOiJpZCIsInR5cGUiOiJ1NjQifSx7Im5hbWUiOiJxdWVzdGlvbl9jb25maWciLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlF1ZXN0aW9uQ29uZmlnIn19fSx7Im5hbWUiOiJwYW5lbF9jb25maWciLCJ0eXBlIjp7Im9wdGlvbiI6eyJkZWZpbmVkIjp7Im5hbWUiOiJQYW5lbENvbmZpZyJ9fX19LHsibmFtZSI6InJldmlld19jb25maWciLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJldmlld0NvbmZpZyJ9fX1dfSx7Im5hbWUiOiJjcmVhdGVfdHJ1c3RlZF9hdHRlc3Rlcl9xdWVzdGlvbiIsImRpc2NyaW1pbmF0b3IiOls2OSwyNDEsMjE1LDE0Nyw0NiwyMDIsMjUwLDExMl0sImFjY291bnRzIjpbeyJuYW1lIjoiY3JlYXRvciIsImRvY3MiOlsiVGhlIEludGVncmF0b3IncyBwcm9ncmFtLCBhIFBEQSBpdCBjb250cm9scywgb3IgYW55IG90aGVyIHNpZ25lci4iXSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJwYXllciIsIndyaXRhYmxlIjp0cnVlLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWUsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOlsxMTMsMTE3LDEwMSwxMTUsMTE2LDEwNSwxMTEsMTEwXX0seyJraW5kIjoiYWNjb3VudCIsInBhdGgiOiJjcmVhdG9yIn0seyJraW5kIjoiYXJnIiwicGF0aCI6ImlkIn1dfX0seyJuYW1lIjoiY29uZmlnIiwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJmZWVfbWludCJ9LHsibmFtZSI6InBheWVyX3Rva2VuX2FjY291bnQiLCJ3cml0YWJsZSI6dHJ1ZX0seyJuYW1lIjoidHJlYXN1cnkiLCJ3cml0YWJsZSI6dHJ1ZX0seyJuYW1lIjoidG9rZW5fcHJvZ3JhbSJ9LHsibmFtZSI6InN5c3RlbV9wcm9ncmFtIiwiYWRkcmVzcyI6IjExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExIn1dLCJhcmdzIjpbeyJuYW1lIjoiaWQiLCJ0eXBlIjoidTY0In0seyJuYW1lIjoicXVlc3Rpb25fY29uZmlnIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJRdWVzdGlvbkNvbmZpZyJ9fX0seyJuYW1lIjoiYXR0ZXN0X2NvbmZpZyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQXR0ZXN0Q29uZmlnIn19fV19LHsibmFtZSI6ImZpbmFsaXplIiwiZGlzY3JpbWluYXRvciI6WzE3MSw2MSwyMTgsNTYsMTI3LDExNSwxMiwyMTddLCJhY2NvdW50cyI6W3sibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9XSwiYXJncyI6W119LHsibmFtZSI6ImluaXRpYWxpemVfY29uZmlnIiwiZGlzY3JpbWluYXRvciI6WzIwOCwxMjcsMjEsMSwxOTQsMTkwLDE5Niw3MF0sImFjY291bnRzIjpbeyJuYW1lIjoidXBncmFkZV9hdXRob3JpdHkiLCJ3cml0YWJsZSI6dHJ1ZSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJjb25maWciLCJ3cml0YWJsZSI6dHJ1ZSwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJwcm9ncmFtIiwiYWRkcmVzcyI6IjlpTWU4eXZFaWl4VFRjeHBKYUZXazVTQUxhUG9YZmVHMk10b1ZkNENXUWppIn0seyJuYW1lIjoicHJvZ3JhbV9kYXRhIn0seyJuYW1lIjoidHJlYXN1cnkifSx7Im5hbWUiOiJzeXN0ZW1fcHJvZ3JhbSIsImFkZHJlc3MiOiIxMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMSJ9XSwiYXJncyI6W3sibmFtZSI6InBhcmFtcyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQ29uZmlnUGFyYW1zIn19fV19LHsibmFtZSI6Im9uX3JlcG9ydCIsImRvY3MiOlsiUmVjZWl2ZXMgYSByZXBvcnQgZnJvbSBDaGFpbmxpbmsncyBmb3J3YXJkZXIsIHdoaWNoIGNhbGxzIGl0IGJ5IEFuY2hvcidzIiwiZGlzY3JpbWluYXRvciBmb3IgdGhlIG5hbWUgYG9uX3JlcG9ydGAuIl0sImRpc2NyaW1pbmF0b3IiOlsyMTQsMTczLDE4LDIyMSwxNzMsMTQ4LDE1MSwyMDhdLCJhY2NvdW50cyI6W3sibmFtZSI6ImZvcndhcmRlcl9zdGF0ZSJ9LHsibmFtZSI6ImZvcndhcmRlcl9hdXRob3JpdHkiLCJkb2NzIjpbIlRoZSBmb3J3YXJkZXIncyBhdXRob3JpdHkgZm9yIE9wYWwsIGEgUERBIHRoYXQgb25seSB0aGUgZm9yd2FyZGVyIGNhbiIsInNpZ24gZm9yLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX1dLCJhcmdzIjpbeyJuYW1lIjoibWV0YWRhdGEiLCJ0eXBlIjoiYnl0ZXMifSx7Im5hbWUiOiJyZXBvcnQiLCJ0eXBlIjoiYnl0ZXMifV19LHsibmFtZSI6Im92ZXJydWxlIiwiZGlzY3JpbWluYXRvciI6WzQ1LDExMiwyMzcsMTUwLDIwOSw4Myw3NiwxMjddLCJhY2NvdW50cyI6W3sibmFtZSI6InJldmlld2VyIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOlt7Im5hbWUiOiJvdXRjb21lIiwidHlwZSI6InU4In1dfSx7Im5hbWUiOiJyZXF1ZXN0X2F0dGVtcHQiLCJkaXNjcmltaW5hdG9yIjpbNTIsMjAxLDY1LDE5MCwxOTgsMjM4LDkzLDExNV0sImFjY291bnRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX0seyJuYW1lIjoidXBkYXRlX2NvbmZpZyIsImRpc2NyaW1pbmF0b3IiOlsyOSwxNTgsMjUyLDE5MSwxMCw4MywyMTksOTldLCJhY2NvdW50cyI6W3sibmFtZSI6ImFkbWluIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJjb25maWciLCJ3cml0YWJsZSI6dHJ1ZSwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJ0cmVhc3VyeSJ9XSwiYXJncyI6W3sibmFtZSI6InBhcmFtcyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQ29uZmlnUGFyYW1zIn19fV19LHsibmFtZSI6InZldG8iLCJkaXNjcmltaW5hdG9yIjpbMTkwLDE1Miw2OSwyMjYsNjEsMTUwLDEwNywyMTVdLCJhY2NvdW50cyI6W3sibmFtZSI6InJldmlld2VyIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOltdfSx7Im5hbWUiOiJ2b2lkX2FmdGVyX2RlYWRsaW5lIiwiZGlzY3JpbWluYXRvciI6WzE5MywyMTYsMTYxLDQyLDIyLDIyOCwxNjAsMjU0XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOltdfV0sImFjY291bnRzIjpbeyJuYW1lIjoiQ29uZmlnIiwiZGlzY3JpbWluYXRvciI6WzE1NSwxMiwxNzAsMjI0LDMwLDI1MCwyMDQsMTMwXX0seyJuYW1lIjoiUXVlc3Rpb24iLCJkaXNjcmltaW5hdG9yIjpbMTExLDIyLDE1MCwyMjAsMTgxLDEyMiwxMTgsMTI3XX1dLCJldmVudHMiOlt7Im5hbWUiOiJBbnN3ZXJQb3N0ZWQiLCJkaXNjcmltaW5hdG9yIjpbMjQzLDEzLDg5LDEyOSw4Miw5MSwyMzksNDFdfSx7Im5hbWUiOiJBdHRlbXB0UmVxdWVzdGVkIiwiZGlzY3JpbWluYXRvciI6WzcwLDIwNCw1LDEwOCwxNzMsMTgxLDE4Myw2Ml19LHsibmFtZSI6IkZpbmFsaXplZCIsImRpc2NyaW1pbmF0b3IiOls0LDc3LDI0Miw4MCwyMCwxNTIsMjQ3LDI1Ml19LHsibmFtZSI6Ik92ZXJydWxlZCIsImRpc2NyaW1pbmF0b3IiOlszOSwxODMsMTMsMTU5LDE1NSwyNTAsMjYsMTc5XX0seyJuYW1lIjoiVmV0b2VkIiwiZGlzY3JpbWluYXRvciI6WzY4LDEyLDE3NCw0OCwyMjYsMTI2LDg2LDU2XX1dLCJlcnJvcnMiOlt7ImNvZGUiOjYwMDAsIm5hbWUiOiJOb3RVcGdyYWRlQXV0aG9yaXR5IiwibXNnIjoiT25seSB0aGUgcHJvZ3JhbSdzIHVwZ3JhZGUgYXV0aG9yaXR5IGNhbiBpbml0aWFsaXplIHRoZSBDb25maWcifSx7ImNvZGUiOjYwMDEsIm5hbWUiOiJOb3RBZG1pbiIsIm1zZyI6Ik9ubHkgdGhlIEFkbWluIGNhbiB1cGRhdGUgdGhlIENvbmZpZyJ9LHsiY29kZSI6NjAwMiwibmFtZSI6Ik92ZXJmbG93IiwibXNnIjoiQSB0aW1lLCBkdXJhdGlvbiBvciBjb3VudCBpcyB0b28gbGFyZ2UifSx7ImNvZGUiOjYwMDMsIm5hbWUiOiJCZWZvcmVBc2tUaW1lIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgQXNrIHRpbWUgaGFzbid0IGNvbWUifSx7ImNvZGUiOjYwMDQsIm5hbWUiOiJBdE9yQWZ0ZXJEZWFkbGluZSIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIERlYWRsaW5lIGhhcyBiZWVuIHJlYWNoZWQifSx7ImNvZGUiOjYwMDUsIm5hbWUiOiJRdWVzdGlvbk5vdFBlbmRpbmciLCJtc2ciOiJUaGUgUXVlc3Rpb24gaXNuJ3QgUGVuZGluZyJ9LHsiY29kZSI6NjAwNiwibmFtZSI6IkF0dGVtcHRJbnRlcnZhbE5vdFBhc3NlZCIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIEF0dGVtcHQgaW50ZXJ2YWwgaGFzbid0IHBhc3NlZCBzaW5jZSBpdHMgbGFzdCBjb3VudGVkIEF0dGVtcHQifSx7ImNvZGUiOjYwMDcsIm5hbWUiOiJSZXF1ZXN0U3RpbGxPcGVuIiwibXNnIjoiQW5vdGhlciBBdHRlbXB0IHJlcXVlc3QgaXMgc3RpbGwgb3BlbiJ9LHsiY29kZSI6NjAwOCwibmFtZSI6IkJlZm9yZURlYWRsaW5lIiwibXNnIjoiQSBRdWVzdGlvbiBjYW4ndCBiZSB2b2lkZWQgYmVmb3JlIGl0cyBEZWFkbGluZSJ9LHsiY29kZSI6NjAwOSwibmFtZSI6Ildyb25nRm9yd2FyZGVyU3RhdGUiLCJtc2ciOiJUaGUgcmVwb3J0IGRpZG4ndCBjb21lIGZyb20gdGhlIGZvcndhcmRlciBzdGF0ZSBpbiB0aGUgQ29uZmlnIn0seyJjb2RlIjo2MDEwLCJuYW1lIjoiV3JvbmdGb3J3YXJkZXJBdXRob3JpdHkiLCJtc2ciOiJUaGUgcmVwb3J0IHdhc24ndCBzaWduZWQgYnkgdGhlIGZvcndhcmRlcidzIGF1dGhvcml0eSBmb3IgT3BhbCJ9LHsiY29kZSI6NjAxMSwibmFtZSI6IkludmFsaWRSZXBvcnRNZXRhZGF0YSIsIm1zZyI6IlRoZSByZXBvcnQncyBtZXRhZGF0YSBpc24ndCB0aGUgNjQgYnl0ZXMgQ1JFIHNlbmRzIn0seyJjb2RlIjo2MDEyLCJuYW1lIjoiV3JvbmdXb3JrZmxvd093bmVyIiwibXNnIjoiVGhlIHJlcG9ydCBjYW1lIGZyb20gYSB3b3JrZmxvdyBvd25lciB0aGUgQ29uZmlnIGRvZXNuJ3QgdHJ1c3QifSx7ImNvZGUiOjYwMTMsIm5hbWUiOiJXcm9uZ1dvcmtmbG93TmFtZSIsIm1zZyI6IlRoZSByZXBvcnQgY2FtZSBmcm9tIGEgd29ya2Zsb3cgbmFtZSB0aGUgQ29uZmlnIGRvZXNuJ3QgdHJ1c3QifSx7ImNvZGUiOjYwMTQsIm5hbWUiOiJJbnZhbGlkUmVwb3J0UGF5bG9hZCIsIm1zZyI6IlRoZSByZXBvcnQncyBwYXlsb2FkIGlzbid0IDUgYnl0ZXM6IGEgcmVxdWVzdCBudW1iZXIsIHRoZW4gYW4gQW5zd2VyIn0seyJjb2RlIjo2MDE1LCJuYW1lIjoiSW52YWxpZE91dGNvbWVDb3VudCIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIE91dGNvbWUgY291bnQgaXMgb3V0IG9mIHJhbmdlIn0seyJjb2RlIjo2MDE2LCJuYW1lIjoiSW52YWxpZFNwZWNpZmljYXRpb25MZW5ndGgiLCJtc2ciOiJUaGUgU3BlY2lmaWNhdGlvbidzIGJ5dGUgbGVuZ3RoIGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAxNywibmFtZSI6IkludmFsaWREZWFkbGluZSIsIm1zZyI6IlRoZSBEZWFkbGluZSBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMTgsIm5hbWUiOiJJbnZhbGlkQXR0ZW1wdEludGVydmFsIiwibXNnIjoiVGhlIEF0dGVtcHQgaW50ZXJ2YWwgaXMgb3V0IG9mIHJhbmdlIn0seyJjb2RlIjo2MDE5LCJuYW1lIjoiSW52YWxpZE1pbmltdW1Db25maWRlbmNlIiwibXNnIjoiVGhlIG1pbmltdW0gY29uZmlkZW5jZSBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMjAsIm5hbWUiOiJJbnZhbGlkUmV2aWV3V2luZG93IiwibXNnIjoiVGhlIFJldmlldyB3aW5kb3cgaXMgb3V0IG9mIHJhbmdlIn0seyJjb2RlIjo2MDIxLCJuYW1lIjoiTm9SZXZpZXdTdGVwIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgUm91dGUgaGFzIG5vIFJldmlldyBTdGVwIn0seyJjb2RlIjo2MDIyLCJuYW1lIjoiTm9QYW5lbFN0ZXAiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBSb3V0ZSBoYXMgbm8gUGFuZWwgU3RlcCJ9LHsiY29kZSI6NjAyMywibmFtZSI6Ik5vdFJldmlld2VyIiwibXNnIjoiT25seSB0aGUgUXVlc3Rpb24ncyBSZXZpZXdlciBjYW4gVmV0byBvciBPdmVycnVsZSBpdCJ9LHsiY29kZSI6NjAyNCwibmFtZSI6IkFuc3dlckZpbmFsIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgQW5zd2VyIGlzIGZpbmFsIn0seyJjb2RlIjo2MDI1LCJuYW1lIjoiUXVlc3Rpb25Ob3RBbnN3ZXJlZCIsIm1zZyI6IlRoZSBRdWVzdGlvbiBpc24ndCBBbnN3ZXJlZCJ9LHsiY29kZSI6NjAyNiwibmFtZSI6Ik92ZXJydWxlTm90QWxsb3dlZCIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIFJldmlld2VyIGlzbid0IGFsbG93ZWQgdG8gT3ZlcnJ1bGUifSx7ImNvZGUiOjYwMjcsIm5hbWUiOiJJbnZhbGlkT3V0Y29tZSIsIm1zZyI6IlRoZSBRdWVzdGlvbiBoYXMgbm8gT3V0Y29tZSBhdCB0aGF0IGluZGV4In0seyJjb2RlIjo2MDI4LCJuYW1lIjoiUmV2aWV3V2luZG93T3BlbiIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIFJldmlldyB3aW5kb3cgaGFzbid0IGVuZGVkIn0seyJjb2RlIjo2MDI5LCJuYW1lIjoiTm9BdHRlc3RTdGVwIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgUm91dGUgaGFzIG5vIEF0dGVzdCBTdGVwIn0seyJjb2RlIjo2MDMwLCJuYW1lIjoiTm90QXR0ZXN0ZXIiLCJtc2ciOiJPbmx5IHRoZSBRdWVzdGlvbidzIEF0dGVzdGVyIGNhbiBwb3N0IGl0cyBBbnN3ZXIifV0sInR5cGVzIjpbeyJuYW1lIjoiQW5zd2VyUG9zdGVkIiwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiYW5zd2VyIiwiZG9jcyI6WyJBbiBPdXRjb21lIGluZGV4LCBvciBgVk9JRF9BTlNXRVJgLiJdLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJkZWNpZGVkX2J5IiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJEZWNpZGVyIn19fV19fSx7Im5hbWUiOiJBdHRlbXB0UmVxdWVzdGVkIiwiZG9jcyI6WyJFbWl0dGVkIHdoZW4gYW55b25lIHJlcXVlc3RzIGFuIEF0dGVtcHQuIFRoZSBDUkUgd29ya2Zsb3cncyBTb2xhbmEgbG9nIiwidHJpZ2dlciBzdGFydHMgb25lIHJ1biBmb3IgZWFjaC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoicmVxdWVzdF9udW1iZXIiLCJ0eXBlIjoidTMyIn1dfX0seyJuYW1lIjoiQXR0ZXN0Q29uZmlnIiwiZG9jcyI6WyJUaGUgQXR0ZXN0IGNvbmZpZ3VyYXRpb24gb24gYSBSb3V0ZSB3aXRoIGFuIEF0dGVzdCBTdGVwLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJhdHRlc3RlciIsImRvY3MiOlsiVGhlIGFkZHJlc3MgdGhhdCBwb3N0cyB0aGUgQW5zd2VyLCBzaWduaW5nIGRpcmVjdGx5IG9yIHRocm91Z2ggYSBDUEkuIiwiT3BhbCBjaGVja3Mgbm90aGluZyBhYm91dCBpdHMgQW5zd2VyIGJ1dCB0aGF0IGl0IG5hbWVzIGFuIE91dGNvbWUgb3IiLCJWb2lkOiBjaGVja2luZyB0aGUgU3BlY2lmaWNhdGlvbidzIHJ1bGVzIGlzIHVwIHRvIHRoZSBBdHRlc3Rlci4iXSwidHlwZSI6InB1YmtleSJ9XX19LHsibmFtZSI6IkNvbmZpZyIsInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InBhcmFtcyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQ29uZmlnUGFyYW1zIn19fSx7Im5hbWUiOiJidW1wIiwidHlwZSI6InU4In1dfX0seyJuYW1lIjoiQ29uZmlnUGFyYW1zIiwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiYWRtaW4iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiZmVlX21pbnQiLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiaW5kZXBlbmRlbnRfcGFuZWxfZmVlIiwidHlwZSI6InU2NCJ9LHsibmFtZSI6InJldmlld2VkX3BhbmVsX2ZlZSIsInR5cGUiOiJ1NjQifSx7Im5hbWUiOiJ0cnVzdGVkX2F0dGVzdGVyX2ZlZSIsInR5cGUiOiJ1NjQifSx7Im5hbWUiOiJ0cmVhc3VyeSIsImRvY3MiOlsiVG9rZW4gYWNjb3VudCBvZiBgZmVlX21pbnRgIHRoYXQgcmVjZWl2ZXMgRmVlcy4iXSwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6ImZvcndhcmRlcl9wcm9ncmFtIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6ImZvcndhcmRlcl9zdGF0ZSIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJ3b3JrZmxvd19vd25lciIsInR5cGUiOnsiYXJyYXkiOlsidTgiLDIwXX19LHsibmFtZSI6IndvcmtmbG93X25hbWUiLCJ0eXBlIjp7ImFycmF5IjpbInU4IiwxMF19fV19fSx7Im5hbWUiOiJEZWNpZGVyIiwidHlwZSI6eyJraW5kIjoiZW51bSIsInZhcmlhbnRzIjpbeyJuYW1lIjoiUGFuZWwifSx7Im5hbWUiOiJSZXZpZXdlciJ9LHsibmFtZSI6IkF0dGVtcHRzRXhjZWVkZWQifSx7Im5hbWUiOiJEZWFkbGluZUV4Y2VlZGVkIn0seyJuYW1lIjoiQXR0ZXN0ZXIifV19fSx7Im5hbWUiOiJGaW5hbGl6ZWQiLCJkb2NzIjpbIkVtaXR0ZWQgd2hlbiBhbnlvbmUgcmVjb3JkcyBhbiBBbnN3ZXJlZCBRdWVzdGlvbiBhcyBSZXNvbHZlZCBhZnRlciBpdHMiLCJSZXZpZXcgd2luZG93IGhhcyBlbmRlZC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In1dfX0seyJuYW1lIjoiT3ZlcnJ1bGVkIiwiZG9jcyI6WyJFbWl0dGVkIHdoZW4gdGhlIFJldmlld2VyIE92ZXJydWxlcyBhIFF1ZXN0aW9uLCB3aG9zZSBBbnN3ZXIgaXMgdGhlbiB0aGUiLCJPdXRjb21lIGF0IGluZGV4IGBvdXRjb21lYC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoib3V0Y29tZSIsInR5cGUiOiJ1OCJ9XX19LHsibmFtZSI6IlBhbmVsQ29uZmlnIiwiZG9jcyI6WyJUaGUgUGFuZWwgY29uZmlndXJhdGlvbiBvbiBhIFJvdXRlIHdpdGggYSBQYW5lbCBTdGVwLiBBbiBJbnRlZ3JhdG9yIHRoYXQiLCJnaXZlcyBub25lIGdldHMgYERFRkFVTFRfQVRURU1QVF9JTlRFUlZBTGAgYW5kIGBERUZBVUxUX01JTklNVU1fQ09ORklERU5DRWAuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImF0dGVtcHRfaW50ZXJ2YWwiLCJkb2NzIjpbIlNlY29uZHMgYmV0d2VlbiBjb3VudGVkIEF0dGVtcHRzLCBmcm9tIDE1IG1pbnV0ZXMgdG8gMTAgZGF5cy4iXSwidHlwZSI6InU2NCJ9LHsibmFtZSI6Im1pbmltdW1fY29uZmlkZW5jZSIsImRvY3MiOlsiV2hvbGUgcGVyY2VudCwgZnJvbSA1MSB0byAxMDAuIl0sInR5cGUiOiJ1OCJ9XX19LHsibmFtZSI6IlF1ZXN0aW9uIiwiZG9jcyI6WyJBIFF1ZXN0aW9uLCBhdCB0aGUgUERBIHdpdGggc2VlZHMgYHF1ZXN0aW9uYCwgaXRzIGNyZWF0b3IgYW5kIHRoZSBjcmVhdG9yJ3MiLCI2NC1iaXQgSUQuIFRoZSBjcmVhdG9yLCB0aGUgc3RhdGUgYW5kIHRoZSBSb3V0ZSBjb21lIGZpcnN0LCBhdCBmaXhlZCIsIm9mZnNldHMsIHNvIGluZGV4ZXJzIGNhbiBmaWx0ZXIgb24gdGhlbS4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiY3JlYXRvciIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJzdGF0ZSIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUXVlc3Rpb25TdGF0ZSJ9fX0seyJuYW1lIjoicm91dGUiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlIn19fSx7Im5hbWUiOiJpZCIsInR5cGUiOiJ1NjQifSx7Im5hbWUiOiJzcGVjaWZpY2F0aW9uIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJTcGVjaWZpY2F0aW9uIn19fSx7Im5hbWUiOiJvdXRjb21lX2NvdW50IiwidHlwZSI6InU4In0seyJuYW1lIjoiYXNrX3RpbWUiLCJ0eXBlIjoiaTY0In0seyJuYW1lIjoiZGVhZGxpbmUiLCJ0eXBlIjoiaTY0In0seyJuYW1lIjoicGFuZWxfY29uZmlnIiwiZG9jcyI6WyJgU29tZWAgaWYgdGhlIFJvdXRlIGhhcyBhIFBhbmVsIFN0ZXAuIl0sInR5cGUiOnsib3B0aW9uIjp7ImRlZmluZWQiOnsibmFtZSI6IlBhbmVsQ29uZmlnIn19fX0seyJuYW1lIjoicmV2aWV3X2NvbmZpZyIsImRvY3MiOlsiYFNvbWVgIGlmIHRoZSBSb3V0ZSBoYXMgYSBSZXZpZXcgU3RlcC4iXSwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiUmV2aWV3Q29uZmlnIn19fX0seyJuYW1lIjoiYXR0ZXN0X2NvbmZpZyIsImRvY3MiOlsiYFNvbWVgIGlmIHRoZSBSb3V0ZSBoYXMgYW4gQXR0ZXN0IFN0ZXAuIl0sInR5cGUiOnsib3B0aW9uIjp7ImRlZmluZWQiOnsibmFtZSI6IkF0dGVzdENvbmZpZyJ9fX19LHsibmFtZSI6ImNvdW50ZWRfYXR0ZW1wdHMiLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJyZXF1ZXN0X251bWJlciIsImRvY3MiOlsiVGhlIG51bWJlciBvZiB0aGUgbGF0ZXN0IEF0dGVtcHQgcmVxdWVzdCwgb3IgMCBiZWZvcmUgdGhlIGZpcnN0LiJdLCJ0eXBlIjoidTMyIn0seyJuYW1lIjoicmVxdWVzdGVkX2F0IiwiZG9jcyI6WyJXaGVuIHRoZSBvcGVuIEF0dGVtcHQgcmVxdWVzdCB3YXMgbWFkZSwgb3IgYE5vbmVgIGlmIG5vIHJlcXVlc3QgaXMgb3Blbi4iXSwidHlwZSI6eyJvcHRpb24iOiJpNjQifX0seyJuYW1lIjoibGFzdF9jb3VudGVkX2F0dGVtcHRfYXQiLCJ0eXBlIjp7Im9wdGlvbiI6Imk2NCJ9fSx7Im5hbWUiOiJhbnN3ZXIiLCJkb2NzIjpbIlRoZSBPdXRjb21lIGluZGV4IHRoZSBBbnN3ZXIgbmFtZXMsIG9yIGBWT0lEX0FOU1dFUmAgaWYgaXQgaXMgVm9pZC4iLCJgTm9uZWAgd2hpbGUgUGVuZGluZy4iXSwidHlwZSI6eyJvcHRpb24iOiJ1OCJ9fSx7Im5hbWUiOiJkZWNpZGVkX2J5IiwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiRGVjaWRlciJ9fX19LHsibmFtZSI6InBvc3RlZF9hdCIsInR5cGUiOnsib3B0aW9uIjoiaTY0In19LHsibmFtZSI6ImZpbmFsX2F0IiwiZG9jcyI6WyJXaGVuIHRoZSBBbnN3ZXIgYmVjb21lcyBmaW5hbCwgc28gdGhlIEludGVncmF0b3IgY2FuIHNldHRsZSBvbmNlIiwiYGZpbmFsX2F0IDw9IG5vd2AuIGBOb25lYCB3aGlsZSBQZW5kaW5nLiJdLCJ0eXBlIjp7Im9wdGlvbiI6Imk2NCJ9fSx7Im5hbWUiOiJidW1wIiwidHlwZSI6InU4In1dfX0seyJuYW1lIjoiUXVlc3Rpb25Db25maWciLCJkb2NzIjpbIldoYXQgYW4gSW50ZWdyYXRvciBjaG9vc2VzIGZvciBhIFF1ZXN0aW9uIG9uIGV2ZXJ5IFJvdXRlLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJzcGVjaWZpY2F0aW9uIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJTcGVjaWZpY2F0aW9uIn19fSx7Im5hbWUiOiJvdXRjb21lX2NvdW50IiwidHlwZSI6InU4In0seyJuYW1lIjoiYXNrX3RpbWUiLCJ0eXBlIjoiaTY0In0seyJuYW1lIjoiZGVhZGxpbmUiLCJkb2NzIjpbIkRlZmF1bHRzIHRvIDcgZGF5cyBhZnRlciB0aGUgQXNrIHRpbWUuIl0sInR5cGUiOnsib3B0aW9uIjoiaTY0In19XX19LHsibmFtZSI6IlF1ZXN0aW9uU3RhdGUiLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJQZW5kaW5nIn0seyJuYW1lIjoiQW5zd2VyZWQifSx7Im5hbWUiOiJSZXNvbHZlZCJ9XX19LHsibmFtZSI6IlJldmlld0NvbmZpZyIsImRvY3MiOlsiVGhlIFJldmlldyBjb25maWd1cmF0aW9uIG9uIGEgUm91dGUgd2l0aCBhIFJldmlldyBTdGVwLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJyZXZpZXdlciIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJyZXZpZXdlcl9jYW5fb3ZlcnJ1bGUiLCJ0eXBlIjoiYm9vbCJ9LHsibmFtZSI6InJldmlld193aW5kb3ciLCJkb2NzIjpbIlNlY29uZHMgYWZ0ZXIgdGhlIEFuc3dlciBpcyBwb3N0ZWQgZHVyaW5nIHdoaWNoIHRoZSBSZXZpZXdlciBjYW4gYWN0LCIsImZyb20gMSBzZWNvbmQgdG8gMTAgZGF5cy4iXSwidHlwZSI6InU2NCJ9XX19LHsibmFtZSI6IlJvdXRlIiwiZG9jcyI6WyJIb3cgYSBRdWVzdGlvbiBnZXRzIGl0cyBBbnN3ZXIuIFRoZSBJbnRlZ3JhdG9yIHBpY2tzIGl0IGJ5IGNhbGxpbmcgdGhhdCIsIlJvdXRlJ3MgY3JlYXRpb24gaW5zdHJ1Y3Rpb24sIGFuZCBpdCBuZXZlciBjaGFuZ2VzLiJdLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJJbmRlcGVuZGVudFBhbmVsIn0seyJuYW1lIjoiUmV2aWV3ZWRQYW5lbCJ9LHsibmFtZSI6IlRydXN0ZWRBdHRlc3RlciJ9XX19LHsibmFtZSI6IlNwZWNpZmljYXRpb24iLCJkb2NzIjpbIlRoZSBRdWVzdGlvbidzIFNwZWNpZmljYXRpb24gZmlsZSBvbiBBcndlYXZlLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJhcndlYXZlX3RyYW5zYWN0aW9uX2lkIiwiZG9jcyI6WyJUaGUgMzIgYnl0ZXMgYmVoaW5kIHRoZSA0My1jaGFyYWN0ZXIgYmFzZTY0dXJsIEFyd2VhdmUgdHJhbnNhY3Rpb24gSUQuIl0sInR5cGUiOnsiYXJyYXkiOlsidTgiLDMyXX19LHsibmFtZSI6Imxlbmd0aCIsImRvY3MiOlsiQnl0ZSBsZW5ndGguIl0sInR5cGUiOiJ1MzIifSx7Im5hbWUiOiJzaGEyNTYiLCJ0eXBlIjp7ImFycmF5IjpbInU4IiwzMl19fV19fSx7Im5hbWUiOiJWZXRvZWQiLCJkb2NzIjpbIkVtaXR0ZWQgd2hlbiB0aGUgUmV2aWV3ZXIgVmV0b2VzIGEgUXVlc3Rpb24sIHdob3NlIEFuc3dlciBpcyB0aGVuIFZvaWQuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InF1ZXN0aW9uIiwidHlwZSI6InB1YmtleSJ9XX19XSwiY29uc3RhbnRzIjpbeyJuYW1lIjoiQ09ORklHX1NFRUQiLCJ0eXBlIjoiYnl0ZXMiLCJ2YWx1ZSI6Ils5OSwgMTExLCAxMTAsIDEwMiwgMTA1LCAxMDNdIn0seyJuYW1lIjoiREVGQVVMVF9BVFRFTVBUX0lOVEVSVkFMIiwiZG9jcyI6WyJUaGUgQXR0ZW1wdCBpbnRlcnZhbCBvZiBhIFF1ZXN0aW9uIGNyZWF0ZWQgd2l0aG91dCBQYW5lbCBjb25maWd1cmF0aW9uLiJdLCJ0eXBlIjoidTY0IiwidmFsdWUiOiI0MzIwMCJ9LHsibmFtZSI6IkRFRkFVTFRfTUlOSU1VTV9DT05GSURFTkNFIiwiZG9jcyI6WyJUaGUgbWluaW11bSBjb25maWRlbmNlIG9mIGEgUXVlc3Rpb24gY3JlYXRlZCB3aXRob3V0IFBhbmVsIGNvbmZpZ3VyYXRpb24uIl0sInR5cGUiOiJ1OCIsInZhbHVlIjoiNjcifSx7Im5hbWUiOiJGT1JXQVJERVJfQVVUSE9SSVRZX1NFRUQiLCJkb2NzIjpbIlRoZSBmaXJzdCBzZWVkIG9mIHRoZSBmb3J3YXJkZXIncyBhdXRob3JpdHkgZm9yIE9wYWwsIGEgUERBIG9mIENoYWlubGluaydzIiwiZm9yd2FyZGVyIHByb2dyYW0uIl0sInR5cGUiOiJieXRlcyIsInZhbHVlIjoiWzEwMiwgMTExLCAxMTQsIDExOSwgOTcsIDExNCwgMTAwLCAxMDEsIDExNF0ifSx7Im5hbWUiOiJNQVhfQ09VTlRFRF9BVFRFTVBUUyIsImRvY3MiOlsiQ291bnRlZCBBdHRlbXB0cyBhIFF1ZXN0aW9uIGdldHMgYmVmb3JlIGl0cyBBbnN3ZXIgaXMgVm9pZC4iXSwidHlwZSI6InU4IiwidmFsdWUiOiIzIn0seyJuYW1lIjoiUVVFU1RJT05fU0VFRCIsInR5cGUiOiJieXRlcyIsInZhbHVlIjoiWzExMywgMTE3LCAxMDEsIDExNSwgMTE2LCAxMDUsIDExMSwgMTEwXSJ9LHsibmFtZSI6IlJFUVVFU1RfTElGRVRJTUUiLCJkb2NzIjpbIlNlY29uZHMgYW4gQXR0ZW1wdCByZXF1ZXN0IHN0YXlzIG9wZW4gd2l0aG91dCBhIHJlcG9ydC4gQWZ0ZXIgdGhhdCwgYW55b25lIiwiY2FuIHJlbmV3IGl0IHdpdGggYSBuZXcgcmVxdWVzdCBudW1iZXIuIl0sInR5cGUiOiJpNjQiLCJ2YWx1ZSI6IjkwMCJ9LHsibmFtZSI6IlZPSURfQU5TV0VSIiwiZG9jcyI6WyJUaGUgQW5zd2VyIGEgVm9pZCBRdWVzdGlvbiBzdG9yZXMgaW4gcGxhY2Ugb2YgYW4gT3V0Y29tZSBpbmRleC4gQSBRdWVzdGlvbiIsImhhcyBhdCBtb3N0IDMyIE91dGNvbWVzLCBzbyBubyBpbmRleCByZWFjaGVzIGl0LiJdLCJ0eXBlIjoidTgiLCJ2YWx1ZSI6IjI1NSJ9XX0='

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
  Attester = 4,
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

export type AttestConfig = {
  attester: Address
}

export const attestConfigCodec = getStructCodec([
  ['attester', getAddressCodec()],
])

export type ConfigParams = {
  admin: Address
  feeMint: Address
  independentPanelFee: bigint
  reviewedPanelFee: bigint
  trustedAttesterFee: bigint
  treasury: Address
  forwarderProgram: Address
  forwarderState: Address
  workflowOwner: number[]
  workflowName: number[]
}

export const configParamsCodec = getStructCodec([
  ['admin', getAddressCodec()],
  ['feeMint', getAddressCodec()],
  ['independentPanelFee', getU64Codec()],
  ['reviewedPanelFee', getU64Codec()],
  ['trustedAttesterFee', getU64Codec()],
  ['treasury', getAddressCodec()],
  ['forwarderProgram', getAddressCodec()],
  ['forwarderState', getAddressCodec()],
  ['workflowOwner', getArrayCodec(getU8Codec(), { size: 20 })],
  ['workflowName', getArrayCodec(getU8Codec(), { size: 10 })],
])

export type Config = {
  params: ConfigParams
  bump: number
}

export const configCodec = getStructCodec([
  ['params', configParamsCodec],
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

export type PanelConfig = {
  attemptInterval: bigint
  minimumConfidence: number
}

export const panelConfigCodec = getStructCodec([
  ['attemptInterval', getU64Codec()],
  ['minimumConfidence', getU8Codec()],
])

export enum QuestionState {
  Pending = 0,
  Answered = 1,
  Resolved = 2,
}

export const questionStateCodec = getEnumCodec(QuestionState)

export enum Route {
  IndependentPanel = 0,
  ReviewedPanel = 1,
  TrustedAttester = 2,
}

export const routeCodec = getEnumCodec(Route)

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

export type ReviewConfig = {
  reviewer: Address
  reviewerCanOverrule: boolean
  reviewWindow: bigint
}

export const reviewConfigCodec = getStructCodec([
  ['reviewer', getAddressCodec()],
  ['reviewerCanOverrule', getBooleanCodec()],
  ['reviewWindow', getU64Codec()],
])

export type Question = {
  creator: Address
  state: QuestionState
  route: Route
  id: bigint
  specification: Specification
  outcomeCount: number
  askTime: bigint
  deadline: bigint
  panelConfig: PanelConfig | null
  reviewConfig: ReviewConfig | null
  attestConfig: AttestConfig | null
  countedAttempts: number
  requestNumber: number
  requestedAt: bigint | null
  lastCountedAttemptAt: bigint | null
  answer: number | null
  decidedBy: Decider | null
  postedAt: bigint | null
  finalAt: bigint | null
  bump: number
}

export const questionCodec = getStructCodec([
  ['creator', getAddressCodec()],
  ['state', questionStateCodec],
  ['route', routeCodec],
  ['id', getU64Codec()],
  ['specification', specificationCodec],
  ['outcomeCount', getU8Codec()],
  ['askTime', getI64Codec()],
  ['deadline', getI64Codec()],
  ['panelConfig', getNullableCodec(panelConfigCodec)],
  ['reviewConfig', getNullableCodec(reviewConfigCodec)],
  ['attestConfig', getNullableCodec(attestConfigCodec)],
  ['countedAttempts', getU8Codec()],
  ['requestNumber', getU32Codec()],
  ['requestedAt', getNullableCodec(getI64Codec())],
  ['lastCountedAttemptAt', getNullableCodec(getI64Codec())],
  ['answer', getNullableCodec(getU8Codec())],
  ['decidedBy', getNullableCodec(deciderCodec)],
  ['postedAt', getNullableCodec(getI64Codec())],
  ['finalAt', getNullableCodec(getI64Codec())],
  ['bump', getU8Codec()],
])

export type QuestionConfig = {
  specification: Specification
  outcomeCount: number
  askTime: bigint
  deadline: bigint | null
}

export const questionConfigCodec = getStructCodec([
  ['specification', specificationCodec],
  ['outcomeCount', getU8Codec()],
  ['askTime', getI64Codec()],
  ['deadline', getNullableCodec(getI64Codec())],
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

  writeReportFromAttestConfig(
    runtime: Runtime<unknown>,
    input: AttestConfig,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(attestConfigCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromAttestConfigs(
    runtime: Runtime<unknown>,
    inputs: AttestConfig[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(attestConfigCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  writeReportFromConfigParams(
    runtime: Runtime<unknown>,
    input: ConfigParams,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(configParamsCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromConfigParamss(
    runtime: Runtime<unknown>,
    inputs: ConfigParams[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(configParamsCodec.encode(input))),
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

  writeReportFromPanelConfig(
    runtime: Runtime<unknown>,
    input: PanelConfig,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(panelConfigCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromPanelConfigs(
    runtime: Runtime<unknown>,
    inputs: PanelConfig[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(panelConfigCodec.encode(input))),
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

  writeReportFromReviewConfig(
    runtime: Runtime<unknown>,
    input: ReviewConfig,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(reviewConfigCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromReviewConfigs(
    runtime: Runtime<unknown>,
    inputs: ReviewConfig[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(reviewConfigCodec.encode(input))),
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

  writeReportFromQuestionConfig(
    runtime: Runtime<unknown>,
    input: QuestionConfig,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(questionConfigCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromQuestionConfigs(
    runtime: Runtime<unknown>,
    inputs: QuestionConfig[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(questionConfigCodec.encode(input))),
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
