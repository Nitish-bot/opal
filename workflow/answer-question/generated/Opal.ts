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

export const OPAL_IDL = {"address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji","metadata":{"name":"opal","version":"0.1.0","spec":"0.1.0","description":"Opal answers Questions for markets on Solana"},"instructions":[{"name":"attest","discriminator":[83,148,120,119,144,139,117,160],"accounts":[{"name":"attester","docs":["The Question's Attester, which may sign through a CPI."],"signer":true},{"name":"question","writable":true}],"args":[{"name":"answer","type":"u8"}]},{"name":"create_independent_panel_question","discriminator":[226,231,178,150,82,158,110,163],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","docs":["The account of the instruction's Route, which holds its Fee. Opal","creates each at the PDA for its Route, so the handler only checks","which Route it is for."]},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"question_config","type":{"defined":{"name":"QuestionConfig"}}},{"name":"panel_config","type":{"option":{"defined":{"name":"PanelConfig"}}}}]},{"name":"create_reviewed_panel_question","discriminator":[150,147,66,80,95,195,174,152],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","docs":["The account of the instruction's Route, which holds its Fee. Opal","creates each at the PDA for its Route, so the handler only checks","which Route it is for."]},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"question_config","type":{"defined":{"name":"QuestionConfig"}}},{"name":"panel_config","type":{"option":{"defined":{"name":"PanelConfig"}}}},{"name":"review_config","type":{"defined":{"name":"ReviewConfig"}}}]},{"name":"create_trusted_attester_question","discriminator":[69,241,215,147,46,202,250,112],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","docs":["The account of the instruction's Route, which holds its Fee. Opal","creates each at the PDA for its Route, so the handler only checks","which Route it is for."]},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"question_config","type":{"defined":{"name":"QuestionConfig"}}},{"name":"attest_config","type":{"defined":{"name":"AttestConfig"}}}]},{"name":"finalize","discriminator":[171,61,218,56,127,115,12,217],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"initialize_config","discriminator":[208,127,21,1,194,190,196,70],"accounts":[{"name":"upgrade_authority","writable":true,"signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"program","address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji"},{"name":"program_data"},{"name":"treasury"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}}]},{"name":"initialize_route_settings","discriminator":[53,26,136,41,146,204,156,46],"accounts":[{"name":"admin","writable":true,"signer":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","writable":true},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"route","type":{"defined":{"name":"Route"}}},{"name":"params","type":{"defined":{"name":"RouteParams"}}}]},{"name":"on_report","docs":["Receives a report from Chainlink's forwarder, which calls it by Anchor's","discriminator for the name `on_report`."],"discriminator":[214,173,18,221,173,148,151,208],"accounts":[{"name":"forwarder_state"},{"name":"forwarder_authority","docs":["The forwarder's authority for Opal, a PDA that only the forwarder can","sign for."],"signer":true},{"name":"question","writable":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}}],"args":[{"name":"metadata","type":"bytes"},{"name":"report","type":"bytes"}]},{"name":"overrule","discriminator":[45,112,237,150,209,83,76,127],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[{"name":"outcome","type":"u8"}]},{"name":"request_attempt","discriminator":[52,201,65,190,198,238,93,115],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"update_config","discriminator":[29,158,252,191,10,83,219,99],"accounts":[{"name":"admin","signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"treasury"}],"args":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}}]},{"name":"update_route_settings","discriminator":[26,25,82,205,134,86,76,237],"accounts":[{"name":"admin","signer":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","writable":true}],"args":[{"name":"params","type":{"defined":{"name":"RouteParams"}}}]},{"name":"veto","discriminator":[190,152,69,226,61,150,107,215],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[]},{"name":"void_after_deadline","discriminator":[193,216,161,42,22,228,160,254],"accounts":[{"name":"question","writable":true}],"args":[]}],"accounts":[{"name":"Config","discriminator":[155,12,170,224,30,250,204,130]},{"name":"Question","discriminator":[111,22,150,220,181,122,118,127]},{"name":"RouteSettings","discriminator":[67,90,251,9,183,196,240,28]}],"events":[{"name":"AnswerPosted","discriminator":[243,13,89,129,82,91,239,41]},{"name":"AttemptRequested","discriminator":[70,204,5,108,173,181,183,62]},{"name":"Finalized","discriminator":[4,77,242,80,20,152,247,252]},{"name":"Overruled","discriminator":[39,183,13,159,155,250,26,179]},{"name":"Vetoed","discriminator":[68,12,174,48,226,126,86,56]}],"errors":[{"code":6000,"name":"NotUpgradeAuthority","msg":"Only the program's upgrade authority can initialize the Config"},{"code":6001,"name":"NotAdmin","msg":"Only the Admin can update the Config or a Route's account"},{"code":6002,"name":"Overflow","msg":"A time, duration or count is too large"},{"code":6003,"name":"BeforeAskTime","msg":"The Question's Ask time hasn't come"},{"code":6004,"name":"AtOrAfterDeadline","msg":"The Question's Deadline has been reached"},{"code":6005,"name":"QuestionNotPending","msg":"The Question isn't Pending"},{"code":6006,"name":"AttemptIntervalNotPassed","msg":"The Question's Attempt interval hasn't passed since its last counted Attempt"},{"code":6007,"name":"RequestStillOpen","msg":"Another Attempt request is still open"},{"code":6008,"name":"BeforeDeadline","msg":"A Question can't be voided before its Deadline"},{"code":6009,"name":"WrongForwarderState","msg":"The report didn't come from the forwarder state in the Config"},{"code":6010,"name":"WrongForwarderAuthority","msg":"The report wasn't signed by the forwarder's authority for Opal"},{"code":6011,"name":"InvalidReportMetadata","msg":"The report's metadata isn't the 64 bytes CRE sends"},{"code":6012,"name":"WrongWorkflowOwner","msg":"The report came from a workflow owner the Config doesn't trust"},{"code":6013,"name":"WrongWorkflowName","msg":"The report came from a workflow name the Config doesn't trust"},{"code":6014,"name":"InvalidReportPayload","msg":"The report's payload isn't 5 bytes: a request number, then an Answer"},{"code":6015,"name":"InvalidOutcomeCount","msg":"The Question's Outcome count is out of range"},{"code":6016,"name":"InvalidSpecificationLength","msg":"The Specification's byte length is out of range"},{"code":6017,"name":"InvalidDeadline","msg":"The Deadline is out of range"},{"code":6018,"name":"InvalidAttemptInterval","msg":"The Attempt interval is out of range"},{"code":6019,"name":"InvalidMinimumConfidence","msg":"The minimum confidence is out of range"},{"code":6020,"name":"InvalidReviewWindow","msg":"The Review window is out of range"},{"code":6021,"name":"NoReviewStep","msg":"The Question's Route has no Review Step"},{"code":6022,"name":"NoPanelStep","msg":"The Question's Route has no Panel Step"},{"code":6023,"name":"NotReviewer","msg":"Only the Question's Reviewer can Veto or Overrule it"},{"code":6024,"name":"AnswerFinal","msg":"The Question's Answer is final"},{"code":6025,"name":"QuestionNotAnswered","msg":"The Question isn't Answered"},{"code":6026,"name":"OverruleNotAllowed","msg":"The Question's Reviewer isn't allowed to Overrule"},{"code":6027,"name":"InvalidOutcome","msg":"The Question has no Outcome at that index"},{"code":6028,"name":"ReviewWindowOpen","msg":"The Question's Review window hasn't ended"},{"code":6029,"name":"NoAttestStep","msg":"The Question's Route has no Attest Step"},{"code":6030,"name":"NotAttester","msg":"Only the Question's Attester can post its Answer"},{"code":6031,"name":"AskTimeInPast","msg":"The Ask time is in the past"},{"code":6032,"name":"WrongRouteSettings","msg":"The Route account is another Route's"}],"types":[{"name":"AnswerPosted","type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"answer","docs":["An Outcome index, or `VOID_ANSWER`."],"type":"u8"},{"name":"decided_by","type":{"defined":{"name":"Decider"}}}]}},{"name":"AttemptRequested","docs":["Emitted when anyone requests an Attempt. The CRE workflow's Solana log","trigger starts one run for each."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"request_number","type":"u32"}]}},{"name":"Attempts","docs":["A Question's Attempts and Attempt requests."],"type":{"kind":"struct","fields":[{"name":"counted","type":"u8"},{"name":"request_number","docs":["The number of the latest Attempt request, or 0 before the first."],"type":"u32"},{"name":"requested_at","docs":["When the open Attempt request was made, or `None` if no request is open."],"type":{"option":"i64"}},{"name":"last_counted_at","type":{"option":"i64"}}]}},{"name":"AttestConfig","docs":["The Attest configuration on a Route with an Attest Step."],"type":{"kind":"struct","fields":[{"name":"attester","docs":["The address that posts the Answer, signing directly or through a CPI.","Opal checks nothing about its Answer but that it names an Outcome or","Void: checking the Specification's rules is up to the Attester."],"type":"pubkey"}]}},{"name":"Config","type":{"kind":"struct","fields":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}},{"name":"bump","type":"u8"}]}},{"name":"ConfigParams","type":{"kind":"struct","fields":[{"name":"admin","type":"pubkey"},{"name":"fee_mint","docs":["The mint of every Route's Fee."],"type":"pubkey"},{"name":"treasury","docs":["Token account of `fee_mint` that receives Fees."],"type":"pubkey"},{"name":"forwarder_program","type":"pubkey"},{"name":"forwarder_state","type":"pubkey"},{"name":"workflow_owner","type":{"array":["u8",20]}},{"name":"workflow_name","type":{"array":["u8",10]}}]}},{"name":"Decider","type":{"kind":"enum","variants":[{"name":"Panel"},{"name":"Reviewer"},{"name":"AttemptsExceeded"},{"name":"DeadlineExceeded"},{"name":"Attester"},{"name":"RequestsExceeded"}]}},{"name":"Finalized","docs":["Emitted when anyone records an Answered Question as Resolved after its","Review window has ended."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}},{"name":"Overruled","docs":["Emitted when the Reviewer Overrules a Question, whose Answer is then the","Outcome at index `outcome`."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"outcome","type":"u8"}]}},{"name":"PanelConfig","docs":["The Panel configuration on a Route with a Panel Step. An Integrator that","gives none gets `DEFAULT_ATTEMPT_INTERVAL` and `DEFAULT_MINIMUM_CONFIDENCE`."],"type":{"kind":"struct","fields":[{"name":"attempt_interval","docs":["Seconds between counted Attempts, from `MIN_ATTEMPT_INTERVAL` to","`MAX_ATTEMPT_INTERVAL`."],"type":"u64"},{"name":"minimum_confidence","docs":["Whole percent, from `MIN_MINIMUM_CONFIDENCE` to `MAX_MINIMUM_CONFIDENCE`."],"type":"u8"}]}},{"name":"Question","docs":["A Question, at the PDA with seeds `question`, its creator and the creator's","64-bit ID. The creator, the state and the Route come first, at fixed","offsets, so indexers can filter on them."],"type":{"kind":"struct","fields":[{"name":"creator","type":"pubkey"},{"name":"state","type":{"defined":{"name":"QuestionState"}}},{"name":"route","type":{"defined":{"name":"Route"}}},{"name":"id","type":"u64"},{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","type":"i64"},{"name":"panel_config","docs":["`Some` if the Route has a Panel Step."],"type":{"option":{"defined":{"name":"PanelConfig"}}}},{"name":"review_config","docs":["`Some` if the Route has a Review Step."],"type":{"option":{"defined":{"name":"ReviewConfig"}}}},{"name":"attest_config","docs":["`Some` if the Route has an Attest Step."],"type":{"option":{"defined":{"name":"AttestConfig"}}}},{"name":"attempts","type":{"defined":{"name":"Attempts"}}},{"name":"answer","docs":["The Outcome index the Answer names, or `VOID_ANSWER` if it is Void.","`None` while Pending."],"type":{"option":"u8"}},{"name":"decided_by","type":{"option":{"defined":{"name":"Decider"}}}},{"name":"posted_at","type":{"option":"i64"}},{"name":"final_at","docs":["When the Answer becomes final, so the Integrator can settle once","`final_at <= now`. `None` while Pending."],"type":{"option":"i64"}},{"name":"bump","type":"u8"}]}},{"name":"QuestionConfig","docs":["What an Integrator chooses for a Question on every Route."],"type":{"kind":"struct","fields":[{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","docs":["Defaults to 7 days after the Ask time."],"type":{"option":"i64"}}]}},{"name":"QuestionState","type":{"kind":"enum","variants":[{"name":"Pending"},{"name":"Answered"},{"name":"Resolved"}]}},{"name":"ReviewConfig","docs":["The Review configuration on a Route with a Review Step."],"type":{"kind":"struct","fields":[{"name":"reviewer","type":"pubkey"},{"name":"reviewer_can_overrule","type":"bool"},{"name":"review_window","docs":["Seconds after the Answer is posted during which the Reviewer can act,","from `MIN_REVIEW_WINDOW` to `MAX_REVIEW_WINDOW`."],"type":"u64"}]}},{"name":"Route","docs":["How a Question gets its Answer. The Integrator picks it by calling that","Route's creation instruction, and it never changes."],"type":{"kind":"enum","variants":[{"name":"IndependentPanel"},{"name":"ReviewedPanel"},{"name":"TrustedAttester"}]}},{"name":"RouteParams","docs":["The settings that apply to every Question on a Route."],"type":{"kind":"struct","fields":[{"name":"fee","docs":["What creating a Question on the Route costs, in the Fee mint's minor","units."],"type":"u64"}]}},{"name":"RouteSettings","docs":["A Route's account, at the PDA with seeds `route` and the Route's byte. The","Admin creates one for each Route, and creation on a Route is refused until","its account exists."],"type":{"kind":"struct","fields":[{"name":"route","type":{"defined":{"name":"Route"}}},{"name":"params","type":{"defined":{"name":"RouteParams"}}},{"name":"bump","type":"u8"}]}},{"name":"Specification","docs":["The Question's Specification file on Arweave."],"type":{"kind":"struct","fields":[{"name":"arweave_transaction_id","docs":["The 32 bytes behind the 43-character base64url Arweave transaction ID."],"type":{"array":["u8",32]}},{"name":"length","docs":["Byte length."],"type":"u32"},{"name":"sha256","type":{"array":["u8",32]}}]}},{"name":"Vetoed","docs":["Emitted when the Reviewer Vetoes a Question, whose Answer is then Void."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}}],"constants":[{"name":"CONFIG_SEED","type":"bytes","value":"[99, 111, 110, 102, 105, 103]"},{"name":"DEFAULT_ATTEMPT_INTERVAL","docs":["The Attempt interval of a Question created without Panel configuration."],"type":"u64","value":"43200"},{"name":"DEFAULT_MINIMUM_CONFIDENCE","docs":["The minimum confidence of a Question created without Panel configuration."],"type":"u8","value":"67"},{"name":"FORWARDER_AUTHORITY_SEED","docs":["The first seed of the forwarder's authority for Opal, a PDA of Chainlink's","forwarder program."],"type":"bytes","value":"[102, 111, 114, 119, 97, 114, 100, 101, 114]"},{"name":"MAX_ATTEMPT_INTERVAL","type":"u64","value":"864000"},{"name":"MAX_ATTEMPT_REQUESTS","docs":["Attempt requests a Question gets, renewals included. The request after the","last gives the Question a Void Answer decided by `RequestsExceeded`."],"type":"u32","value":"10"},{"name":"MAX_COUNTED_ATTEMPTS","docs":["Counted Attempts a Question gets before its Answer is Void."],"type":"u8","value":"3"},{"name":"MAX_DEADLINE_AFTER_ASK_TIME","docs":["The most seconds from the Ask time to the Deadline."],"type":"i64","value":"3153600000"},{"name":"MAX_MINIMUM_CONFIDENCE","docs":["Whole percent."],"type":"u8","value":"100"},{"name":"MAX_OUTCOME_COUNT","type":"u8","value":"32"},{"name":"MAX_REVIEW_WINDOW","type":"u64","value":"864000"},{"name":"MAX_SPECIFICATION_LENGTH","docs":["Byte length of the longest Specification file. The workflow puts the file's","text in one Parallel Decisions question, which Parallel's docs cap at 5,000","characters (https://docs.parallel.ai/decisions/question-types)."],"type":"u32","value":"5000"},{"name":"MIN_ATTEMPT_INTERVAL","docs":["The shortest Attempt interval: with it, the next Attempt can be requested","as soon as one is counted."],"type":"u64","value":"0"},{"name":"MIN_DEADLINE_AFTER_ASK_TIME","docs":["The fewest seconds from the Ask time to the Deadline."],"type":"i64","value":"1"},{"name":"MIN_MINIMUM_CONFIDENCE","docs":["Whole percent."],"type":"u8","value":"51"},{"name":"MIN_OUTCOME_COUNT","type":"u8","value":"2"},{"name":"MIN_REVIEW_WINDOW","docs":["The shortest Review window: with it, an Answer is final when it is posted,","so the Reviewer can only Veto while the Question is Pending."],"type":"u64","value":"0"},{"name":"MIN_SPECIFICATION_LENGTH","docs":["Byte length of the shortest Specification file."],"type":"u32","value":"1"},{"name":"QUESTION_SEED","type":"bytes","value":"[113, 117, 101, 115, 116, 105, 111, 110]"},{"name":"RENEWAL_DELAY","docs":["Seconds an Attempt request stays open without a report. After that, anyone","can renew it with a new request number, which counts no Attempt. A request","goes without a report when its run stops before reporting."],"type":"i64","value":"60"},{"name":"ROUTE_SEED","docs":["The first seed of a Route's account. The second is the Route's byte."],"type":"bytes","value":"[114, 111, 117, 116, 101]"},{"name":"VOID_ANSWER","docs":["The Answer a Void Question stores in place of an Outcome index. A Question","has at most `MAX_OUTCOME_COUNT` Outcomes, so no index reaches it."],"type":"u8","value":"255"}]} as const

// Base64 of the compact IDL JSON, passed to log triggers as contractIdlJson.
const OPAL_IDL_BASE64 = 'eyJhZGRyZXNzIjoiOWlNZTh5dkVpaXhUVGN4cEphRldrNVNBTGFQb1hmZUcyTXRvVmQ0Q1dRamkiLCJtZXRhZGF0YSI6eyJuYW1lIjoib3BhbCIsInZlcnNpb24iOiIwLjEuMCIsInNwZWMiOiIwLjEuMCIsImRlc2NyaXB0aW9uIjoiT3BhbCBhbnN3ZXJzIFF1ZXN0aW9ucyBmb3IgbWFya2V0cyBvbiBTb2xhbmEifSwiaW5zdHJ1Y3Rpb25zIjpbeyJuYW1lIjoiYXR0ZXN0IiwiZGlzY3JpbWluYXRvciI6WzgzLDE0OCwxMjAsMTE5LDE0NCwxMzksMTE3LDE2MF0sImFjY291bnRzIjpbeyJuYW1lIjoiYXR0ZXN0ZXIiLCJkb2NzIjpbIlRoZSBRdWVzdGlvbidzIEF0dGVzdGVyLCB3aGljaCBtYXkgc2lnbiB0aHJvdWdoIGEgQ1BJLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9XSwiYXJncyI6W3sibmFtZSI6ImFuc3dlciIsInR5cGUiOiJ1OCJ9XX0seyJuYW1lIjoiY3JlYXRlX2luZGVwZW5kZW50X3BhbmVsX3F1ZXN0aW9uIiwiZGlzY3JpbWluYXRvciI6WzIyNiwyMzEsMTc4LDE1MCw4MiwxNTgsMTEwLDE2M10sImFjY291bnRzIjpbeyJuYW1lIjoiY3JlYXRvciIsImRvY3MiOlsiVGhlIEludGVncmF0b3IncyBwcm9ncmFtLCBhIFBEQSBpdCBjb250cm9scywgb3IgYW55IG90aGVyIHNpZ25lci4iXSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJwYXllciIsIndyaXRhYmxlIjp0cnVlLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWUsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOlsxMTMsMTE3LDEwMSwxMTUsMTE2LDEwNSwxMTEsMTEwXX0seyJraW5kIjoiYWNjb3VudCIsInBhdGgiOiJjcmVhdG9yIn0seyJraW5kIjoiYXJnIiwicGF0aCI6ImlkIn1dfX0seyJuYW1lIjoiY29uZmlnIiwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJyb3V0ZV9zZXR0aW5ncyIsImRvY3MiOlsiVGhlIGFjY291bnQgb2YgdGhlIGluc3RydWN0aW9uJ3MgUm91dGUsIHdoaWNoIGhvbGRzIGl0cyBGZWUuIE9wYWwiLCJjcmVhdGVzIGVhY2ggYXQgdGhlIFBEQSBmb3IgaXRzIFJvdXRlLCBzbyB0aGUgaGFuZGxlciBvbmx5IGNoZWNrcyIsIndoaWNoIFJvdXRlIGl0IGlzIGZvci4iXX0seyJuYW1lIjoiZmVlX21pbnQifSx7Im5hbWUiOiJwYXllcl90b2tlbl9hY2NvdW50Iiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6InRyZWFzdXJ5Iiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6InRva2VuX3Byb2dyYW0ifSx7Im5hbWUiOiJzeXN0ZW1fcHJvZ3JhbSIsImFkZHJlc3MiOiIxMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMSJ9XSwiYXJncyI6W3sibmFtZSI6ImlkIiwidHlwZSI6InU2NCJ9LHsibmFtZSI6InF1ZXN0aW9uX2NvbmZpZyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUXVlc3Rpb25Db25maWcifX19LHsibmFtZSI6InBhbmVsX2NvbmZpZyIsInR5cGUiOnsib3B0aW9uIjp7ImRlZmluZWQiOnsibmFtZSI6IlBhbmVsQ29uZmlnIn19fX1dfSx7Im5hbWUiOiJjcmVhdGVfcmV2aWV3ZWRfcGFuZWxfcXVlc3Rpb24iLCJkaXNjcmltaW5hdG9yIjpbMTUwLDE0Nyw2Niw4MCw5NSwxOTUsMTc0LDE1Ml0sImFjY291bnRzIjpbeyJuYW1lIjoiY3JlYXRvciIsImRvY3MiOlsiVGhlIEludGVncmF0b3IncyBwcm9ncmFtLCBhIFBEQSBpdCBjb250cm9scywgb3IgYW55IG90aGVyIHNpZ25lci4iXSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJwYXllciIsIndyaXRhYmxlIjp0cnVlLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWUsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOlsxMTMsMTE3LDEwMSwxMTUsMTE2LDEwNSwxMTEsMTEwXX0seyJraW5kIjoiYWNjb3VudCIsInBhdGgiOiJjcmVhdG9yIn0seyJraW5kIjoiYXJnIiwicGF0aCI6ImlkIn1dfX0seyJuYW1lIjoiY29uZmlnIiwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJyb3V0ZV9zZXR0aW5ncyIsImRvY3MiOlsiVGhlIGFjY291bnQgb2YgdGhlIGluc3RydWN0aW9uJ3MgUm91dGUsIHdoaWNoIGhvbGRzIGl0cyBGZWUuIE9wYWwiLCJjcmVhdGVzIGVhY2ggYXQgdGhlIFBEQSBmb3IgaXRzIFJvdXRlLCBzbyB0aGUgaGFuZGxlciBvbmx5IGNoZWNrcyIsIndoaWNoIFJvdXRlIGl0IGlzIGZvci4iXX0seyJuYW1lIjoiZmVlX21pbnQifSx7Im5hbWUiOiJwYXllcl90b2tlbl9hY2NvdW50Iiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6InRyZWFzdXJ5Iiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6InRva2VuX3Byb2dyYW0ifSx7Im5hbWUiOiJzeXN0ZW1fcHJvZ3JhbSIsImFkZHJlc3MiOiIxMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMSJ9XSwiYXJncyI6W3sibmFtZSI6ImlkIiwidHlwZSI6InU2NCJ9LHsibmFtZSI6InF1ZXN0aW9uX2NvbmZpZyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUXVlc3Rpb25Db25maWcifX19LHsibmFtZSI6InBhbmVsX2NvbmZpZyIsInR5cGUiOnsib3B0aW9uIjp7ImRlZmluZWQiOnsibmFtZSI6IlBhbmVsQ29uZmlnIn19fX0seyJuYW1lIjoicmV2aWV3X2NvbmZpZyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUmV2aWV3Q29uZmlnIn19fV19LHsibmFtZSI6ImNyZWF0ZV90cnVzdGVkX2F0dGVzdGVyX3F1ZXN0aW9uIiwiZGlzY3JpbWluYXRvciI6WzY5LDI0MSwyMTUsMTQ3LDQ2LDIwMiwyNTAsMTEyXSwiYWNjb3VudHMiOlt7Im5hbWUiOiJjcmVhdG9yIiwiZG9jcyI6WyJUaGUgSW50ZWdyYXRvcidzIHByb2dyYW0sIGEgUERBIGl0IGNvbnRyb2xzLCBvciBhbnkgb3RoZXIgc2lnbmVyLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InBheWVyIiwid3JpdGFibGUiOnRydWUsInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZSwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6WzExMywxMTcsMTAxLDExNSwxMTYsMTA1LDExMSwxMTBdfSx7ImtpbmQiOiJhY2NvdW50IiwicGF0aCI6ImNyZWF0b3IifSx7ImtpbmQiOiJhcmciLCJwYXRoIjoiaWQifV19fSx7Im5hbWUiOiJjb25maWciLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbOTksMTExLDExMCwxMDIsMTA1LDEwM119XX19LHsibmFtZSI6InJvdXRlX3NldHRpbmdzIiwiZG9jcyI6WyJUaGUgYWNjb3VudCBvZiB0aGUgaW5zdHJ1Y3Rpb24ncyBSb3V0ZSwgd2hpY2ggaG9sZHMgaXRzIEZlZS4gT3BhbCIsImNyZWF0ZXMgZWFjaCBhdCB0aGUgUERBIGZvciBpdHMgUm91dGUsIHNvIHRoZSBoYW5kbGVyIG9ubHkgY2hlY2tzIiwid2hpY2ggUm91dGUgaXQgaXMgZm9yLiJdfSx7Im5hbWUiOiJmZWVfbWludCJ9LHsibmFtZSI6InBheWVyX3Rva2VuX2FjY291bnQiLCJ3cml0YWJsZSI6dHJ1ZX0seyJuYW1lIjoidHJlYXN1cnkiLCJ3cml0YWJsZSI6dHJ1ZX0seyJuYW1lIjoidG9rZW5fcHJvZ3JhbSJ9LHsibmFtZSI6InN5c3RlbV9wcm9ncmFtIiwiYWRkcmVzcyI6IjExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExIn1dLCJhcmdzIjpbeyJuYW1lIjoiaWQiLCJ0eXBlIjoidTY0In0seyJuYW1lIjoicXVlc3Rpb25fY29uZmlnIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJRdWVzdGlvbkNvbmZpZyJ9fX0seyJuYW1lIjoiYXR0ZXN0X2NvbmZpZyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQXR0ZXN0Q29uZmlnIn19fV19LHsibmFtZSI6ImZpbmFsaXplIiwiZGlzY3JpbWluYXRvciI6WzE3MSw2MSwyMTgsNTYsMTI3LDExNSwxMiwyMTddLCJhY2NvdW50cyI6W3sibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9XSwiYXJncyI6W119LHsibmFtZSI6ImluaXRpYWxpemVfY29uZmlnIiwiZGlzY3JpbWluYXRvciI6WzIwOCwxMjcsMjEsMSwxOTQsMTkwLDE5Niw3MF0sImFjY291bnRzIjpbeyJuYW1lIjoidXBncmFkZV9hdXRob3JpdHkiLCJ3cml0YWJsZSI6dHJ1ZSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJjb25maWciLCJ3cml0YWJsZSI6dHJ1ZSwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJwcm9ncmFtIiwiYWRkcmVzcyI6IjlpTWU4eXZFaWl4VFRjeHBKYUZXazVTQUxhUG9YZmVHMk10b1ZkNENXUWppIn0seyJuYW1lIjoicHJvZ3JhbV9kYXRhIn0seyJuYW1lIjoidHJlYXN1cnkifSx7Im5hbWUiOiJzeXN0ZW1fcHJvZ3JhbSIsImFkZHJlc3MiOiIxMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMSJ9XSwiYXJncyI6W3sibmFtZSI6InBhcmFtcyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQ29uZmlnUGFyYW1zIn19fV19LHsibmFtZSI6ImluaXRpYWxpemVfcm91dGVfc2V0dGluZ3MiLCJkaXNjcmltaW5hdG9yIjpbNTMsMjYsMTM2LDQxLDE0NiwyMDQsMTU2LDQ2XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJhZG1pbiIsIndyaXRhYmxlIjp0cnVlLCJzaWduZXIiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX0seyJuYW1lIjoicm91dGVfc2V0dGluZ3MiLCJ3cml0YWJsZSI6dHJ1ZX0seyJuYW1lIjoic3lzdGVtX3Byb2dyYW0iLCJhZGRyZXNzIjoiMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTEifV0sImFyZ3MiOlt7Im5hbWUiOiJyb3V0ZSIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUm91dGUifX19LHsibmFtZSI6InBhcmFtcyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUm91dGVQYXJhbXMifX19XX0seyJuYW1lIjoib25fcmVwb3J0IiwiZG9jcyI6WyJSZWNlaXZlcyBhIHJlcG9ydCBmcm9tIENoYWlubGluaydzIGZvcndhcmRlciwgd2hpY2ggY2FsbHMgaXQgYnkgQW5jaG9yJ3MiLCJkaXNjcmltaW5hdG9yIGZvciB0aGUgbmFtZSBgb25fcmVwb3J0YC4iXSwiZGlzY3JpbWluYXRvciI6WzIxNCwxNzMsMTgsMjIxLDE3MywxNDgsMTUxLDIwOF0sImFjY291bnRzIjpbeyJuYW1lIjoiZm9yd2FyZGVyX3N0YXRlIn0seyJuYW1lIjoiZm9yd2FyZGVyX2F1dGhvcml0eSIsImRvY3MiOlsiVGhlIGZvcndhcmRlcidzIGF1dGhvcml0eSBmb3IgT3BhbCwgYSBQREEgdGhhdCBvbmx5IHRoZSBmb3J3YXJkZXIgY2FuIiwic2lnbiBmb3IuIl0sInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX0seyJuYW1lIjoiY29uZmlnIiwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fV0sImFyZ3MiOlt7Im5hbWUiOiJtZXRhZGF0YSIsInR5cGUiOiJieXRlcyJ9LHsibmFtZSI6InJlcG9ydCIsInR5cGUiOiJieXRlcyJ9XX0seyJuYW1lIjoib3ZlcnJ1bGUiLCJkaXNjcmltaW5hdG9yIjpbNDUsMTEyLDIzNywxNTAsMjA5LDgzLDc2LDEyN10sImFjY291bnRzIjpbeyJuYW1lIjoicmV2aWV3ZXIiLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9XSwiYXJncyI6W3sibmFtZSI6Im91dGNvbWUiLCJ0eXBlIjoidTgifV19LHsibmFtZSI6InJlcXVlc3RfYXR0ZW1wdCIsImRpc2NyaW1pbmF0b3IiOls1MiwyMDEsNjUsMTkwLDE5OCwyMzgsOTMsMTE1XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOltdfSx7Im5hbWUiOiJ1cGRhdGVfY29uZmlnIiwiZGlzY3JpbWluYXRvciI6WzI5LDE1OCwyNTIsMTkxLDEwLDgzLDIxOSw5OV0sImFjY291bnRzIjpbeyJuYW1lIjoiYWRtaW4iLCJzaWduZXIiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsIndyaXRhYmxlIjp0cnVlLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbOTksMTExLDExMCwxMDIsMTA1LDEwM119XX19LHsibmFtZSI6InRyZWFzdXJ5In1dLCJhcmdzIjpbeyJuYW1lIjoicGFyYW1zIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJDb25maWdQYXJhbXMifX19XX0seyJuYW1lIjoidXBkYXRlX3JvdXRlX3NldHRpbmdzIiwiZGlzY3JpbWluYXRvciI6WzI2LDI1LDgyLDIwNSwxMzQsODYsNzYsMjM3XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJhZG1pbiIsInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoiY29uZmlnIiwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJyb3V0ZV9zZXR0aW5ncyIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOlt7Im5hbWUiOiJwYXJhbXMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlUGFyYW1zIn19fV19LHsibmFtZSI6InZldG8iLCJkaXNjcmltaW5hdG9yIjpbMTkwLDE1Miw2OSwyMjYsNjEsMTUwLDEwNywyMTVdLCJhY2NvdW50cyI6W3sibmFtZSI6InJldmlld2VyIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOltdfSx7Im5hbWUiOiJ2b2lkX2FmdGVyX2RlYWRsaW5lIiwiZGlzY3JpbWluYXRvciI6WzE5MywyMTYsMTYxLDQyLDIyLDIyOCwxNjAsMjU0XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOltdfV0sImFjY291bnRzIjpbeyJuYW1lIjoiQ29uZmlnIiwiZGlzY3JpbWluYXRvciI6WzE1NSwxMiwxNzAsMjI0LDMwLDI1MCwyMDQsMTMwXX0seyJuYW1lIjoiUXVlc3Rpb24iLCJkaXNjcmltaW5hdG9yIjpbMTExLDIyLDE1MCwyMjAsMTgxLDEyMiwxMTgsMTI3XX0seyJuYW1lIjoiUm91dGVTZXR0aW5ncyIsImRpc2NyaW1pbmF0b3IiOls2Nyw5MCwyNTEsOSwxODMsMTk2LDI0MCwyOF19XSwiZXZlbnRzIjpbeyJuYW1lIjoiQW5zd2VyUG9zdGVkIiwiZGlzY3JpbWluYXRvciI6WzI0MywxMyw4OSwxMjksODIsOTEsMjM5LDQxXX0seyJuYW1lIjoiQXR0ZW1wdFJlcXVlc3RlZCIsImRpc2NyaW1pbmF0b3IiOls3MCwyMDQsNSwxMDgsMTczLDE4MSwxODMsNjJdfSx7Im5hbWUiOiJGaW5hbGl6ZWQiLCJkaXNjcmltaW5hdG9yIjpbNCw3NywyNDIsODAsMjAsMTUyLDI0NywyNTJdfSx7Im5hbWUiOiJPdmVycnVsZWQiLCJkaXNjcmltaW5hdG9yIjpbMzksMTgzLDEzLDE1OSwxNTUsMjUwLDI2LDE3OV19LHsibmFtZSI6IlZldG9lZCIsImRpc2NyaW1pbmF0b3IiOls2OCwxMiwxNzQsNDgsMjI2LDEyNiw4Niw1Nl19XSwiZXJyb3JzIjpbeyJjb2RlIjo2MDAwLCJuYW1lIjoiTm90VXBncmFkZUF1dGhvcml0eSIsIm1zZyI6Ik9ubHkgdGhlIHByb2dyYW0ncyB1cGdyYWRlIGF1dGhvcml0eSBjYW4gaW5pdGlhbGl6ZSB0aGUgQ29uZmlnIn0seyJjb2RlIjo2MDAxLCJuYW1lIjoiTm90QWRtaW4iLCJtc2ciOiJPbmx5IHRoZSBBZG1pbiBjYW4gdXBkYXRlIHRoZSBDb25maWcgb3IgYSBSb3V0ZSdzIGFjY291bnQifSx7ImNvZGUiOjYwMDIsIm5hbWUiOiJPdmVyZmxvdyIsIm1zZyI6IkEgdGltZSwgZHVyYXRpb24gb3IgY291bnQgaXMgdG9vIGxhcmdlIn0seyJjb2RlIjo2MDAzLCJuYW1lIjoiQmVmb3JlQXNrVGltZSIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIEFzayB0aW1lIGhhc24ndCBjb21lIn0seyJjb2RlIjo2MDA0LCJuYW1lIjoiQXRPckFmdGVyRGVhZGxpbmUiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBEZWFkbGluZSBoYXMgYmVlbiByZWFjaGVkIn0seyJjb2RlIjo2MDA1LCJuYW1lIjoiUXVlc3Rpb25Ob3RQZW5kaW5nIiwibXNnIjoiVGhlIFF1ZXN0aW9uIGlzbid0IFBlbmRpbmcifSx7ImNvZGUiOjYwMDYsIm5hbWUiOiJBdHRlbXB0SW50ZXJ2YWxOb3RQYXNzZWQiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBBdHRlbXB0IGludGVydmFsIGhhc24ndCBwYXNzZWQgc2luY2UgaXRzIGxhc3QgY291bnRlZCBBdHRlbXB0In0seyJjb2RlIjo2MDA3LCJuYW1lIjoiUmVxdWVzdFN0aWxsT3BlbiIsIm1zZyI6IkFub3RoZXIgQXR0ZW1wdCByZXF1ZXN0IGlzIHN0aWxsIG9wZW4ifSx7ImNvZGUiOjYwMDgsIm5hbWUiOiJCZWZvcmVEZWFkbGluZSIsIm1zZyI6IkEgUXVlc3Rpb24gY2FuJ3QgYmUgdm9pZGVkIGJlZm9yZSBpdHMgRGVhZGxpbmUifSx7ImNvZGUiOjYwMDksIm5hbWUiOiJXcm9uZ0ZvcndhcmRlclN0YXRlIiwibXNnIjoiVGhlIHJlcG9ydCBkaWRuJ3QgY29tZSBmcm9tIHRoZSBmb3J3YXJkZXIgc3RhdGUgaW4gdGhlIENvbmZpZyJ9LHsiY29kZSI6NjAxMCwibmFtZSI6Ildyb25nRm9yd2FyZGVyQXV0aG9yaXR5IiwibXNnIjoiVGhlIHJlcG9ydCB3YXNuJ3Qgc2lnbmVkIGJ5IHRoZSBmb3J3YXJkZXIncyBhdXRob3JpdHkgZm9yIE9wYWwifSx7ImNvZGUiOjYwMTEsIm5hbWUiOiJJbnZhbGlkUmVwb3J0TWV0YWRhdGEiLCJtc2ciOiJUaGUgcmVwb3J0J3MgbWV0YWRhdGEgaXNuJ3QgdGhlIDY0IGJ5dGVzIENSRSBzZW5kcyJ9LHsiY29kZSI6NjAxMiwibmFtZSI6Ildyb25nV29ya2Zsb3dPd25lciIsIm1zZyI6IlRoZSByZXBvcnQgY2FtZSBmcm9tIGEgd29ya2Zsb3cgb3duZXIgdGhlIENvbmZpZyBkb2Vzbid0IHRydXN0In0seyJjb2RlIjo2MDEzLCJuYW1lIjoiV3JvbmdXb3JrZmxvd05hbWUiLCJtc2ciOiJUaGUgcmVwb3J0IGNhbWUgZnJvbSBhIHdvcmtmbG93IG5hbWUgdGhlIENvbmZpZyBkb2Vzbid0IHRydXN0In0seyJjb2RlIjo2MDE0LCJuYW1lIjoiSW52YWxpZFJlcG9ydFBheWxvYWQiLCJtc2ciOiJUaGUgcmVwb3J0J3MgcGF5bG9hZCBpc24ndCA1IGJ5dGVzOiBhIHJlcXVlc3QgbnVtYmVyLCB0aGVuIGFuIEFuc3dlciJ9LHsiY29kZSI6NjAxNSwibmFtZSI6IkludmFsaWRPdXRjb21lQ291bnQiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBPdXRjb21lIGNvdW50IGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAxNiwibmFtZSI6IkludmFsaWRTcGVjaWZpY2F0aW9uTGVuZ3RoIiwibXNnIjoiVGhlIFNwZWNpZmljYXRpb24ncyBieXRlIGxlbmd0aCBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMTcsIm5hbWUiOiJJbnZhbGlkRGVhZGxpbmUiLCJtc2ciOiJUaGUgRGVhZGxpbmUgaXMgb3V0IG9mIHJhbmdlIn0seyJjb2RlIjo2MDE4LCJuYW1lIjoiSW52YWxpZEF0dGVtcHRJbnRlcnZhbCIsIm1zZyI6IlRoZSBBdHRlbXB0IGludGVydmFsIGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAxOSwibmFtZSI6IkludmFsaWRNaW5pbXVtQ29uZmlkZW5jZSIsIm1zZyI6IlRoZSBtaW5pbXVtIGNvbmZpZGVuY2UgaXMgb3V0IG9mIHJhbmdlIn0seyJjb2RlIjo2MDIwLCJuYW1lIjoiSW52YWxpZFJldmlld1dpbmRvdyIsIm1zZyI6IlRoZSBSZXZpZXcgd2luZG93IGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAyMSwibmFtZSI6Ik5vUmV2aWV3U3RlcCIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIFJvdXRlIGhhcyBubyBSZXZpZXcgU3RlcCJ9LHsiY29kZSI6NjAyMiwibmFtZSI6Ik5vUGFuZWxTdGVwIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgUm91dGUgaGFzIG5vIFBhbmVsIFN0ZXAifSx7ImNvZGUiOjYwMjMsIm5hbWUiOiJOb3RSZXZpZXdlciIsIm1zZyI6Ik9ubHkgdGhlIFF1ZXN0aW9uJ3MgUmV2aWV3ZXIgY2FuIFZldG8gb3IgT3ZlcnJ1bGUgaXQifSx7ImNvZGUiOjYwMjQsIm5hbWUiOiJBbnN3ZXJGaW5hbCIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIEFuc3dlciBpcyBmaW5hbCJ9LHsiY29kZSI6NjAyNSwibmFtZSI6IlF1ZXN0aW9uTm90QW5zd2VyZWQiLCJtc2ciOiJUaGUgUXVlc3Rpb24gaXNuJ3QgQW5zd2VyZWQifSx7ImNvZGUiOjYwMjYsIm5hbWUiOiJPdmVycnVsZU5vdEFsbG93ZWQiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBSZXZpZXdlciBpc24ndCBhbGxvd2VkIHRvIE92ZXJydWxlIn0seyJjb2RlIjo2MDI3LCJuYW1lIjoiSW52YWxpZE91dGNvbWUiLCJtc2ciOiJUaGUgUXVlc3Rpb24gaGFzIG5vIE91dGNvbWUgYXQgdGhhdCBpbmRleCJ9LHsiY29kZSI6NjAyOCwibmFtZSI6IlJldmlld1dpbmRvd09wZW4iLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBSZXZpZXcgd2luZG93IGhhc24ndCBlbmRlZCJ9LHsiY29kZSI6NjAyOSwibmFtZSI6Ik5vQXR0ZXN0U3RlcCIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIFJvdXRlIGhhcyBubyBBdHRlc3QgU3RlcCJ9LHsiY29kZSI6NjAzMCwibmFtZSI6Ik5vdEF0dGVzdGVyIiwibXNnIjoiT25seSB0aGUgUXVlc3Rpb24ncyBBdHRlc3RlciBjYW4gcG9zdCBpdHMgQW5zd2VyIn0seyJjb2RlIjo2MDMxLCJuYW1lIjoiQXNrVGltZUluUGFzdCIsIm1zZyI6IlRoZSBBc2sgdGltZSBpcyBpbiB0aGUgcGFzdCJ9LHsiY29kZSI6NjAzMiwibmFtZSI6Ildyb25nUm91dGVTZXR0aW5ncyIsIm1zZyI6IlRoZSBSb3V0ZSBhY2NvdW50IGlzIGFub3RoZXIgUm91dGUncyJ9XSwidHlwZXMiOlt7Im5hbWUiOiJBbnN3ZXJQb3N0ZWQiLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJhbnN3ZXIiLCJkb2NzIjpbIkFuIE91dGNvbWUgaW5kZXgsIG9yIGBWT0lEX0FOU1dFUmAuIl0sInR5cGUiOiJ1OCJ9LHsibmFtZSI6ImRlY2lkZWRfYnkiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkRlY2lkZXIifX19XX19LHsibmFtZSI6IkF0dGVtcHRSZXF1ZXN0ZWQiLCJkb2NzIjpbIkVtaXR0ZWQgd2hlbiBhbnlvbmUgcmVxdWVzdHMgYW4gQXR0ZW1wdC4gVGhlIENSRSB3b3JrZmxvdydzIFNvbGFuYSBsb2ciLCJ0cmlnZ2VyIHN0YXJ0cyBvbmUgcnVuIGZvciBlYWNoLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJyZXF1ZXN0X251bWJlciIsInR5cGUiOiJ1MzIifV19fSx7Im5hbWUiOiJBdHRlbXB0cyIsImRvY3MiOlsiQSBRdWVzdGlvbidzIEF0dGVtcHRzIGFuZCBBdHRlbXB0IHJlcXVlc3RzLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJjb3VudGVkIiwidHlwZSI6InU4In0seyJuYW1lIjoicmVxdWVzdF9udW1iZXIiLCJkb2NzIjpbIlRoZSBudW1iZXIgb2YgdGhlIGxhdGVzdCBBdHRlbXB0IHJlcXVlc3QsIG9yIDAgYmVmb3JlIHRoZSBmaXJzdC4iXSwidHlwZSI6InUzMiJ9LHsibmFtZSI6InJlcXVlc3RlZF9hdCIsImRvY3MiOlsiV2hlbiB0aGUgb3BlbiBBdHRlbXB0IHJlcXVlc3Qgd2FzIG1hZGUsIG9yIGBOb25lYCBpZiBubyByZXF1ZXN0IGlzIG9wZW4uIl0sInR5cGUiOnsib3B0aW9uIjoiaTY0In19LHsibmFtZSI6Imxhc3RfY291bnRlZF9hdCIsInR5cGUiOnsib3B0aW9uIjoiaTY0In19XX19LHsibmFtZSI6IkF0dGVzdENvbmZpZyIsImRvY3MiOlsiVGhlIEF0dGVzdCBjb25maWd1cmF0aW9uIG9uIGEgUm91dGUgd2l0aCBhbiBBdHRlc3QgU3RlcC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiYXR0ZXN0ZXIiLCJkb2NzIjpbIlRoZSBhZGRyZXNzIHRoYXQgcG9zdHMgdGhlIEFuc3dlciwgc2lnbmluZyBkaXJlY3RseSBvciB0aHJvdWdoIGEgQ1BJLiIsIk9wYWwgY2hlY2tzIG5vdGhpbmcgYWJvdXQgaXRzIEFuc3dlciBidXQgdGhhdCBpdCBuYW1lcyBhbiBPdXRjb21lIG9yIiwiVm9pZDogY2hlY2tpbmcgdGhlIFNwZWNpZmljYXRpb24ncyBydWxlcyBpcyB1cCB0byB0aGUgQXR0ZXN0ZXIuIl0sInR5cGUiOiJwdWJrZXkifV19fSx7Im5hbWUiOiJDb25maWciLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJwYXJhbXMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkNvbmZpZ1BhcmFtcyJ9fX0seyJuYW1lIjoiYnVtcCIsInR5cGUiOiJ1OCJ9XX19LHsibmFtZSI6IkNvbmZpZ1BhcmFtcyIsInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImFkbWluIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6ImZlZV9taW50IiwiZG9jcyI6WyJUaGUgbWludCBvZiBldmVyeSBSb3V0ZSdzIEZlZS4iXSwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6InRyZWFzdXJ5IiwiZG9jcyI6WyJUb2tlbiBhY2NvdW50IG9mIGBmZWVfbWludGAgdGhhdCByZWNlaXZlcyBGZWVzLiJdLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiZm9yd2FyZGVyX3Byb2dyYW0iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiZm9yd2FyZGVyX3N0YXRlIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6IndvcmtmbG93X293bmVyIiwidHlwZSI6eyJhcnJheSI6WyJ1OCIsMjBdfX0seyJuYW1lIjoid29ya2Zsb3dfbmFtZSIsInR5cGUiOnsiYXJyYXkiOlsidTgiLDEwXX19XX19LHsibmFtZSI6IkRlY2lkZXIiLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJQYW5lbCJ9LHsibmFtZSI6IlJldmlld2VyIn0seyJuYW1lIjoiQXR0ZW1wdHNFeGNlZWRlZCJ9LHsibmFtZSI6IkRlYWRsaW5lRXhjZWVkZWQifSx7Im5hbWUiOiJBdHRlc3RlciJ9LHsibmFtZSI6IlJlcXVlc3RzRXhjZWVkZWQifV19fSx7Im5hbWUiOiJGaW5hbGl6ZWQiLCJkb2NzIjpbIkVtaXR0ZWQgd2hlbiBhbnlvbmUgcmVjb3JkcyBhbiBBbnN3ZXJlZCBRdWVzdGlvbiBhcyBSZXNvbHZlZCBhZnRlciBpdHMiLCJSZXZpZXcgd2luZG93IGhhcyBlbmRlZC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In1dfX0seyJuYW1lIjoiT3ZlcnJ1bGVkIiwiZG9jcyI6WyJFbWl0dGVkIHdoZW4gdGhlIFJldmlld2VyIE92ZXJydWxlcyBhIFF1ZXN0aW9uLCB3aG9zZSBBbnN3ZXIgaXMgdGhlbiB0aGUiLCJPdXRjb21lIGF0IGluZGV4IGBvdXRjb21lYC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoib3V0Y29tZSIsInR5cGUiOiJ1OCJ9XX19LHsibmFtZSI6IlBhbmVsQ29uZmlnIiwiZG9jcyI6WyJUaGUgUGFuZWwgY29uZmlndXJhdGlvbiBvbiBhIFJvdXRlIHdpdGggYSBQYW5lbCBTdGVwLiBBbiBJbnRlZ3JhdG9yIHRoYXQiLCJnaXZlcyBub25lIGdldHMgYERFRkFVTFRfQVRURU1QVF9JTlRFUlZBTGAgYW5kIGBERUZBVUxUX01JTklNVU1fQ09ORklERU5DRWAuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImF0dGVtcHRfaW50ZXJ2YWwiLCJkb2NzIjpbIlNlY29uZHMgYmV0d2VlbiBjb3VudGVkIEF0dGVtcHRzLCBmcm9tIGBNSU5fQVRURU1QVF9JTlRFUlZBTGAgdG8iLCJgTUFYX0FUVEVNUFRfSU5URVJWQUxgLiJdLCJ0eXBlIjoidTY0In0seyJuYW1lIjoibWluaW11bV9jb25maWRlbmNlIiwiZG9jcyI6WyJXaG9sZSBwZXJjZW50LCBmcm9tIGBNSU5fTUlOSU1VTV9DT05GSURFTkNFYCB0byBgTUFYX01JTklNVU1fQ09ORklERU5DRWAuIl0sInR5cGUiOiJ1OCJ9XX19LHsibmFtZSI6IlF1ZXN0aW9uIiwiZG9jcyI6WyJBIFF1ZXN0aW9uLCBhdCB0aGUgUERBIHdpdGggc2VlZHMgYHF1ZXN0aW9uYCwgaXRzIGNyZWF0b3IgYW5kIHRoZSBjcmVhdG9yJ3MiLCI2NC1iaXQgSUQuIFRoZSBjcmVhdG9yLCB0aGUgc3RhdGUgYW5kIHRoZSBSb3V0ZSBjb21lIGZpcnN0LCBhdCBmaXhlZCIsIm9mZnNldHMsIHNvIGluZGV4ZXJzIGNhbiBmaWx0ZXIgb24gdGhlbS4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiY3JlYXRvciIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJzdGF0ZSIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUXVlc3Rpb25TdGF0ZSJ9fX0seyJuYW1lIjoicm91dGUiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlIn19fSx7Im5hbWUiOiJpZCIsInR5cGUiOiJ1NjQifSx7Im5hbWUiOiJzcGVjaWZpY2F0aW9uIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJTcGVjaWZpY2F0aW9uIn19fSx7Im5hbWUiOiJvdXRjb21lX2NvdW50IiwidHlwZSI6InU4In0seyJuYW1lIjoiYXNrX3RpbWUiLCJ0eXBlIjoiaTY0In0seyJuYW1lIjoiZGVhZGxpbmUiLCJ0eXBlIjoiaTY0In0seyJuYW1lIjoicGFuZWxfY29uZmlnIiwiZG9jcyI6WyJgU29tZWAgaWYgdGhlIFJvdXRlIGhhcyBhIFBhbmVsIFN0ZXAuIl0sInR5cGUiOnsib3B0aW9uIjp7ImRlZmluZWQiOnsibmFtZSI6IlBhbmVsQ29uZmlnIn19fX0seyJuYW1lIjoicmV2aWV3X2NvbmZpZyIsImRvY3MiOlsiYFNvbWVgIGlmIHRoZSBSb3V0ZSBoYXMgYSBSZXZpZXcgU3RlcC4iXSwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiUmV2aWV3Q29uZmlnIn19fX0seyJuYW1lIjoiYXR0ZXN0X2NvbmZpZyIsImRvY3MiOlsiYFNvbWVgIGlmIHRoZSBSb3V0ZSBoYXMgYW4gQXR0ZXN0IFN0ZXAuIl0sInR5cGUiOnsib3B0aW9uIjp7ImRlZmluZWQiOnsibmFtZSI6IkF0dGVzdENvbmZpZyJ9fX19LHsibmFtZSI6ImF0dGVtcHRzIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJBdHRlbXB0cyJ9fX0seyJuYW1lIjoiYW5zd2VyIiwiZG9jcyI6WyJUaGUgT3V0Y29tZSBpbmRleCB0aGUgQW5zd2VyIG5hbWVzLCBvciBgVk9JRF9BTlNXRVJgIGlmIGl0IGlzIFZvaWQuIiwiYE5vbmVgIHdoaWxlIFBlbmRpbmcuIl0sInR5cGUiOnsib3B0aW9uIjoidTgifX0seyJuYW1lIjoiZGVjaWRlZF9ieSIsInR5cGUiOnsib3B0aW9uIjp7ImRlZmluZWQiOnsibmFtZSI6IkRlY2lkZXIifX19fSx7Im5hbWUiOiJwb3N0ZWRfYXQiLCJ0eXBlIjp7Im9wdGlvbiI6Imk2NCJ9fSx7Im5hbWUiOiJmaW5hbF9hdCIsImRvY3MiOlsiV2hlbiB0aGUgQW5zd2VyIGJlY29tZXMgZmluYWwsIHNvIHRoZSBJbnRlZ3JhdG9yIGNhbiBzZXR0bGUgb25jZSIsImBmaW5hbF9hdCA8PSBub3dgLiBgTm9uZWAgd2hpbGUgUGVuZGluZy4iXSwidHlwZSI6eyJvcHRpb24iOiJpNjQifX0seyJuYW1lIjoiYnVtcCIsInR5cGUiOiJ1OCJ9XX19LHsibmFtZSI6IlF1ZXN0aW9uQ29uZmlnIiwiZG9jcyI6WyJXaGF0IGFuIEludGVncmF0b3IgY2hvb3NlcyBmb3IgYSBRdWVzdGlvbiBvbiBldmVyeSBSb3V0ZS4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoic3BlY2lmaWNhdGlvbiIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiU3BlY2lmaWNhdGlvbiJ9fX0seyJuYW1lIjoib3V0Y29tZV9jb3VudCIsInR5cGUiOiJ1OCJ9LHsibmFtZSI6ImFza190aW1lIiwidHlwZSI6Imk2NCJ9LHsibmFtZSI6ImRlYWRsaW5lIiwiZG9jcyI6WyJEZWZhdWx0cyB0byA3IGRheXMgYWZ0ZXIgdGhlIEFzayB0aW1lLiJdLCJ0eXBlIjp7Im9wdGlvbiI6Imk2NCJ9fV19fSx7Im5hbWUiOiJRdWVzdGlvblN0YXRlIiwidHlwZSI6eyJraW5kIjoiZW51bSIsInZhcmlhbnRzIjpbeyJuYW1lIjoiUGVuZGluZyJ9LHsibmFtZSI6IkFuc3dlcmVkIn0seyJuYW1lIjoiUmVzb2x2ZWQifV19fSx7Im5hbWUiOiJSZXZpZXdDb25maWciLCJkb2NzIjpbIlRoZSBSZXZpZXcgY29uZmlndXJhdGlvbiBvbiBhIFJvdXRlIHdpdGggYSBSZXZpZXcgU3RlcC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicmV2aWV3ZXIiLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoicmV2aWV3ZXJfY2FuX292ZXJydWxlIiwidHlwZSI6ImJvb2wifSx7Im5hbWUiOiJyZXZpZXdfd2luZG93IiwiZG9jcyI6WyJTZWNvbmRzIGFmdGVyIHRoZSBBbnN3ZXIgaXMgcG9zdGVkIGR1cmluZyB3aGljaCB0aGUgUmV2aWV3ZXIgY2FuIGFjdCwiLCJmcm9tIGBNSU5fUkVWSUVXX1dJTkRPV2AgdG8gYE1BWF9SRVZJRVdfV0lORE9XYC4iXSwidHlwZSI6InU2NCJ9XX19LHsibmFtZSI6IlJvdXRlIiwiZG9jcyI6WyJIb3cgYSBRdWVzdGlvbiBnZXRzIGl0cyBBbnN3ZXIuIFRoZSBJbnRlZ3JhdG9yIHBpY2tzIGl0IGJ5IGNhbGxpbmcgdGhhdCIsIlJvdXRlJ3MgY3JlYXRpb24gaW5zdHJ1Y3Rpb24sIGFuZCBpdCBuZXZlciBjaGFuZ2VzLiJdLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJJbmRlcGVuZGVudFBhbmVsIn0seyJuYW1lIjoiUmV2aWV3ZWRQYW5lbCJ9LHsibmFtZSI6IlRydXN0ZWRBdHRlc3RlciJ9XX19LHsibmFtZSI6IlJvdXRlUGFyYW1zIiwiZG9jcyI6WyJUaGUgc2V0dGluZ3MgdGhhdCBhcHBseSB0byBldmVyeSBRdWVzdGlvbiBvbiBhIFJvdXRlLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJmZWUiLCJkb2NzIjpbIldoYXQgY3JlYXRpbmcgYSBRdWVzdGlvbiBvbiB0aGUgUm91dGUgY29zdHMsIGluIHRoZSBGZWUgbWludCdzIG1pbm9yIiwidW5pdHMuIl0sInR5cGUiOiJ1NjQifV19fSx7Im5hbWUiOiJSb3V0ZVNldHRpbmdzIiwiZG9jcyI6WyJBIFJvdXRlJ3MgYWNjb3VudCwgYXQgdGhlIFBEQSB3aXRoIHNlZWRzIGByb3V0ZWAgYW5kIHRoZSBSb3V0ZSdzIGJ5dGUuIFRoZSIsIkFkbWluIGNyZWF0ZXMgb25lIGZvciBlYWNoIFJvdXRlLCBhbmQgY3JlYXRpb24gb24gYSBSb3V0ZSBpcyByZWZ1c2VkIHVudGlsIiwiaXRzIGFjY291bnQgZXhpc3RzLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJyb3V0ZSIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUm91dGUifX19LHsibmFtZSI6InBhcmFtcyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUm91dGVQYXJhbXMifX19LHsibmFtZSI6ImJ1bXAiLCJ0eXBlIjoidTgifV19fSx7Im5hbWUiOiJTcGVjaWZpY2F0aW9uIiwiZG9jcyI6WyJUaGUgUXVlc3Rpb24ncyBTcGVjaWZpY2F0aW9uIGZpbGUgb24gQXJ3ZWF2ZS4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiYXJ3ZWF2ZV90cmFuc2FjdGlvbl9pZCIsImRvY3MiOlsiVGhlIDMyIGJ5dGVzIGJlaGluZCB0aGUgNDMtY2hhcmFjdGVyIGJhc2U2NHVybCBBcndlYXZlIHRyYW5zYWN0aW9uIElELiJdLCJ0eXBlIjp7ImFycmF5IjpbInU4IiwzMl19fSx7Im5hbWUiOiJsZW5ndGgiLCJkb2NzIjpbIkJ5dGUgbGVuZ3RoLiJdLCJ0eXBlIjoidTMyIn0seyJuYW1lIjoic2hhMjU2IiwidHlwZSI6eyJhcnJheSI6WyJ1OCIsMzJdfX1dfX0seyJuYW1lIjoiVmV0b2VkIiwiZG9jcyI6WyJFbWl0dGVkIHdoZW4gdGhlIFJldmlld2VyIFZldG9lcyBhIFF1ZXN0aW9uLCB3aG9zZSBBbnN3ZXIgaXMgdGhlbiBWb2lkLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifV19fV0sImNvbnN0YW50cyI6W3sibmFtZSI6IkNPTkZJR19TRUVEIiwidHlwZSI6ImJ5dGVzIiwidmFsdWUiOiJbOTksIDExMSwgMTEwLCAxMDIsIDEwNSwgMTAzXSJ9LHsibmFtZSI6IkRFRkFVTFRfQVRURU1QVF9JTlRFUlZBTCIsImRvY3MiOlsiVGhlIEF0dGVtcHQgaW50ZXJ2YWwgb2YgYSBRdWVzdGlvbiBjcmVhdGVkIHdpdGhvdXQgUGFuZWwgY29uZmlndXJhdGlvbi4iXSwidHlwZSI6InU2NCIsInZhbHVlIjoiNDMyMDAifSx7Im5hbWUiOiJERUZBVUxUX01JTklNVU1fQ09ORklERU5DRSIsImRvY3MiOlsiVGhlIG1pbmltdW0gY29uZmlkZW5jZSBvZiBhIFF1ZXN0aW9uIGNyZWF0ZWQgd2l0aG91dCBQYW5lbCBjb25maWd1cmF0aW9uLiJdLCJ0eXBlIjoidTgiLCJ2YWx1ZSI6IjY3In0seyJuYW1lIjoiRk9SV0FSREVSX0FVVEhPUklUWV9TRUVEIiwiZG9jcyI6WyJUaGUgZmlyc3Qgc2VlZCBvZiB0aGUgZm9yd2FyZGVyJ3MgYXV0aG9yaXR5IGZvciBPcGFsLCBhIFBEQSBvZiBDaGFpbmxpbmsncyIsImZvcndhcmRlciBwcm9ncmFtLiJdLCJ0eXBlIjoiYnl0ZXMiLCJ2YWx1ZSI6IlsxMDIsIDExMSwgMTE0LCAxMTksIDk3LCAxMTQsIDEwMCwgMTAxLCAxMTRdIn0seyJuYW1lIjoiTUFYX0FUVEVNUFRfSU5URVJWQUwiLCJ0eXBlIjoidTY0IiwidmFsdWUiOiI4NjQwMDAifSx7Im5hbWUiOiJNQVhfQVRURU1QVF9SRVFVRVNUUyIsImRvY3MiOlsiQXR0ZW1wdCByZXF1ZXN0cyBhIFF1ZXN0aW9uIGdldHMsIHJlbmV3YWxzIGluY2x1ZGVkLiBUaGUgcmVxdWVzdCBhZnRlciB0aGUiLCJsYXN0IGdpdmVzIHRoZSBRdWVzdGlvbiBhIFZvaWQgQW5zd2VyIGRlY2lkZWQgYnkgYFJlcXVlc3RzRXhjZWVkZWRgLiJdLCJ0eXBlIjoidTMyIiwidmFsdWUiOiIxMCJ9LHsibmFtZSI6Ik1BWF9DT1VOVEVEX0FUVEVNUFRTIiwiZG9jcyI6WyJDb3VudGVkIEF0dGVtcHRzIGEgUXVlc3Rpb24gZ2V0cyBiZWZvcmUgaXRzIEFuc3dlciBpcyBWb2lkLiJdLCJ0eXBlIjoidTgiLCJ2YWx1ZSI6IjMifSx7Im5hbWUiOiJNQVhfREVBRExJTkVfQUZURVJfQVNLX1RJTUUiLCJkb2NzIjpbIlRoZSBtb3N0IHNlY29uZHMgZnJvbSB0aGUgQXNrIHRpbWUgdG8gdGhlIERlYWRsaW5lLiJdLCJ0eXBlIjoiaTY0IiwidmFsdWUiOiIzMTUzNjAwMDAwIn0seyJuYW1lIjoiTUFYX01JTklNVU1fQ09ORklERU5DRSIsImRvY3MiOlsiV2hvbGUgcGVyY2VudC4iXSwidHlwZSI6InU4IiwidmFsdWUiOiIxMDAifSx7Im5hbWUiOiJNQVhfT1VUQ09NRV9DT1VOVCIsInR5cGUiOiJ1OCIsInZhbHVlIjoiMzIifSx7Im5hbWUiOiJNQVhfUkVWSUVXX1dJTkRPVyIsInR5cGUiOiJ1NjQiLCJ2YWx1ZSI6Ijg2NDAwMCJ9LHsibmFtZSI6Ik1BWF9TUEVDSUZJQ0FUSU9OX0xFTkdUSCIsImRvY3MiOlsiQnl0ZSBsZW5ndGggb2YgdGhlIGxvbmdlc3QgU3BlY2lmaWNhdGlvbiBmaWxlLiBUaGUgd29ya2Zsb3cgcHV0cyB0aGUgZmlsZSdzIiwidGV4dCBpbiBvbmUgUGFyYWxsZWwgRGVjaXNpb25zIHF1ZXN0aW9uLCB3aGljaCBQYXJhbGxlbCdzIGRvY3MgY2FwIGF0IDUsMDAwIiwiY2hhcmFjdGVycyAoaHR0cHM6Ly9kb2NzLnBhcmFsbGVsLmFpL2RlY2lzaW9ucy9xdWVzdGlvbi10eXBlcykuIl0sInR5cGUiOiJ1MzIiLCJ2YWx1ZSI6IjUwMDAifSx7Im5hbWUiOiJNSU5fQVRURU1QVF9JTlRFUlZBTCIsImRvY3MiOlsiVGhlIHNob3J0ZXN0IEF0dGVtcHQgaW50ZXJ2YWw6IHdpdGggaXQsIHRoZSBuZXh0IEF0dGVtcHQgY2FuIGJlIHJlcXVlc3RlZCIsImFzIHNvb24gYXMgb25lIGlzIGNvdW50ZWQuIl0sInR5cGUiOiJ1NjQiLCJ2YWx1ZSI6IjAifSx7Im5hbWUiOiJNSU5fREVBRExJTkVfQUZURVJfQVNLX1RJTUUiLCJkb2NzIjpbIlRoZSBmZXdlc3Qgc2Vjb25kcyBmcm9tIHRoZSBBc2sgdGltZSB0byB0aGUgRGVhZGxpbmUuIl0sInR5cGUiOiJpNjQiLCJ2YWx1ZSI6IjEifSx7Im5hbWUiOiJNSU5fTUlOSU1VTV9DT05GSURFTkNFIiwiZG9jcyI6WyJXaG9sZSBwZXJjZW50LiJdLCJ0eXBlIjoidTgiLCJ2YWx1ZSI6IjUxIn0seyJuYW1lIjoiTUlOX09VVENPTUVfQ09VTlQiLCJ0eXBlIjoidTgiLCJ2YWx1ZSI6IjIifSx7Im5hbWUiOiJNSU5fUkVWSUVXX1dJTkRPVyIsImRvY3MiOlsiVGhlIHNob3J0ZXN0IFJldmlldyB3aW5kb3c6IHdpdGggaXQsIGFuIEFuc3dlciBpcyBmaW5hbCB3aGVuIGl0IGlzIHBvc3RlZCwiLCJzbyB0aGUgUmV2aWV3ZXIgY2FuIG9ubHkgVmV0byB3aGlsZSB0aGUgUXVlc3Rpb24gaXMgUGVuZGluZy4iXSwidHlwZSI6InU2NCIsInZhbHVlIjoiMCJ9LHsibmFtZSI6Ik1JTl9TUEVDSUZJQ0FUSU9OX0xFTkdUSCIsImRvY3MiOlsiQnl0ZSBsZW5ndGggb2YgdGhlIHNob3J0ZXN0IFNwZWNpZmljYXRpb24gZmlsZS4iXSwidHlwZSI6InUzMiIsInZhbHVlIjoiMSJ9LHsibmFtZSI6IlFVRVNUSU9OX1NFRUQiLCJ0eXBlIjoiYnl0ZXMiLCJ2YWx1ZSI6IlsxMTMsIDExNywgMTAxLCAxMTUsIDExNiwgMTA1LCAxMTEsIDExMF0ifSx7Im5hbWUiOiJSRU5FV0FMX0RFTEFZIiwiZG9jcyI6WyJTZWNvbmRzIGFuIEF0dGVtcHQgcmVxdWVzdCBzdGF5cyBvcGVuIHdpdGhvdXQgYSByZXBvcnQuIEFmdGVyIHRoYXQsIGFueW9uZSIsImNhbiByZW5ldyBpdCB3aXRoIGEgbmV3IHJlcXVlc3QgbnVtYmVyLCB3aGljaCBjb3VudHMgbm8gQXR0ZW1wdC4gQSByZXF1ZXN0IiwiZ29lcyB3aXRob3V0IGEgcmVwb3J0IHdoZW4gaXRzIHJ1biBzdG9wcyBiZWZvcmUgcmVwb3J0aW5nLiJdLCJ0eXBlIjoiaTY0IiwidmFsdWUiOiI2MCJ9LHsibmFtZSI6IlJPVVRFX1NFRUQiLCJkb2NzIjpbIlRoZSBmaXJzdCBzZWVkIG9mIGEgUm91dGUncyBhY2NvdW50LiBUaGUgc2Vjb25kIGlzIHRoZSBSb3V0ZSdzIGJ5dGUuIl0sInR5cGUiOiJieXRlcyIsInZhbHVlIjoiWzExNCwgMTExLCAxMTcsIDExNiwgMTAxXSJ9LHsibmFtZSI6IlZPSURfQU5TV0VSIiwiZG9jcyI6WyJUaGUgQW5zd2VyIGEgVm9pZCBRdWVzdGlvbiBzdG9yZXMgaW4gcGxhY2Ugb2YgYW4gT3V0Y29tZSBpbmRleC4gQSBRdWVzdGlvbiIsImhhcyBhdCBtb3N0IGBNQVhfT1VUQ09NRV9DT1VOVGAgT3V0Y29tZXMsIHNvIG5vIGluZGV4IHJlYWNoZXMgaXQuIl0sInR5cGUiOiJ1OCIsInZhbHVlIjoiMjU1In1dfQ=='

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
  RequestsExceeded = 5,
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
  ['attempts', attemptsCodec],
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
