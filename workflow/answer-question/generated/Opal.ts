// Code generated — DO NOT EDIT.
import {
  getArrayCodec,
  getBooleanCodec,
  getDiscriminatedUnionCodec,
  getEnumCodec,
  getI64Codec,
  getNullableCodec,
  getStructCodec,
  getTupleCodec,
  getU32Codec,
  getU64Codec,
  getU8Codec,
  getUnitCodec,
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

export const OPAL_IDL = {"address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji","metadata":{"name":"opal","version":"0.1.0","spec":"0.1.0","description":"Opal answers Questions for markets on Solana"},"instructions":[{"name":"attest","discriminator":[83,148,120,119,144,139,117,160],"accounts":[{"name":"attester","docs":["The Question's Attester, which may sign through a CPI."],"signer":true},{"name":"question","writable":true}],"args":[{"name":"answer","type":{"defined":{"name":"Answer"}}}]},{"name":"create_independent_panel_question","discriminator":[226,231,178,150,82,158,110,163],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","docs":["The account of the instruction's Route, which holds its Fee. Opal","creates each at the PDA for its Route, so the handler only checks","which Route it is for."]},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"question_config","type":{"defined":{"name":"QuestionConfig"}}},{"name":"panel_config","type":{"option":{"defined":{"name":"PanelConfig"}}}}]},{"name":"create_reviewed_panel_question","discriminator":[150,147,66,80,95,195,174,152],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","docs":["The account of the instruction's Route, which holds its Fee. Opal","creates each at the PDA for its Route, so the handler only checks","which Route it is for."]},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"question_config","type":{"defined":{"name":"QuestionConfig"}}},{"name":"panel_config","type":{"option":{"defined":{"name":"PanelConfig"}}}},{"name":"review_config","type":{"defined":{"name":"ReviewConfig"}}}]},{"name":"create_trusted_attester_question","discriminator":[69,241,215,147,46,202,250,112],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","docs":["The account of the instruction's Route, which holds its Fee. Opal","creates each at the PDA for its Route, so the handler only checks","which Route it is for."]},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"question_config","type":{"defined":{"name":"QuestionConfig"}}},{"name":"attest_config","type":{"defined":{"name":"AttestConfig"}}}]},{"name":"finalize","discriminator":[171,61,218,56,127,115,12,217],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"initialize_config","discriminator":[208,127,21,1,194,190,196,70],"accounts":[{"name":"upgrade_authority","writable":true,"signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"program","address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji"},{"name":"program_data"},{"name":"treasury"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}}]},{"name":"initialize_route_settings","discriminator":[53,26,136,41,146,204,156,46],"accounts":[{"name":"admin","writable":true,"signer":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","writable":true},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"route","type":{"defined":{"name":"Route"}}},{"name":"params","type":{"defined":{"name":"RouteParams"}}}]},{"name":"on_report","docs":["Receives a report from Chainlink's forwarder, which calls it by Anchor's","discriminator for the name `on_report`."],"discriminator":[214,173,18,221,173,148,151,208],"accounts":[{"name":"forwarder_state"},{"name":"forwarder_authority","docs":["The forwarder's authority for Opal, a PDA that only the forwarder can","sign for."],"signer":true},{"name":"question","writable":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}}],"args":[{"name":"metadata","type":"bytes"},{"name":"report","type":"bytes"}]},{"name":"overrule","discriminator":[45,112,237,150,209,83,76,127],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[{"name":"outcome","type":"u8"}]},{"name":"request_attempt","discriminator":[52,201,65,190,198,238,93,115],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"update_config","discriminator":[29,158,252,191,10,83,219,99],"accounts":[{"name":"admin","signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"treasury"}],"args":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}}]},{"name":"update_route_settings","discriminator":[26,25,82,205,134,86,76,237],"accounts":[{"name":"admin","signer":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","writable":true}],"args":[{"name":"params","type":{"defined":{"name":"RouteParams"}}}]},{"name":"veto","discriminator":[190,152,69,226,61,150,107,215],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[]},{"name":"void_after_deadline","discriminator":[193,216,161,42,22,228,160,254],"accounts":[{"name":"question","writable":true}],"args":[]}],"accounts":[{"name":"Config","discriminator":[155,12,170,224,30,250,204,130]},{"name":"Question","discriminator":[111,22,150,220,181,122,118,127]},{"name":"RouteSettings","discriminator":[67,90,251,9,183,196,240,28]}],"events":[{"name":"AnswerPosted","discriminator":[243,13,89,129,82,91,239,41]},{"name":"AttemptRequested","discriminator":[70,204,5,108,173,181,183,62]},{"name":"Finalized","discriminator":[4,77,242,80,20,152,247,252]},{"name":"Overruled","discriminator":[39,183,13,159,155,250,26,179]},{"name":"Vetoed","discriminator":[68,12,174,48,226,126,86,56]}],"errors":[{"code":6000,"name":"NotUpgradeAuthority","msg":"Only the program's upgrade authority can initialize the Config"},{"code":6001,"name":"NotAdmin","msg":"Only the Admin can update the Config or a Route's account"},{"code":6002,"name":"Overflow","msg":"A time, duration or count is too large"},{"code":6003,"name":"BeforeAskTime","msg":"The Question's Ask time hasn't come"},{"code":6004,"name":"AtOrAfterDeadline","msg":"The Question's Deadline has been reached"},{"code":6005,"name":"QuestionNotPending","msg":"The Question isn't Pending"},{"code":6006,"name":"AttemptIntervalNotPassed","msg":"The Question's Attempt interval hasn't passed since its last counted Attempt"},{"code":6007,"name":"RequestStillOpen","msg":"Another Attempt request is still open"},{"code":6008,"name":"BeforeDeadline","msg":"A Question can't be voided before its Deadline"},{"code":6009,"name":"WrongForwarderState","msg":"The report didn't come from the forwarder state in the Config"},{"code":6010,"name":"WrongForwarderAuthority","msg":"The report wasn't signed by the forwarder's authority for Opal"},{"code":6011,"name":"InvalidReportMetadata","msg":"The report's metadata isn't the 64 bytes CRE sends"},{"code":6012,"name":"WrongWorkflowOwner","msg":"The report came from a workflow owner the Config doesn't trust"},{"code":6013,"name":"WrongWorkflowName","msg":"The report came from a workflow name the Config doesn't trust"},{"code":6014,"name":"InvalidReportPayload","msg":"The report's payload isn't 5 bytes: a request number, then an Answer"},{"code":6015,"name":"InvalidOutcomeCount","msg":"The Question's Outcome count is out of range"},{"code":6016,"name":"InvalidSpecificationLength","msg":"The Specification's byte length is out of range"},{"code":6017,"name":"InvalidDeadline","msg":"The Deadline is out of range"},{"code":6018,"name":"InvalidAttemptInterval","msg":"The Attempt interval is out of range"},{"code":6019,"name":"InvalidMinimumConfidence","msg":"The minimum confidence is out of range"},{"code":6020,"name":"InvalidReviewWindow","msg":"The Review window is out of range"},{"code":6021,"name":"NoReviewStep","msg":"The Question's Route has no Review Step"},{"code":6022,"name":"NoPanelStep","msg":"The Question's Route has no Panel Step"},{"code":6023,"name":"NotReviewer","msg":"Only the Question's Reviewer can Veto or Overrule it"},{"code":6024,"name":"AnswerFinal","msg":"The Question's Answer is final"},{"code":6025,"name":"QuestionNotAnswered","msg":"The Question isn't Answered"},{"code":6026,"name":"OverruleNotAllowed","msg":"The Question's Reviewer isn't allowed to Overrule"},{"code":6027,"name":"InvalidOutcome","msg":"The Question has no Outcome at that index"},{"code":6028,"name":"ReviewWindowOpen","msg":"The Question's Review window hasn't ended"},{"code":6029,"name":"NoAttestStep","msg":"The Question's Route has no Attest Step"},{"code":6030,"name":"NotAttester","msg":"Only the Question's Attester can post its Answer"},{"code":6031,"name":"AskTimeInPast","msg":"The Ask time is in the past"},{"code":6032,"name":"WrongRouteSettings","msg":"The Route account is another Route's"}],"types":[{"name":"Answer","docs":["A Question's Answer: one of its Outcomes, or Void."],"type":{"kind":"enum","variants":[{"name":"Outcome","fields":["u8"]},{"name":"Void"}]}},{"name":"AnswerPosted","type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"answer","type":{"defined":{"name":"Answer"}}},{"name":"decided_by","type":{"defined":{"name":"Decider"}}}]}},{"name":"AttemptRequested","docs":["Emitted when anyone requests an Attempt. The CRE workflow's Solana log","trigger starts one run for each."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"request_number","type":"u32"}]}},{"name":"Attempts","docs":["A Question's Attempts and Attempt requests."],"type":{"kind":"struct","fields":[{"name":"counted","type":"u8"},{"name":"request_number","docs":["The number of the latest Attempt request, or 0 before the first."],"type":"u32"},{"name":"requested_at","docs":["When the open Attempt request was made, or `None` if no request is open."],"type":{"option":"i64"}},{"name":"last_counted_at","type":{"option":"i64"}}]}},{"name":"AttestConfig","docs":["The Attest configuration on a Route with an Attest Step."],"type":{"kind":"struct","fields":[{"name":"attester","docs":["The address that posts the Answer, signing directly or through a CPI.","Opal checks nothing about its Answer but that it names an Outcome or","Void: checking the Specification's rules is up to the Attester."],"type":"pubkey"}]}},{"name":"Config","type":{"kind":"struct","fields":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}},{"name":"bump","type":"u8"}]}},{"name":"ConfigParams","type":{"kind":"struct","fields":[{"name":"admin","type":"pubkey"},{"name":"fee_mint","docs":["The mint of every Route's Fee."],"type":"pubkey"},{"name":"treasury","docs":["Token account of `fee_mint` that receives Fees."],"type":"pubkey"},{"name":"forwarder_program","type":"pubkey"},{"name":"forwarder_state","type":"pubkey"},{"name":"workflow_owner","type":{"array":["u8",20]}},{"name":"workflow_name","type":{"array":["u8",10]}}]}},{"name":"Decider","type":{"kind":"enum","variants":[{"name":"Panel"},{"name":"Reviewer"},{"name":"AttemptsExceeded"},{"name":"DeadlineExceeded"},{"name":"Attester"},{"name":"RequestsExceeded"}]}},{"name":"Finalized","docs":["Emitted when anyone records an Answered Question as Resolved after its","Review window has ended."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}},{"name":"Overruled","docs":["Emitted when the Reviewer Overrules a Question, whose Answer is then the","Outcome at index `outcome`."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"outcome","type":"u8"}]}},{"name":"PanelConfig","docs":["The Panel configuration on a Route with a Panel Step. An Integrator that","gives none gets `DEFAULT_ATTEMPT_INTERVAL` and `DEFAULT_MINIMUM_CONFIDENCE`."],"type":{"kind":"struct","fields":[{"name":"attempt_interval","docs":["Seconds between counted Attempts, from `MIN_ATTEMPT_INTERVAL` to","`MAX_ATTEMPT_INTERVAL`."],"type":"u64"},{"name":"minimum_confidence","docs":["Whole percent, from `MIN_MINIMUM_CONFIDENCE` to `MAX_MINIMUM_CONFIDENCE`."],"type":"u8"}]}},{"name":"Question","docs":["A Question, at the PDA with seeds `question`, its creator and the creator's","64-bit ID. The creator, the state and the Route come first, at fixed","offsets, so indexers can filter on them."],"type":{"kind":"struct","fields":[{"name":"creator","type":"pubkey"},{"name":"state","type":{"defined":{"name":"QuestionState"}}},{"name":"route","type":{"defined":{"name":"Route"}}},{"name":"id","type":"u64"},{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","type":"i64"},{"name":"panel_config","docs":["`Some` if the Route has a Panel Step."],"type":{"option":{"defined":{"name":"PanelConfig"}}}},{"name":"review_config","docs":["`Some` if the Route has a Review Step."],"type":{"option":{"defined":{"name":"ReviewConfig"}}}},{"name":"attest_config","docs":["`Some` if the Route has an Attest Step."],"type":{"option":{"defined":{"name":"AttestConfig"}}}},{"name":"attempts","type":{"defined":{"name":"Attempts"}}},{"name":"answer","docs":["`None` while Pending."],"type":{"option":{"defined":{"name":"Answer"}}}},{"name":"decided_by","type":{"option":{"defined":{"name":"Decider"}}}},{"name":"posted_at","type":{"option":"i64"}},{"name":"final_at","docs":["When the Answer becomes final, so the Integrator can settle once","`final_at <= now`. `None` while Pending."],"type":{"option":"i64"}},{"name":"bump","type":"u8"}]}},{"name":"QuestionConfig","docs":["What an Integrator chooses for a Question on every Route."],"type":{"kind":"struct","fields":[{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","docs":["Defaults to 7 days after the Ask time."],"type":{"option":"i64"}}]}},{"name":"QuestionState","type":{"kind":"enum","variants":[{"name":"Pending"},{"name":"Answered"},{"name":"Resolved"}]}},{"name":"ReviewConfig","docs":["The Review configuration on a Route with a Review Step."],"type":{"kind":"struct","fields":[{"name":"reviewer","type":"pubkey"},{"name":"reviewer_can_overrule","type":"bool"},{"name":"review_window","docs":["Seconds after the Answer is posted during which the Reviewer can act,","from `MIN_REVIEW_WINDOW` to `MAX_REVIEW_WINDOW`."],"type":"u64"}]}},{"name":"Route","docs":["How a Question gets its Answer. The Integrator picks it by calling that","Route's creation instruction, and it never changes."],"type":{"kind":"enum","variants":[{"name":"IndependentPanel"},{"name":"ReviewedPanel"},{"name":"TrustedAttester"}]}},{"name":"RouteParams","docs":["The settings that apply to every Question on a Route."],"type":{"kind":"struct","fields":[{"name":"fee","docs":["What creating a Question on the Route costs, in the Fee mint's minor","units."],"type":"u64"}]}},{"name":"RouteSettings","docs":["A Route's account, at the PDA with seeds `route` and the Route's byte. The","Admin creates one for each Route, and creation on a Route is refused until","its account exists."],"type":{"kind":"struct","fields":[{"name":"route","type":{"defined":{"name":"Route"}}},{"name":"params","type":{"defined":{"name":"RouteParams"}}},{"name":"bump","type":"u8"}]}},{"name":"Specification","docs":["The Question's Specification file on Arweave."],"type":{"kind":"struct","fields":[{"name":"arweave_transaction_id","docs":["The 32 bytes behind the 43-character base64url Arweave transaction ID."],"type":{"array":["u8",32]}},{"name":"length","docs":["Byte length."],"type":"u32"},{"name":"sha256","type":{"array":["u8",32]}}]}},{"name":"Vetoed","docs":["Emitted when the Reviewer Vetoes a Question, whose Answer is then Void."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}}],"constants":[{"name":"CONFIG_SEED","type":"bytes","value":"[99, 111, 110, 102, 105, 103]"},{"name":"DEFAULT_ATTEMPT_INTERVAL","docs":["The Attempt interval of a Question created without Panel configuration."],"type":"u64","value":"43200"},{"name":"DEFAULT_MINIMUM_CONFIDENCE","docs":["The minimum confidence of a Question created without Panel configuration."],"type":"u8","value":"67"},{"name":"FORWARDER_AUTHORITY_SEED","docs":["The first seed of the forwarder's authority for Opal, a PDA of Chainlink's","forwarder program."],"type":"bytes","value":"[102, 111, 114, 119, 97, 114, 100, 101, 114]"},{"name":"MAX_ATTEMPT_INTERVAL","type":"u64","value":"864000"},{"name":"MAX_ATTEMPT_REQUESTS","docs":["Attempt requests a Question gets, renewals included. The request after the","last gives the Question a Void Answer decided by `RequestsExceeded`."],"type":"u32","value":"10"},{"name":"MAX_COUNTED_ATTEMPTS","docs":["Counted Attempts a Question gets before its Answer is Void."],"type":"u8","value":"3"},{"name":"MAX_DEADLINE_AFTER_ASK_TIME","docs":["The most seconds from the Ask time to the Deadline."],"type":"i64","value":"3153600000"},{"name":"MAX_MINIMUM_CONFIDENCE","docs":["Whole percent."],"type":"u8","value":"100"},{"name":"MAX_OUTCOME_COUNT","type":"u8","value":"32"},{"name":"MAX_REVIEW_WINDOW","type":"u64","value":"864000"},{"name":"MAX_SPECIFICATION_LENGTH","docs":["Byte length of the longest Specification file. The workflow puts the file's","text in one Parallel Decisions question, which Parallel's docs cap at 5,000","characters (https://docs.parallel.ai/decisions/question-types)."],"type":"u32","value":"5000"},{"name":"MIN_ATTEMPT_INTERVAL","docs":["The shortest Attempt interval: with it, the next Attempt can be requested","as soon as one is counted."],"type":"u64","value":"0"},{"name":"MIN_DEADLINE_AFTER_ASK_TIME","docs":["The fewest seconds from the Ask time to the Deadline."],"type":"i64","value":"1"},{"name":"MIN_MINIMUM_CONFIDENCE","docs":["Whole percent."],"type":"u8","value":"51"},{"name":"MIN_OUTCOME_COUNT","type":"u8","value":"2"},{"name":"MIN_REVIEW_WINDOW","docs":["The shortest Review window: with it, an Answer is final when it is posted,","so the Reviewer can only Veto while the Question is Pending."],"type":"u64","value":"0"},{"name":"MIN_SPECIFICATION_LENGTH","docs":["Byte length of the shortest Specification file."],"type":"u32","value":"1"},{"name":"QUESTION_SEED","type":"bytes","value":"[113, 117, 101, 115, 116, 105, 111, 110]"},{"name":"RENEWAL_DELAY","docs":["Seconds an Attempt request stays open without a report. After that, anyone","can renew it with a new request number, which counts no Attempt. A request","goes without a report when its run stops before reporting."],"type":"i64","value":"60"},{"name":"ROUTE_SEED","docs":["The first seed of a Route's account. The second is the Route's byte."],"type":"bytes","value":"[114, 111, 117, 116, 101]"}]} as const

// Base64 of the compact IDL JSON, passed to log triggers as contractIdlJson.
const OPAL_IDL_BASE64 = 'eyJhZGRyZXNzIjoiOWlNZTh5dkVpaXhUVGN4cEphRldrNVNBTGFQb1hmZUcyTXRvVmQ0Q1dRamkiLCJtZXRhZGF0YSI6eyJuYW1lIjoib3BhbCIsInZlcnNpb24iOiIwLjEuMCIsInNwZWMiOiIwLjEuMCIsImRlc2NyaXB0aW9uIjoiT3BhbCBhbnN3ZXJzIFF1ZXN0aW9ucyBmb3IgbWFya2V0cyBvbiBTb2xhbmEifSwiaW5zdHJ1Y3Rpb25zIjpbeyJuYW1lIjoiYXR0ZXN0IiwiZGlzY3JpbWluYXRvciI6WzgzLDE0OCwxMjAsMTE5LDE0NCwxMzksMTE3LDE2MF0sImFjY291bnRzIjpbeyJuYW1lIjoiYXR0ZXN0ZXIiLCJkb2NzIjpbIlRoZSBRdWVzdGlvbidzIEF0dGVzdGVyLCB3aGljaCBtYXkgc2lnbiB0aHJvdWdoIGEgQ1BJLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9XSwiYXJncyI6W3sibmFtZSI6ImFuc3dlciIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQW5zd2VyIn19fV19LHsibmFtZSI6ImNyZWF0ZV9pbmRlcGVuZGVudF9wYW5lbF9xdWVzdGlvbiIsImRpc2NyaW1pbmF0b3IiOlsyMjYsMjMxLDE3OCwxNTAsODIsMTU4LDExMCwxNjNdLCJhY2NvdW50cyI6W3sibmFtZSI6ImNyZWF0b3IiLCJkb2NzIjpbIlRoZSBJbnRlZ3JhdG9yJ3MgcHJvZ3JhbSwgYSBQREEgaXQgY29udHJvbHMsIG9yIGFueSBvdGhlciBzaWduZXIuIl0sInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoicGF5ZXIiLCJ3cml0YWJsZSI6dHJ1ZSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbMTEzLDExNywxMDEsMTE1LDExNiwxMDUsMTExLDExMF19LHsia2luZCI6ImFjY291bnQiLCJwYXRoIjoiY3JlYXRvciJ9LHsia2luZCI6ImFyZyIsInBhdGgiOiJpZCJ9XX19LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX0seyJuYW1lIjoicm91dGVfc2V0dGluZ3MiLCJkb2NzIjpbIlRoZSBhY2NvdW50IG9mIHRoZSBpbnN0cnVjdGlvbidzIFJvdXRlLCB3aGljaCBob2xkcyBpdHMgRmVlLiBPcGFsIiwiY3JlYXRlcyBlYWNoIGF0IHRoZSBQREEgZm9yIGl0cyBSb3V0ZSwgc28gdGhlIGhhbmRsZXIgb25seSBjaGVja3MiLCJ3aGljaCBSb3V0ZSBpdCBpcyBmb3IuIl19LHsibmFtZSI6ImZlZV9taW50In0seyJuYW1lIjoicGF5ZXJfdG9rZW5fYWNjb3VudCIsIndyaXRhYmxlIjp0cnVlfSx7Im5hbWUiOiJ0cmVhc3VyeSIsIndyaXRhYmxlIjp0cnVlfSx7Im5hbWUiOiJ0b2tlbl9wcm9ncmFtIn0seyJuYW1lIjoic3lzdGVtX3Byb2dyYW0iLCJhZGRyZXNzIjoiMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTEifV0sImFyZ3MiOlt7Im5hbWUiOiJpZCIsInR5cGUiOiJ1NjQifSx7Im5hbWUiOiJxdWVzdGlvbl9jb25maWciLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlF1ZXN0aW9uQ29uZmlnIn19fSx7Im5hbWUiOiJwYW5lbF9jb25maWciLCJ0eXBlIjp7Im9wdGlvbiI6eyJkZWZpbmVkIjp7Im5hbWUiOiJQYW5lbENvbmZpZyJ9fX19XX0seyJuYW1lIjoiY3JlYXRlX3Jldmlld2VkX3BhbmVsX3F1ZXN0aW9uIiwiZGlzY3JpbWluYXRvciI6WzE1MCwxNDcsNjYsODAsOTUsMTk1LDE3NCwxNTJdLCJhY2NvdW50cyI6W3sibmFtZSI6ImNyZWF0b3IiLCJkb2NzIjpbIlRoZSBJbnRlZ3JhdG9yJ3MgcHJvZ3JhbSwgYSBQREEgaXQgY29udHJvbHMsIG9yIGFueSBvdGhlciBzaWduZXIuIl0sInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoicGF5ZXIiLCJ3cml0YWJsZSI6dHJ1ZSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbMTEzLDExNywxMDEsMTE1LDExNiwxMDUsMTExLDExMF19LHsia2luZCI6ImFjY291bnQiLCJwYXRoIjoiY3JlYXRvciJ9LHsia2luZCI6ImFyZyIsInBhdGgiOiJpZCJ9XX19LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX0seyJuYW1lIjoicm91dGVfc2V0dGluZ3MiLCJkb2NzIjpbIlRoZSBhY2NvdW50IG9mIHRoZSBpbnN0cnVjdGlvbidzIFJvdXRlLCB3aGljaCBob2xkcyBpdHMgRmVlLiBPcGFsIiwiY3JlYXRlcyBlYWNoIGF0IHRoZSBQREEgZm9yIGl0cyBSb3V0ZSwgc28gdGhlIGhhbmRsZXIgb25seSBjaGVja3MiLCJ3aGljaCBSb3V0ZSBpdCBpcyBmb3IuIl19LHsibmFtZSI6ImZlZV9taW50In0seyJuYW1lIjoicGF5ZXJfdG9rZW5fYWNjb3VudCIsIndyaXRhYmxlIjp0cnVlfSx7Im5hbWUiOiJ0cmVhc3VyeSIsIndyaXRhYmxlIjp0cnVlfSx7Im5hbWUiOiJ0b2tlbl9wcm9ncmFtIn0seyJuYW1lIjoic3lzdGVtX3Byb2dyYW0iLCJhZGRyZXNzIjoiMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTEifV0sImFyZ3MiOlt7Im5hbWUiOiJpZCIsInR5cGUiOiJ1NjQifSx7Im5hbWUiOiJxdWVzdGlvbl9jb25maWciLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlF1ZXN0aW9uQ29uZmlnIn19fSx7Im5hbWUiOiJwYW5lbF9jb25maWciLCJ0eXBlIjp7Im9wdGlvbiI6eyJkZWZpbmVkIjp7Im5hbWUiOiJQYW5lbENvbmZpZyJ9fX19LHsibmFtZSI6InJldmlld19jb25maWciLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJldmlld0NvbmZpZyJ9fX1dfSx7Im5hbWUiOiJjcmVhdGVfdHJ1c3RlZF9hdHRlc3Rlcl9xdWVzdGlvbiIsImRpc2NyaW1pbmF0b3IiOls2OSwyNDEsMjE1LDE0Nyw0NiwyMDIsMjUwLDExMl0sImFjY291bnRzIjpbeyJuYW1lIjoiY3JlYXRvciIsImRvY3MiOlsiVGhlIEludGVncmF0b3IncyBwcm9ncmFtLCBhIFBEQSBpdCBjb250cm9scywgb3IgYW55IG90aGVyIHNpZ25lci4iXSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJwYXllciIsIndyaXRhYmxlIjp0cnVlLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWUsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOlsxMTMsMTE3LDEwMSwxMTUsMTE2LDEwNSwxMTEsMTEwXX0seyJraW5kIjoiYWNjb3VudCIsInBhdGgiOiJjcmVhdG9yIn0seyJraW5kIjoiYXJnIiwicGF0aCI6ImlkIn1dfX0seyJuYW1lIjoiY29uZmlnIiwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJyb3V0ZV9zZXR0aW5ncyIsImRvY3MiOlsiVGhlIGFjY291bnQgb2YgdGhlIGluc3RydWN0aW9uJ3MgUm91dGUsIHdoaWNoIGhvbGRzIGl0cyBGZWUuIE9wYWwiLCJjcmVhdGVzIGVhY2ggYXQgdGhlIFBEQSBmb3IgaXRzIFJvdXRlLCBzbyB0aGUgaGFuZGxlciBvbmx5IGNoZWNrcyIsIndoaWNoIFJvdXRlIGl0IGlzIGZvci4iXX0seyJuYW1lIjoiZmVlX21pbnQifSx7Im5hbWUiOiJwYXllcl90b2tlbl9hY2NvdW50Iiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6InRyZWFzdXJ5Iiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6InRva2VuX3Byb2dyYW0ifSx7Im5hbWUiOiJzeXN0ZW1fcHJvZ3JhbSIsImFkZHJlc3MiOiIxMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMSJ9XSwiYXJncyI6W3sibmFtZSI6ImlkIiwidHlwZSI6InU2NCJ9LHsibmFtZSI6InF1ZXN0aW9uX2NvbmZpZyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUXVlc3Rpb25Db25maWcifX19LHsibmFtZSI6ImF0dGVzdF9jb25maWciLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkF0dGVzdENvbmZpZyJ9fX1dfSx7Im5hbWUiOiJmaW5hbGl6ZSIsImRpc2NyaW1pbmF0b3IiOlsxNzEsNjEsMjE4LDU2LDEyNywxMTUsMTIsMjE3XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOltdfSx7Im5hbWUiOiJpbml0aWFsaXplX2NvbmZpZyIsImRpc2NyaW1pbmF0b3IiOlsyMDgsMTI3LDIxLDEsMTk0LDE5MCwxOTYsNzBdLCJhY2NvdW50cyI6W3sibmFtZSI6InVwZ3JhZGVfYXV0aG9yaXR5Iiwid3JpdGFibGUiOnRydWUsInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoiY29uZmlnIiwid3JpdGFibGUiOnRydWUsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX0seyJuYW1lIjoicHJvZ3JhbSIsImFkZHJlc3MiOiI5aU1lOHl2RWlpeFRUY3hwSmFGV2s1U0FMYVBvWGZlRzJNdG9WZDRDV1FqaSJ9LHsibmFtZSI6InByb2dyYW1fZGF0YSJ9LHsibmFtZSI6InRyZWFzdXJ5In0seyJuYW1lIjoic3lzdGVtX3Byb2dyYW0iLCJhZGRyZXNzIjoiMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTEifV0sImFyZ3MiOlt7Im5hbWUiOiJwYXJhbXMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkNvbmZpZ1BhcmFtcyJ9fX1dfSx7Im5hbWUiOiJpbml0aWFsaXplX3JvdXRlX3NldHRpbmdzIiwiZGlzY3JpbWluYXRvciI6WzUzLDI2LDEzNiw0MSwxNDYsMjA0LDE1Niw0Nl0sImFjY291bnRzIjpbeyJuYW1lIjoiYWRtaW4iLCJ3cml0YWJsZSI6dHJ1ZSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJjb25maWciLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbOTksMTExLDExMCwxMDIsMTA1LDEwM119XX19LHsibmFtZSI6InJvdXRlX3NldHRpbmdzIiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6InN5c3RlbV9wcm9ncmFtIiwiYWRkcmVzcyI6IjExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExIn1dLCJhcmdzIjpbeyJuYW1lIjoicm91dGUiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlIn19fSx7Im5hbWUiOiJwYXJhbXMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlUGFyYW1zIn19fV19LHsibmFtZSI6Im9uX3JlcG9ydCIsImRvY3MiOlsiUmVjZWl2ZXMgYSByZXBvcnQgZnJvbSBDaGFpbmxpbmsncyBmb3J3YXJkZXIsIHdoaWNoIGNhbGxzIGl0IGJ5IEFuY2hvcidzIiwiZGlzY3JpbWluYXRvciBmb3IgdGhlIG5hbWUgYG9uX3JlcG9ydGAuIl0sImRpc2NyaW1pbmF0b3IiOlsyMTQsMTczLDE4LDIyMSwxNzMsMTQ4LDE1MSwyMDhdLCJhY2NvdW50cyI6W3sibmFtZSI6ImZvcndhcmRlcl9zdGF0ZSJ9LHsibmFtZSI6ImZvcndhcmRlcl9hdXRob3JpdHkiLCJkb2NzIjpbIlRoZSBmb3J3YXJkZXIncyBhdXRob3JpdHkgZm9yIE9wYWwsIGEgUERBIHRoYXQgb25seSB0aGUgZm9yd2FyZGVyIGNhbiIsInNpZ24gZm9yLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX1dLCJhcmdzIjpbeyJuYW1lIjoibWV0YWRhdGEiLCJ0eXBlIjoiYnl0ZXMifSx7Im5hbWUiOiJyZXBvcnQiLCJ0eXBlIjoiYnl0ZXMifV19LHsibmFtZSI6Im92ZXJydWxlIiwiZGlzY3JpbWluYXRvciI6WzQ1LDExMiwyMzcsMTUwLDIwOSw4Myw3NiwxMjddLCJhY2NvdW50cyI6W3sibmFtZSI6InJldmlld2VyIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOlt7Im5hbWUiOiJvdXRjb21lIiwidHlwZSI6InU4In1dfSx7Im5hbWUiOiJyZXF1ZXN0X2F0dGVtcHQiLCJkaXNjcmltaW5hdG9yIjpbNTIsMjAxLDY1LDE5MCwxOTgsMjM4LDkzLDExNV0sImFjY291bnRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX0seyJuYW1lIjoidXBkYXRlX2NvbmZpZyIsImRpc2NyaW1pbmF0b3IiOlsyOSwxNTgsMjUyLDE5MSwxMCw4MywyMTksOTldLCJhY2NvdW50cyI6W3sibmFtZSI6ImFkbWluIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJjb25maWciLCJ3cml0YWJsZSI6dHJ1ZSwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJ0cmVhc3VyeSJ9XSwiYXJncyI6W3sibmFtZSI6InBhcmFtcyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQ29uZmlnUGFyYW1zIn19fV19LHsibmFtZSI6InVwZGF0ZV9yb3V0ZV9zZXR0aW5ncyIsImRpc2NyaW1pbmF0b3IiOlsyNiwyNSw4MiwyMDUsMTM0LDg2LDc2LDIzN10sImFjY291bnRzIjpbeyJuYW1lIjoiYWRtaW4iLCJzaWduZXIiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX0seyJuYW1lIjoicm91dGVfc2V0dGluZ3MiLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbeyJuYW1lIjoicGFyYW1zIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJSb3V0ZVBhcmFtcyJ9fX1dfSx7Im5hbWUiOiJ2ZXRvIiwiZGlzY3JpbWluYXRvciI6WzE5MCwxNTIsNjksMjI2LDYxLDE1MCwxMDcsMjE1XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJyZXZpZXdlciIsInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX0seyJuYW1lIjoidm9pZF9hZnRlcl9kZWFkbGluZSIsImRpc2NyaW1pbmF0b3IiOlsxOTMsMjE2LDE2MSw0MiwyMiwyMjgsMTYwLDI1NF0sImFjY291bnRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX1dLCJhY2NvdW50cyI6W3sibmFtZSI6IkNvbmZpZyIsImRpc2NyaW1pbmF0b3IiOlsxNTUsMTIsMTcwLDIyNCwzMCwyNTAsMjA0LDEzMF19LHsibmFtZSI6IlF1ZXN0aW9uIiwiZGlzY3JpbWluYXRvciI6WzExMSwyMiwxNTAsMjIwLDE4MSwxMjIsMTE4LDEyN119LHsibmFtZSI6IlJvdXRlU2V0dGluZ3MiLCJkaXNjcmltaW5hdG9yIjpbNjcsOTAsMjUxLDksMTgzLDE5NiwyNDAsMjhdfV0sImV2ZW50cyI6W3sibmFtZSI6IkFuc3dlclBvc3RlZCIsImRpc2NyaW1pbmF0b3IiOlsyNDMsMTMsODksMTI5LDgyLDkxLDIzOSw0MV19LHsibmFtZSI6IkF0dGVtcHRSZXF1ZXN0ZWQiLCJkaXNjcmltaW5hdG9yIjpbNzAsMjA0LDUsMTA4LDE3MywxODEsMTgzLDYyXX0seyJuYW1lIjoiRmluYWxpemVkIiwiZGlzY3JpbWluYXRvciI6WzQsNzcsMjQyLDgwLDIwLDE1MiwyNDcsMjUyXX0seyJuYW1lIjoiT3ZlcnJ1bGVkIiwiZGlzY3JpbWluYXRvciI6WzM5LDE4MywxMywxNTksMTU1LDI1MCwyNiwxNzldfSx7Im5hbWUiOiJWZXRvZWQiLCJkaXNjcmltaW5hdG9yIjpbNjgsMTIsMTc0LDQ4LDIyNiwxMjYsODYsNTZdfV0sImVycm9ycyI6W3siY29kZSI6NjAwMCwibmFtZSI6Ik5vdFVwZ3JhZGVBdXRob3JpdHkiLCJtc2ciOiJPbmx5IHRoZSBwcm9ncmFtJ3MgdXBncmFkZSBhdXRob3JpdHkgY2FuIGluaXRpYWxpemUgdGhlIENvbmZpZyJ9LHsiY29kZSI6NjAwMSwibmFtZSI6Ik5vdEFkbWluIiwibXNnIjoiT25seSB0aGUgQWRtaW4gY2FuIHVwZGF0ZSB0aGUgQ29uZmlnIG9yIGEgUm91dGUncyBhY2NvdW50In0seyJjb2RlIjo2MDAyLCJuYW1lIjoiT3ZlcmZsb3ciLCJtc2ciOiJBIHRpbWUsIGR1cmF0aW9uIG9yIGNvdW50IGlzIHRvbyBsYXJnZSJ9LHsiY29kZSI6NjAwMywibmFtZSI6IkJlZm9yZUFza1RpbWUiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBBc2sgdGltZSBoYXNuJ3QgY29tZSJ9LHsiY29kZSI6NjAwNCwibmFtZSI6IkF0T3JBZnRlckRlYWRsaW5lIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgRGVhZGxpbmUgaGFzIGJlZW4gcmVhY2hlZCJ9LHsiY29kZSI6NjAwNSwibmFtZSI6IlF1ZXN0aW9uTm90UGVuZGluZyIsIm1zZyI6IlRoZSBRdWVzdGlvbiBpc24ndCBQZW5kaW5nIn0seyJjb2RlIjo2MDA2LCJuYW1lIjoiQXR0ZW1wdEludGVydmFsTm90UGFzc2VkIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgQXR0ZW1wdCBpbnRlcnZhbCBoYXNuJ3QgcGFzc2VkIHNpbmNlIGl0cyBsYXN0IGNvdW50ZWQgQXR0ZW1wdCJ9LHsiY29kZSI6NjAwNywibmFtZSI6IlJlcXVlc3RTdGlsbE9wZW4iLCJtc2ciOiJBbm90aGVyIEF0dGVtcHQgcmVxdWVzdCBpcyBzdGlsbCBvcGVuIn0seyJjb2RlIjo2MDA4LCJuYW1lIjoiQmVmb3JlRGVhZGxpbmUiLCJtc2ciOiJBIFF1ZXN0aW9uIGNhbid0IGJlIHZvaWRlZCBiZWZvcmUgaXRzIERlYWRsaW5lIn0seyJjb2RlIjo2MDA5LCJuYW1lIjoiV3JvbmdGb3J3YXJkZXJTdGF0ZSIsIm1zZyI6IlRoZSByZXBvcnQgZGlkbid0IGNvbWUgZnJvbSB0aGUgZm9yd2FyZGVyIHN0YXRlIGluIHRoZSBDb25maWcifSx7ImNvZGUiOjYwMTAsIm5hbWUiOiJXcm9uZ0ZvcndhcmRlckF1dGhvcml0eSIsIm1zZyI6IlRoZSByZXBvcnQgd2Fzbid0IHNpZ25lZCBieSB0aGUgZm9yd2FyZGVyJ3MgYXV0aG9yaXR5IGZvciBPcGFsIn0seyJjb2RlIjo2MDExLCJuYW1lIjoiSW52YWxpZFJlcG9ydE1ldGFkYXRhIiwibXNnIjoiVGhlIHJlcG9ydCdzIG1ldGFkYXRhIGlzbid0IHRoZSA2NCBieXRlcyBDUkUgc2VuZHMifSx7ImNvZGUiOjYwMTIsIm5hbWUiOiJXcm9uZ1dvcmtmbG93T3duZXIiLCJtc2ciOiJUaGUgcmVwb3J0IGNhbWUgZnJvbSBhIHdvcmtmbG93IG93bmVyIHRoZSBDb25maWcgZG9lc24ndCB0cnVzdCJ9LHsiY29kZSI6NjAxMywibmFtZSI6Ildyb25nV29ya2Zsb3dOYW1lIiwibXNnIjoiVGhlIHJlcG9ydCBjYW1lIGZyb20gYSB3b3JrZmxvdyBuYW1lIHRoZSBDb25maWcgZG9lc24ndCB0cnVzdCJ9LHsiY29kZSI6NjAxNCwibmFtZSI6IkludmFsaWRSZXBvcnRQYXlsb2FkIiwibXNnIjoiVGhlIHJlcG9ydCdzIHBheWxvYWQgaXNuJ3QgNSBieXRlczogYSByZXF1ZXN0IG51bWJlciwgdGhlbiBhbiBBbnN3ZXIifSx7ImNvZGUiOjYwMTUsIm5hbWUiOiJJbnZhbGlkT3V0Y29tZUNvdW50IiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgT3V0Y29tZSBjb3VudCBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMTYsIm5hbWUiOiJJbnZhbGlkU3BlY2lmaWNhdGlvbkxlbmd0aCIsIm1zZyI6IlRoZSBTcGVjaWZpY2F0aW9uJ3MgYnl0ZSBsZW5ndGggaXMgb3V0IG9mIHJhbmdlIn0seyJjb2RlIjo2MDE3LCJuYW1lIjoiSW52YWxpZERlYWRsaW5lIiwibXNnIjoiVGhlIERlYWRsaW5lIGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAxOCwibmFtZSI6IkludmFsaWRBdHRlbXB0SW50ZXJ2YWwiLCJtc2ciOiJUaGUgQXR0ZW1wdCBpbnRlcnZhbCBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMTksIm5hbWUiOiJJbnZhbGlkTWluaW11bUNvbmZpZGVuY2UiLCJtc2ciOiJUaGUgbWluaW11bSBjb25maWRlbmNlIGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAyMCwibmFtZSI6IkludmFsaWRSZXZpZXdXaW5kb3ciLCJtc2ciOiJUaGUgUmV2aWV3IHdpbmRvdyBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMjEsIm5hbWUiOiJOb1Jldmlld1N0ZXAiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBSb3V0ZSBoYXMgbm8gUmV2aWV3IFN0ZXAifSx7ImNvZGUiOjYwMjIsIm5hbWUiOiJOb1BhbmVsU3RlcCIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIFJvdXRlIGhhcyBubyBQYW5lbCBTdGVwIn0seyJjb2RlIjo2MDIzLCJuYW1lIjoiTm90UmV2aWV3ZXIiLCJtc2ciOiJPbmx5IHRoZSBRdWVzdGlvbidzIFJldmlld2VyIGNhbiBWZXRvIG9yIE92ZXJydWxlIGl0In0seyJjb2RlIjo2MDI0LCJuYW1lIjoiQW5zd2VyRmluYWwiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBBbnN3ZXIgaXMgZmluYWwifSx7ImNvZGUiOjYwMjUsIm5hbWUiOiJRdWVzdGlvbk5vdEFuc3dlcmVkIiwibXNnIjoiVGhlIFF1ZXN0aW9uIGlzbid0IEFuc3dlcmVkIn0seyJjb2RlIjo2MDI2LCJuYW1lIjoiT3ZlcnJ1bGVOb3RBbGxvd2VkIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgUmV2aWV3ZXIgaXNuJ3QgYWxsb3dlZCB0byBPdmVycnVsZSJ9LHsiY29kZSI6NjAyNywibmFtZSI6IkludmFsaWRPdXRjb21lIiwibXNnIjoiVGhlIFF1ZXN0aW9uIGhhcyBubyBPdXRjb21lIGF0IHRoYXQgaW5kZXgifSx7ImNvZGUiOjYwMjgsIm5hbWUiOiJSZXZpZXdXaW5kb3dPcGVuIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgUmV2aWV3IHdpbmRvdyBoYXNuJ3QgZW5kZWQifSx7ImNvZGUiOjYwMjksIm5hbWUiOiJOb0F0dGVzdFN0ZXAiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBSb3V0ZSBoYXMgbm8gQXR0ZXN0IFN0ZXAifSx7ImNvZGUiOjYwMzAsIm5hbWUiOiJOb3RBdHRlc3RlciIsIm1zZyI6Ik9ubHkgdGhlIFF1ZXN0aW9uJ3MgQXR0ZXN0ZXIgY2FuIHBvc3QgaXRzIEFuc3dlciJ9LHsiY29kZSI6NjAzMSwibmFtZSI6IkFza1RpbWVJblBhc3QiLCJtc2ciOiJUaGUgQXNrIHRpbWUgaXMgaW4gdGhlIHBhc3QifSx7ImNvZGUiOjYwMzIsIm5hbWUiOiJXcm9uZ1JvdXRlU2V0dGluZ3MiLCJtc2ciOiJUaGUgUm91dGUgYWNjb3VudCBpcyBhbm90aGVyIFJvdXRlJ3MifV0sInR5cGVzIjpbeyJuYW1lIjoiQW5zd2VyIiwiZG9jcyI6WyJBIFF1ZXN0aW9uJ3MgQW5zd2VyOiBvbmUgb2YgaXRzIE91dGNvbWVzLCBvciBWb2lkLiJdLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJPdXRjb21lIiwiZmllbGRzIjpbInU4Il19LHsibmFtZSI6IlZvaWQifV19fSx7Im5hbWUiOiJBbnN3ZXJQb3N0ZWQiLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJhbnN3ZXIiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkFuc3dlciJ9fX0seyJuYW1lIjoiZGVjaWRlZF9ieSIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiRGVjaWRlciJ9fX1dfX0seyJuYW1lIjoiQXR0ZW1wdFJlcXVlc3RlZCIsImRvY3MiOlsiRW1pdHRlZCB3aGVuIGFueW9uZSByZXF1ZXN0cyBhbiBBdHRlbXB0LiBUaGUgQ1JFIHdvcmtmbG93J3MgU29sYW5hIGxvZyIsInRyaWdnZXIgc3RhcnRzIG9uZSBydW4gZm9yIGVhY2guIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InF1ZXN0aW9uIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6InJlcXVlc3RfbnVtYmVyIiwidHlwZSI6InUzMiJ9XX19LHsibmFtZSI6IkF0dGVtcHRzIiwiZG9jcyI6WyJBIFF1ZXN0aW9uJ3MgQXR0ZW1wdHMgYW5kIEF0dGVtcHQgcmVxdWVzdHMuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImNvdW50ZWQiLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJyZXF1ZXN0X251bWJlciIsImRvY3MiOlsiVGhlIG51bWJlciBvZiB0aGUgbGF0ZXN0IEF0dGVtcHQgcmVxdWVzdCwgb3IgMCBiZWZvcmUgdGhlIGZpcnN0LiJdLCJ0eXBlIjoidTMyIn0seyJuYW1lIjoicmVxdWVzdGVkX2F0IiwiZG9jcyI6WyJXaGVuIHRoZSBvcGVuIEF0dGVtcHQgcmVxdWVzdCB3YXMgbWFkZSwgb3IgYE5vbmVgIGlmIG5vIHJlcXVlc3QgaXMgb3Blbi4iXSwidHlwZSI6eyJvcHRpb24iOiJpNjQifX0seyJuYW1lIjoibGFzdF9jb3VudGVkX2F0IiwidHlwZSI6eyJvcHRpb24iOiJpNjQifX1dfX0seyJuYW1lIjoiQXR0ZXN0Q29uZmlnIiwiZG9jcyI6WyJUaGUgQXR0ZXN0IGNvbmZpZ3VyYXRpb24gb24gYSBSb3V0ZSB3aXRoIGFuIEF0dGVzdCBTdGVwLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJhdHRlc3RlciIsImRvY3MiOlsiVGhlIGFkZHJlc3MgdGhhdCBwb3N0cyB0aGUgQW5zd2VyLCBzaWduaW5nIGRpcmVjdGx5IG9yIHRocm91Z2ggYSBDUEkuIiwiT3BhbCBjaGVja3Mgbm90aGluZyBhYm91dCBpdHMgQW5zd2VyIGJ1dCB0aGF0IGl0IG5hbWVzIGFuIE91dGNvbWUgb3IiLCJWb2lkOiBjaGVja2luZyB0aGUgU3BlY2lmaWNhdGlvbidzIHJ1bGVzIGlzIHVwIHRvIHRoZSBBdHRlc3Rlci4iXSwidHlwZSI6InB1YmtleSJ9XX19LHsibmFtZSI6IkNvbmZpZyIsInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InBhcmFtcyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQ29uZmlnUGFyYW1zIn19fSx7Im5hbWUiOiJidW1wIiwidHlwZSI6InU4In1dfX0seyJuYW1lIjoiQ29uZmlnUGFyYW1zIiwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiYWRtaW4iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiZmVlX21pbnQiLCJkb2NzIjpbIlRoZSBtaW50IG9mIGV2ZXJ5IFJvdXRlJ3MgRmVlLiJdLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoidHJlYXN1cnkiLCJkb2NzIjpbIlRva2VuIGFjY291bnQgb2YgYGZlZV9taW50YCB0aGF0IHJlY2VpdmVzIEZlZXMuIl0sInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJmb3J3YXJkZXJfcHJvZ3JhbSIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJmb3J3YXJkZXJfc3RhdGUiLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoid29ya2Zsb3dfb3duZXIiLCJ0eXBlIjp7ImFycmF5IjpbInU4IiwyMF19fSx7Im5hbWUiOiJ3b3JrZmxvd19uYW1lIiwidHlwZSI6eyJhcnJheSI6WyJ1OCIsMTBdfX1dfX0seyJuYW1lIjoiRGVjaWRlciIsInR5cGUiOnsia2luZCI6ImVudW0iLCJ2YXJpYW50cyI6W3sibmFtZSI6IlBhbmVsIn0seyJuYW1lIjoiUmV2aWV3ZXIifSx7Im5hbWUiOiJBdHRlbXB0c0V4Y2VlZGVkIn0seyJuYW1lIjoiRGVhZGxpbmVFeGNlZWRlZCJ9LHsibmFtZSI6IkF0dGVzdGVyIn0seyJuYW1lIjoiUmVxdWVzdHNFeGNlZWRlZCJ9XX19LHsibmFtZSI6IkZpbmFsaXplZCIsImRvY3MiOlsiRW1pdHRlZCB3aGVuIGFueW9uZSByZWNvcmRzIGFuIEFuc3dlcmVkIFF1ZXN0aW9uIGFzIFJlc29sdmVkIGFmdGVyIGl0cyIsIlJldmlldyB3aW5kb3cgaGFzIGVuZGVkLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifV19fSx7Im5hbWUiOiJPdmVycnVsZWQiLCJkb2NzIjpbIkVtaXR0ZWQgd2hlbiB0aGUgUmV2aWV3ZXIgT3ZlcnJ1bGVzIGEgUXVlc3Rpb24sIHdob3NlIEFuc3dlciBpcyB0aGVuIHRoZSIsIk91dGNvbWUgYXQgaW5kZXggYG91dGNvbWVgLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJvdXRjb21lIiwidHlwZSI6InU4In1dfX0seyJuYW1lIjoiUGFuZWxDb25maWciLCJkb2NzIjpbIlRoZSBQYW5lbCBjb25maWd1cmF0aW9uIG9uIGEgUm91dGUgd2l0aCBhIFBhbmVsIFN0ZXAuIEFuIEludGVncmF0b3IgdGhhdCIsImdpdmVzIG5vbmUgZ2V0cyBgREVGQVVMVF9BVFRFTVBUX0lOVEVSVkFMYCBhbmQgYERFRkFVTFRfTUlOSU1VTV9DT05GSURFTkNFYC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiYXR0ZW1wdF9pbnRlcnZhbCIsImRvY3MiOlsiU2Vjb25kcyBiZXR3ZWVuIGNvdW50ZWQgQXR0ZW1wdHMsIGZyb20gYE1JTl9BVFRFTVBUX0lOVEVSVkFMYCB0byIsImBNQVhfQVRURU1QVF9JTlRFUlZBTGAuIl0sInR5cGUiOiJ1NjQifSx7Im5hbWUiOiJtaW5pbXVtX2NvbmZpZGVuY2UiLCJkb2NzIjpbIldob2xlIHBlcmNlbnQsIGZyb20gYE1JTl9NSU5JTVVNX0NPTkZJREVOQ0VgIHRvIGBNQVhfTUlOSU1VTV9DT05GSURFTkNFYC4iXSwidHlwZSI6InU4In1dfX0seyJuYW1lIjoiUXVlc3Rpb24iLCJkb2NzIjpbIkEgUXVlc3Rpb24sIGF0IHRoZSBQREEgd2l0aCBzZWVkcyBgcXVlc3Rpb25gLCBpdHMgY3JlYXRvciBhbmQgdGhlIGNyZWF0b3IncyIsIjY0LWJpdCBJRC4gVGhlIGNyZWF0b3IsIHRoZSBzdGF0ZSBhbmQgdGhlIFJvdXRlIGNvbWUgZmlyc3QsIGF0IGZpeGVkIiwib2Zmc2V0cywgc28gaW5kZXhlcnMgY2FuIGZpbHRlciBvbiB0aGVtLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJjcmVhdG9yIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6InN0YXRlIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJRdWVzdGlvblN0YXRlIn19fSx7Im5hbWUiOiJyb3V0ZSIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUm91dGUifX19LHsibmFtZSI6ImlkIiwidHlwZSI6InU2NCJ9LHsibmFtZSI6InNwZWNpZmljYXRpb24iLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlNwZWNpZmljYXRpb24ifX19LHsibmFtZSI6Im91dGNvbWVfY291bnQiLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJhc2tfdGltZSIsInR5cGUiOiJpNjQifSx7Im5hbWUiOiJkZWFkbGluZSIsInR5cGUiOiJpNjQifSx7Im5hbWUiOiJwYW5lbF9jb25maWciLCJkb2NzIjpbImBTb21lYCBpZiB0aGUgUm91dGUgaGFzIGEgUGFuZWwgU3RlcC4iXSwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiUGFuZWxDb25maWcifX19fSx7Im5hbWUiOiJyZXZpZXdfY29uZmlnIiwiZG9jcyI6WyJgU29tZWAgaWYgdGhlIFJvdXRlIGhhcyBhIFJldmlldyBTdGVwLiJdLCJ0eXBlIjp7Im9wdGlvbiI6eyJkZWZpbmVkIjp7Im5hbWUiOiJSZXZpZXdDb25maWcifX19fSx7Im5hbWUiOiJhdHRlc3RfY29uZmlnIiwiZG9jcyI6WyJgU29tZWAgaWYgdGhlIFJvdXRlIGhhcyBhbiBBdHRlc3QgU3RlcC4iXSwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiQXR0ZXN0Q29uZmlnIn19fX0seyJuYW1lIjoiYXR0ZW1wdHMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkF0dGVtcHRzIn19fSx7Im5hbWUiOiJhbnN3ZXIiLCJkb2NzIjpbImBOb25lYCB3aGlsZSBQZW5kaW5nLiJdLCJ0eXBlIjp7Im9wdGlvbiI6eyJkZWZpbmVkIjp7Im5hbWUiOiJBbnN3ZXIifX19fSx7Im5hbWUiOiJkZWNpZGVkX2J5IiwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiRGVjaWRlciJ9fX19LHsibmFtZSI6InBvc3RlZF9hdCIsInR5cGUiOnsib3B0aW9uIjoiaTY0In19LHsibmFtZSI6ImZpbmFsX2F0IiwiZG9jcyI6WyJXaGVuIHRoZSBBbnN3ZXIgYmVjb21lcyBmaW5hbCwgc28gdGhlIEludGVncmF0b3IgY2FuIHNldHRsZSBvbmNlIiwiYGZpbmFsX2F0IDw9IG5vd2AuIGBOb25lYCB3aGlsZSBQZW5kaW5nLiJdLCJ0eXBlIjp7Im9wdGlvbiI6Imk2NCJ9fSx7Im5hbWUiOiJidW1wIiwidHlwZSI6InU4In1dfX0seyJuYW1lIjoiUXVlc3Rpb25Db25maWciLCJkb2NzIjpbIldoYXQgYW4gSW50ZWdyYXRvciBjaG9vc2VzIGZvciBhIFF1ZXN0aW9uIG9uIGV2ZXJ5IFJvdXRlLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJzcGVjaWZpY2F0aW9uIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJTcGVjaWZpY2F0aW9uIn19fSx7Im5hbWUiOiJvdXRjb21lX2NvdW50IiwidHlwZSI6InU4In0seyJuYW1lIjoiYXNrX3RpbWUiLCJ0eXBlIjoiaTY0In0seyJuYW1lIjoiZGVhZGxpbmUiLCJkb2NzIjpbIkRlZmF1bHRzIHRvIDcgZGF5cyBhZnRlciB0aGUgQXNrIHRpbWUuIl0sInR5cGUiOnsib3B0aW9uIjoiaTY0In19XX19LHsibmFtZSI6IlF1ZXN0aW9uU3RhdGUiLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJQZW5kaW5nIn0seyJuYW1lIjoiQW5zd2VyZWQifSx7Im5hbWUiOiJSZXNvbHZlZCJ9XX19LHsibmFtZSI6IlJldmlld0NvbmZpZyIsImRvY3MiOlsiVGhlIFJldmlldyBjb25maWd1cmF0aW9uIG9uIGEgUm91dGUgd2l0aCBhIFJldmlldyBTdGVwLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJyZXZpZXdlciIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJyZXZpZXdlcl9jYW5fb3ZlcnJ1bGUiLCJ0eXBlIjoiYm9vbCJ9LHsibmFtZSI6InJldmlld193aW5kb3ciLCJkb2NzIjpbIlNlY29uZHMgYWZ0ZXIgdGhlIEFuc3dlciBpcyBwb3N0ZWQgZHVyaW5nIHdoaWNoIHRoZSBSZXZpZXdlciBjYW4gYWN0LCIsImZyb20gYE1JTl9SRVZJRVdfV0lORE9XYCB0byBgTUFYX1JFVklFV19XSU5ET1dgLiJdLCJ0eXBlIjoidTY0In1dfX0seyJuYW1lIjoiUm91dGUiLCJkb2NzIjpbIkhvdyBhIFF1ZXN0aW9uIGdldHMgaXRzIEFuc3dlci4gVGhlIEludGVncmF0b3IgcGlja3MgaXQgYnkgY2FsbGluZyB0aGF0IiwiUm91dGUncyBjcmVhdGlvbiBpbnN0cnVjdGlvbiwgYW5kIGl0IG5ldmVyIGNoYW5nZXMuIl0sInR5cGUiOnsia2luZCI6ImVudW0iLCJ2YXJpYW50cyI6W3sibmFtZSI6IkluZGVwZW5kZW50UGFuZWwifSx7Im5hbWUiOiJSZXZpZXdlZFBhbmVsIn0seyJuYW1lIjoiVHJ1c3RlZEF0dGVzdGVyIn1dfX0seyJuYW1lIjoiUm91dGVQYXJhbXMiLCJkb2NzIjpbIlRoZSBzZXR0aW5ncyB0aGF0IGFwcGx5IHRvIGV2ZXJ5IFF1ZXN0aW9uIG9uIGEgUm91dGUuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImZlZSIsImRvY3MiOlsiV2hhdCBjcmVhdGluZyBhIFF1ZXN0aW9uIG9uIHRoZSBSb3V0ZSBjb3N0cywgaW4gdGhlIEZlZSBtaW50J3MgbWlub3IiLCJ1bml0cy4iXSwidHlwZSI6InU2NCJ9XX19LHsibmFtZSI6IlJvdXRlU2V0dGluZ3MiLCJkb2NzIjpbIkEgUm91dGUncyBhY2NvdW50LCBhdCB0aGUgUERBIHdpdGggc2VlZHMgYHJvdXRlYCBhbmQgdGhlIFJvdXRlJ3MgYnl0ZS4gVGhlIiwiQWRtaW4gY3JlYXRlcyBvbmUgZm9yIGVhY2ggUm91dGUsIGFuZCBjcmVhdGlvbiBvbiBhIFJvdXRlIGlzIHJlZnVzZWQgdW50aWwiLCJpdHMgYWNjb3VudCBleGlzdHMuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InJvdXRlIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJSb3V0ZSJ9fX0seyJuYW1lIjoicGFyYW1zIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJSb3V0ZVBhcmFtcyJ9fX0seyJuYW1lIjoiYnVtcCIsInR5cGUiOiJ1OCJ9XX19LHsibmFtZSI6IlNwZWNpZmljYXRpb24iLCJkb2NzIjpbIlRoZSBRdWVzdGlvbidzIFNwZWNpZmljYXRpb24gZmlsZSBvbiBBcndlYXZlLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJhcndlYXZlX3RyYW5zYWN0aW9uX2lkIiwiZG9jcyI6WyJUaGUgMzIgYnl0ZXMgYmVoaW5kIHRoZSA0My1jaGFyYWN0ZXIgYmFzZTY0dXJsIEFyd2VhdmUgdHJhbnNhY3Rpb24gSUQuIl0sInR5cGUiOnsiYXJyYXkiOlsidTgiLDMyXX19LHsibmFtZSI6Imxlbmd0aCIsImRvY3MiOlsiQnl0ZSBsZW5ndGguIl0sInR5cGUiOiJ1MzIifSx7Im5hbWUiOiJzaGEyNTYiLCJ0eXBlIjp7ImFycmF5IjpbInU4IiwzMl19fV19fSx7Im5hbWUiOiJWZXRvZWQiLCJkb2NzIjpbIkVtaXR0ZWQgd2hlbiB0aGUgUmV2aWV3ZXIgVmV0b2VzIGEgUXVlc3Rpb24sIHdob3NlIEFuc3dlciBpcyB0aGVuIFZvaWQuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InF1ZXN0aW9uIiwidHlwZSI6InB1YmtleSJ9XX19XSwiY29uc3RhbnRzIjpbeyJuYW1lIjoiQ09ORklHX1NFRUQiLCJ0eXBlIjoiYnl0ZXMiLCJ2YWx1ZSI6Ils5OSwgMTExLCAxMTAsIDEwMiwgMTA1LCAxMDNdIn0seyJuYW1lIjoiREVGQVVMVF9BVFRFTVBUX0lOVEVSVkFMIiwiZG9jcyI6WyJUaGUgQXR0ZW1wdCBpbnRlcnZhbCBvZiBhIFF1ZXN0aW9uIGNyZWF0ZWQgd2l0aG91dCBQYW5lbCBjb25maWd1cmF0aW9uLiJdLCJ0eXBlIjoidTY0IiwidmFsdWUiOiI0MzIwMCJ9LHsibmFtZSI6IkRFRkFVTFRfTUlOSU1VTV9DT05GSURFTkNFIiwiZG9jcyI6WyJUaGUgbWluaW11bSBjb25maWRlbmNlIG9mIGEgUXVlc3Rpb24gY3JlYXRlZCB3aXRob3V0IFBhbmVsIGNvbmZpZ3VyYXRpb24uIl0sInR5cGUiOiJ1OCIsInZhbHVlIjoiNjcifSx7Im5hbWUiOiJGT1JXQVJERVJfQVVUSE9SSVRZX1NFRUQiLCJkb2NzIjpbIlRoZSBmaXJzdCBzZWVkIG9mIHRoZSBmb3J3YXJkZXIncyBhdXRob3JpdHkgZm9yIE9wYWwsIGEgUERBIG9mIENoYWlubGluaydzIiwiZm9yd2FyZGVyIHByb2dyYW0uIl0sInR5cGUiOiJieXRlcyIsInZhbHVlIjoiWzEwMiwgMTExLCAxMTQsIDExOSwgOTcsIDExNCwgMTAwLCAxMDEsIDExNF0ifSx7Im5hbWUiOiJNQVhfQVRURU1QVF9JTlRFUlZBTCIsInR5cGUiOiJ1NjQiLCJ2YWx1ZSI6Ijg2NDAwMCJ9LHsibmFtZSI6Ik1BWF9BVFRFTVBUX1JFUVVFU1RTIiwiZG9jcyI6WyJBdHRlbXB0IHJlcXVlc3RzIGEgUXVlc3Rpb24gZ2V0cywgcmVuZXdhbHMgaW5jbHVkZWQuIFRoZSByZXF1ZXN0IGFmdGVyIHRoZSIsImxhc3QgZ2l2ZXMgdGhlIFF1ZXN0aW9uIGEgVm9pZCBBbnN3ZXIgZGVjaWRlZCBieSBgUmVxdWVzdHNFeGNlZWRlZGAuIl0sInR5cGUiOiJ1MzIiLCJ2YWx1ZSI6IjEwIn0seyJuYW1lIjoiTUFYX0NPVU5URURfQVRURU1QVFMiLCJkb2NzIjpbIkNvdW50ZWQgQXR0ZW1wdHMgYSBRdWVzdGlvbiBnZXRzIGJlZm9yZSBpdHMgQW5zd2VyIGlzIFZvaWQuIl0sInR5cGUiOiJ1OCIsInZhbHVlIjoiMyJ9LHsibmFtZSI6Ik1BWF9ERUFETElORV9BRlRFUl9BU0tfVElNRSIsImRvY3MiOlsiVGhlIG1vc3Qgc2Vjb25kcyBmcm9tIHRoZSBBc2sgdGltZSB0byB0aGUgRGVhZGxpbmUuIl0sInR5cGUiOiJpNjQiLCJ2YWx1ZSI6IjMxNTM2MDAwMDAifSx7Im5hbWUiOiJNQVhfTUlOSU1VTV9DT05GSURFTkNFIiwiZG9jcyI6WyJXaG9sZSBwZXJjZW50LiJdLCJ0eXBlIjoidTgiLCJ2YWx1ZSI6IjEwMCJ9LHsibmFtZSI6Ik1BWF9PVVRDT01FX0NPVU5UIiwidHlwZSI6InU4IiwidmFsdWUiOiIzMiJ9LHsibmFtZSI6Ik1BWF9SRVZJRVdfV0lORE9XIiwidHlwZSI6InU2NCIsInZhbHVlIjoiODY0MDAwIn0seyJuYW1lIjoiTUFYX1NQRUNJRklDQVRJT05fTEVOR1RIIiwiZG9jcyI6WyJCeXRlIGxlbmd0aCBvZiB0aGUgbG9uZ2VzdCBTcGVjaWZpY2F0aW9uIGZpbGUuIFRoZSB3b3JrZmxvdyBwdXRzIHRoZSBmaWxlJ3MiLCJ0ZXh0IGluIG9uZSBQYXJhbGxlbCBEZWNpc2lvbnMgcXVlc3Rpb24sIHdoaWNoIFBhcmFsbGVsJ3MgZG9jcyBjYXAgYXQgNSwwMDAiLCJjaGFyYWN0ZXJzIChodHRwczovL2RvY3MucGFyYWxsZWwuYWkvZGVjaXNpb25zL3F1ZXN0aW9uLXR5cGVzKS4iXSwidHlwZSI6InUzMiIsInZhbHVlIjoiNTAwMCJ9LHsibmFtZSI6Ik1JTl9BVFRFTVBUX0lOVEVSVkFMIiwiZG9jcyI6WyJUaGUgc2hvcnRlc3QgQXR0ZW1wdCBpbnRlcnZhbDogd2l0aCBpdCwgdGhlIG5leHQgQXR0ZW1wdCBjYW4gYmUgcmVxdWVzdGVkIiwiYXMgc29vbiBhcyBvbmUgaXMgY291bnRlZC4iXSwidHlwZSI6InU2NCIsInZhbHVlIjoiMCJ9LHsibmFtZSI6Ik1JTl9ERUFETElORV9BRlRFUl9BU0tfVElNRSIsImRvY3MiOlsiVGhlIGZld2VzdCBzZWNvbmRzIGZyb20gdGhlIEFzayB0aW1lIHRvIHRoZSBEZWFkbGluZS4iXSwidHlwZSI6Imk2NCIsInZhbHVlIjoiMSJ9LHsibmFtZSI6Ik1JTl9NSU5JTVVNX0NPTkZJREVOQ0UiLCJkb2NzIjpbIldob2xlIHBlcmNlbnQuIl0sInR5cGUiOiJ1OCIsInZhbHVlIjoiNTEifSx7Im5hbWUiOiJNSU5fT1VUQ09NRV9DT1VOVCIsInR5cGUiOiJ1OCIsInZhbHVlIjoiMiJ9LHsibmFtZSI6Ik1JTl9SRVZJRVdfV0lORE9XIiwiZG9jcyI6WyJUaGUgc2hvcnRlc3QgUmV2aWV3IHdpbmRvdzogd2l0aCBpdCwgYW4gQW5zd2VyIGlzIGZpbmFsIHdoZW4gaXQgaXMgcG9zdGVkLCIsInNvIHRoZSBSZXZpZXdlciBjYW4gb25seSBWZXRvIHdoaWxlIHRoZSBRdWVzdGlvbiBpcyBQZW5kaW5nLiJdLCJ0eXBlIjoidTY0IiwidmFsdWUiOiIwIn0seyJuYW1lIjoiTUlOX1NQRUNJRklDQVRJT05fTEVOR1RIIiwiZG9jcyI6WyJCeXRlIGxlbmd0aCBvZiB0aGUgc2hvcnRlc3QgU3BlY2lmaWNhdGlvbiBmaWxlLiJdLCJ0eXBlIjoidTMyIiwidmFsdWUiOiIxIn0seyJuYW1lIjoiUVVFU1RJT05fU0VFRCIsInR5cGUiOiJieXRlcyIsInZhbHVlIjoiWzExMywgMTE3LCAxMDEsIDExNSwgMTE2LCAxMDUsIDExMSwgMTEwXSJ9LHsibmFtZSI6IlJFTkVXQUxfREVMQVkiLCJkb2NzIjpbIlNlY29uZHMgYW4gQXR0ZW1wdCByZXF1ZXN0IHN0YXlzIG9wZW4gd2l0aG91dCBhIHJlcG9ydC4gQWZ0ZXIgdGhhdCwgYW55b25lIiwiY2FuIHJlbmV3IGl0IHdpdGggYSBuZXcgcmVxdWVzdCBudW1iZXIsIHdoaWNoIGNvdW50cyBubyBBdHRlbXB0LiBBIHJlcXVlc3QiLCJnb2VzIHdpdGhvdXQgYSByZXBvcnQgd2hlbiBpdHMgcnVuIHN0b3BzIGJlZm9yZSByZXBvcnRpbmcuIl0sInR5cGUiOiJpNjQiLCJ2YWx1ZSI6IjYwIn0seyJuYW1lIjoiUk9VVEVfU0VFRCIsImRvY3MiOlsiVGhlIGZpcnN0IHNlZWQgb2YgYSBSb3V0ZSdzIGFjY291bnQuIFRoZSBzZWNvbmQgaXMgdGhlIFJvdXRlJ3MgYnl0ZS4iXSwidHlwZSI6ImJ5dGVzIiwidmFsdWUiOiJbMTE0LCAxMTEsIDExNywgMTE2LCAxMDFdIn1dfQ=='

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

export type Answer =
  | { __kind: 'Outcome'; fields: readonly [number] }
  | { __kind: 'Void' }

export const answerCodec = getDiscriminatedUnionCodec([
  ['Outcome', getStructCodec([
    ['fields', getTupleCodec([getU8Codec()])],
  ])],
  ['Void', getUnitCodec()],
])

export enum Decider {
  Panel = 0,
  Reviewer = 1,
  AttemptsExceeded = 2,
  DeadlineExceeded = 3,
  Attester = 4,
  RequestsExceeded = 5,
}

export const deciderCodec = getEnumCodec(Decider)

export type AnswerPosted = {
  question: Address
  answer: Answer
  decidedBy: Decider
}

export const answerPostedCodec = getStructCodec([
  ['question', getAddressCodec()],
  ['answer', answerCodec],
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

export type Attempts = {
  counted: number
  requestNumber: number
  requestedAt: bigint | null
  lastCountedAt: bigint | null
}

export const attemptsCodec = getStructCodec([
  ['counted', getU8Codec()],
  ['requestNumber', getU32Codec()],
  ['requestedAt', getNullableCodec(getI64Codec())],
  ['lastCountedAt', getNullableCodec(getI64Codec())],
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
  treasury: Address
  forwarderProgram: Address
  forwarderState: Address
  workflowOwner: number[]
  workflowName: number[]
}

export const configParamsCodec = getStructCodec([
  ['admin', getAddressCodec()],
  ['feeMint', getAddressCodec()],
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
  attempts: Attempts
  answer: Answer | null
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
  ['attempts', attemptsCodec],
  ['answer', getNullableCodec(answerCodec)],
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

export type RouteParams = {
  fee: bigint
}

export const routeParamsCodec = getStructCodec([
  ['fee', getU64Codec()],
])

export type RouteSettings = {
  route: Route
  params: RouteParams
  bump: number
}

export const routeSettingsCodec = getStructCodec([
  ['route', routeCodec],
  ['params', routeParamsCodec],
  ['bump', getU8Codec()],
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

export const ACCOUNT_ROUTE_SETTINGS_DISCRIMINATOR = new Uint8Array([67, 90, 251, 9, 183, 196, 240, 28])

/**
 * Decodes raw RouteSettings account data (with its 8-byte discriminator) into RouteSettings.
 * Pure helper — there is no read capability; obtain the account bytes elsewhere.
 */
export const decodeRouteSettingsAccount = (data: Uint8Array): RouteSettings =>
  routeSettingsCodec.decode(expectDiscriminator('account RouteSettings', ACCOUNT_ROUTE_SETTINGS_DISCRIMINATOR, data)) as RouteSettings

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

export const parseAnyAccount = (data: Uint8Array): Config | Question | RouteSettings => {
  const disc = data.subarray(0, DISCRIMINATOR_SIZE)
  const matches = (expected: Uint8Array) => expected.every((b, i) => disc[i] === b)
  if (matches(ACCOUNT_CONFIG_DISCRIMINATOR)) return decodeConfigAccount(data)
  if (matches(ACCOUNT_QUESTION_DISCRIMINATOR)) return decodeQuestionAccount(data)
  if (matches(ACCOUNT_ROUTE_SETTINGS_DISCRIMINATOR)) return decodeRouteSettingsAccount(data)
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
}

export const encodeAnswerPostedSubkeys = (filters: AnswerPostedFilters[]): SolanaSubkeyConfigJson[] => {
  if (filters.length > 1) {
    throw new Error('multiple filter rows are not supported for AnswerPosted; provide a single filter row')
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

  writeReportFromAttempts(
    runtime: Runtime<unknown>,
    input: Attempts,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(attemptsCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromAttemptss(
    runtime: Runtime<unknown>,
    inputs: Attempts[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(attemptsCodec.encode(input))),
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

  writeReportFromRouteParams(
    runtime: Runtime<unknown>,
    input: RouteParams,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(routeParamsCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromRouteParamss(
    runtime: Runtime<unknown>,
    inputs: RouteParams[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(routeParamsCodec.encode(input))),
      remainingAccounts,
      computeConfig,
    )
  }

  writeReportFromRouteSettings(
    runtime: Runtime<unknown>,
    input: RouteSettings,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(routeSettingsCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromRouteSettingss(
    runtime: Runtime<unknown>,
    inputs: RouteSettings[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(routeSettingsCodec.encode(input))),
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
