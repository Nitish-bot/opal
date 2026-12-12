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

export const OPAL_IDL = {"address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji","metadata":{"name":"opal","version":"0.1.0","spec":"0.1.0","description":"Opal answers Questions for markets on Solana"},"instructions":[{"name":"attest","discriminator":[83,148,120,119,144,139,117,160],"accounts":[{"name":"attester","docs":["The Question's Attester, which may sign through a CPI."],"signer":true},{"name":"question","writable":true}],"args":[{"name":"answer","type":{"defined":{"name":"Answer"}}}]},{"name":"create_question","discriminator":[222,74,49,30,160,220,179,27],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","docs":["The account of the Question's Route, which holds its Fee. Opal creates","each at the PDA for its Route, so the handler only checks which Route","it is for."]},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program","address":"TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"question_config","type":{"defined":{"name":"QuestionConfig"}}},{"name":"route","type":{"defined":{"name":"RouteConfig"}}}]},{"name":"finalize","discriminator":[171,61,218,56,127,115,12,217],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"initialize_config","discriminator":[208,127,21,1,194,190,196,70],"accounts":[{"name":"upgrade_authority","writable":true,"signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"program","address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji"},{"name":"program_data"},{"name":"treasury"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}}]},{"name":"initialize_route_settings","discriminator":[53,26,136,41,146,204,156,46],"accounts":[{"name":"admin","writable":true,"signer":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","writable":true},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"route","type":{"defined":{"name":"Route"}}},{"name":"params","type":{"defined":{"name":"RouteParams"}}}]},{"name":"on_report","docs":["Receives a report from Chainlink's forwarder, which calls it by Anchor's","discriminator for the name `on_report`."],"discriminator":[214,173,18,221,173,148,151,208],"accounts":[{"name":"forwarder_state"},{"name":"forwarder_authority","docs":["The forwarder's authority for Opal, a PDA that only the forwarder can","sign for."],"signer":true},{"name":"question","writable":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}}],"args":[{"name":"metadata","type":"bytes"},{"name":"report","type":"bytes"}]},{"name":"overrule","discriminator":[45,112,237,150,209,83,76,127],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[{"name":"outcome","type":"u8"}]},{"name":"request_attempt","discriminator":[52,201,65,190,198,238,93,115],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"update_config","discriminator":[29,158,252,191,10,83,219,99],"accounts":[{"name":"admin","signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"treasury"}],"args":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}}]},{"name":"update_route_settings","discriminator":[26,25,82,205,134,86,76,237],"accounts":[{"name":"admin","signer":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","writable":true}],"args":[{"name":"params","type":{"defined":{"name":"RouteParams"}}}]},{"name":"veto","discriminator":[190,152,69,226,61,150,107,215],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[]},{"name":"void_after_deadline","discriminator":[193,216,161,42,22,228,160,254],"accounts":[{"name":"question","writable":true}],"args":[]}],"accounts":[{"name":"Config","discriminator":[155,12,170,224,30,250,204,130]},{"name":"Question","discriminator":[111,22,150,220,181,122,118,127]},{"name":"RouteSettings","discriminator":[67,90,251,9,183,196,240,28]}],"events":[{"name":"AnswerPosted","discriminator":[243,13,89,129,82,91,239,41]},{"name":"AttemptRequested","discriminator":[70,204,5,108,173,181,183,62]},{"name":"Finalized","discriminator":[4,77,242,80,20,152,247,252]},{"name":"Overruled","discriminator":[39,183,13,159,155,250,26,179]},{"name":"ReportAccepted","discriminator":[145,20,109,239,250,220,112,36]},{"name":"Vetoed","discriminator":[68,12,174,48,226,126,86,56]}],"errors":[{"code":6000,"name":"NotUpgradeAuthority","msg":"Only the program's upgrade authority can initialize the Config"},{"code":6001,"name":"NotAdmin","msg":"Only the Admin can update the Config or a Route's account"},{"code":6002,"name":"Overflow","msg":"A time, duration or count is too large"},{"code":6003,"name":"BeforeAskTime","msg":"The Question's Ask time hasn't come"},{"code":6004,"name":"AtOrAfterDeadline","msg":"The Question's Deadline has been reached"},{"code":6005,"name":"QuestionNotPending","msg":"The Question isn't Pending"},{"code":6006,"name":"AttemptIntervalNotPassed","msg":"The Question's Attempt interval hasn't passed since its last counted Attempt"},{"code":6007,"name":"RequestStillOpen","msg":"Another Attempt request is still open"},{"code":6008,"name":"BeforeDeadline","msg":"A Question can't be voided before its Deadline"},{"code":6009,"name":"WrongForwarderState","msg":"The report didn't come from the forwarder state in the Config"},{"code":6010,"name":"WrongForwarderAuthority","msg":"The report wasn't signed by the forwarder's authority for Opal"},{"code":6011,"name":"InvalidReportMetadata","msg":"The report's metadata isn't the 64 bytes CRE sends"},{"code":6012,"name":"WrongWorkflowOwner","msg":"The report came from a workflow owner the Config doesn't trust"},{"code":6013,"name":"WrongWorkflowName","msg":"The report came from a workflow name the Config doesn't trust"},{"code":6014,"name":"InvalidReport","msg":"The report isn't a Report: an Attempt result or an Uncounted run"},{"code":6015,"name":"InvalidOutcomeCount","msg":"The Question's Outcome count is out of range"},{"code":6016,"name":"InvalidSpecificationLength","msg":"The Specification's byte length is out of range"},{"code":6017,"name":"InvalidDeadline","msg":"The Deadline is out of range"},{"code":6018,"name":"InvalidAttemptInterval","msg":"The Attempt interval is out of range"},{"code":6019,"name":"InvalidMinimumConfidence","msg":"The minimum confidence is out of range"},{"code":6020,"name":"InvalidReviewWindow","msg":"The Review window is out of range"},{"code":6021,"name":"NoReviewStep","msg":"The Question's Route has no Review Step"},{"code":6022,"name":"NoPanelStep","msg":"The Question's Route has no Panel Step"},{"code":6023,"name":"NotReviewer","msg":"Only the Question's Reviewer can Veto or Overrule it"},{"code":6024,"name":"AnswerFinal","msg":"The Question's Answer is final"},{"code":6025,"name":"QuestionNotAnswered","msg":"The Question isn't Answered"},{"code":6026,"name":"OverruleNotAllowed","msg":"The Question's Reviewer isn't allowed to Overrule"},{"code":6027,"name":"InvalidOutcome","msg":"The Question has no Outcome at that index"},{"code":6028,"name":"ReviewWindowOpen","msg":"The Question's Review window hasn't ended"},{"code":6029,"name":"NoAttestStep","msg":"The Question's Route has no Attest Step"},{"code":6030,"name":"NotAttester","msg":"Only the Question's Attester can post its Answer"},{"code":6031,"name":"AskTimeInPast","msg":"The Ask time is in the past"},{"code":6032,"name":"WrongRouteSettings","msg":"The Route account is another Route's"}],"types":[{"name":"Answer","docs":["A Question's Answer: one of its Outcomes, or Void."],"type":{"kind":"enum","variants":[{"name":"Outcome","fields":["u8"]},{"name":"Void"}]}},{"name":"AnswerPosted","type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"answer","type":{"defined":{"name":"Answer"}}},{"name":"decided_by","type":{"defined":{"name":"Decider"}}}]}},{"name":"AttemptRequested","docs":["Emitted when anyone requests an Attempt. The CRE workflow's Solana log","trigger starts one run for each."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"request_number","type":"u32"}]}},{"name":"Attempts","docs":["A Question's Attempts and Attempt requests."],"type":{"kind":"struct","fields":[{"name":"counted","type":"u8"},{"name":"request_number","docs":["The number of the latest Attempt request, or 0 before the first."],"type":"u32"},{"name":"requested_at","docs":["When the open Attempt request was made, or `None` if no request is open."],"type":{"option":"i64"}},{"name":"last_counted_at","type":{"option":"i64"}}]}},{"name":"AttestConfig","docs":["The Attest configuration on a Route with an Attest Step."],"type":{"kind":"struct","fields":[{"name":"attester","docs":["The address that posts the Answer, signing directly or through a CPI.","Opal checks nothing about its Answer but that it names an Outcome or","Void: checking the Specification's rules is up to the Attester."],"type":"pubkey"}]}},{"name":"Config","type":{"kind":"struct","fields":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}},{"name":"bump","type":"u8"}]}},{"name":"ConfigParams","type":{"kind":"struct","fields":[{"name":"admin","type":"pubkey"},{"name":"fee_mint","docs":["The mint of every Route's Fee."],"type":"pubkey"},{"name":"treasury","docs":["Token account of `fee_mint` that receives Fees."],"type":"pubkey"},{"name":"forwarder_program","type":"pubkey"},{"name":"forwarder_state","type":"pubkey"},{"name":"workflow_owner","type":{"array":["u8",20]}},{"name":"workflow_name","type":{"array":["u8",10]}}]}},{"name":"Decider","type":{"kind":"enum","variants":[{"name":"Panel"},{"name":"Reviewer"},{"name":"AttemptsExceeded"},{"name":"DeadlineExceeded"},{"name":"Attester"},{"name":"RequestsExceeded"}]}},{"name":"Finalized","docs":["Emitted when anyone records an Answered Question as Resolved after its","Review window has ended."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}},{"name":"Overruled","docs":["Emitted when the Reviewer Overrules a Question, whose Answer is then the","Outcome at index `outcome`."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"outcome","type":"u8"}]}},{"name":"PanelConfig","docs":["The Panel configuration on a Route with a Panel Step. A Question created","without one stores none, and gets `DEFAULT_ATTEMPT_INTERVAL` and","`DEFAULT_MINIMUM_CONFIDENCE` whenever they're read, so a program upgrade","that changes a default changes it for existing Questions too."],"type":{"kind":"struct","fields":[{"name":"attempt_interval","docs":["Seconds between counted Attempts, from `MIN_ATTEMPT_INTERVAL` to","`MAX_ATTEMPT_INTERVAL`."],"type":"u64"},{"name":"minimum_confidence","docs":["Whole percent, from `MIN_MINIMUM_CONFIDENCE` to `MAX_MINIMUM_CONFIDENCE`."],"type":"u8"}]}},{"name":"Question","docs":["A Question, at the PDA with seeds `question`, its creator and the creator's","64-bit ID. The creator, the state and the Route come first, at fixed","offsets, so indexers can filter on them: the Route's byte is the first byte","of `route`."],"type":{"kind":"struct","fields":[{"name":"creator","type":"pubkey"},{"name":"state","type":{"defined":{"name":"QuestionState"}}},{"name":"route","type":{"defined":{"name":"RouteConfig"}}},{"name":"id","type":"u64"},{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","type":"i64"},{"name":"attempts","docs":["`Some` if the Route has a Panel Step."],"type":{"option":{"defined":{"name":"Attempts"}}}},{"name":"answer","docs":["`None` while Pending."],"type":{"option":{"defined":{"name":"Answer"}}}},{"name":"decided_by","type":{"option":{"defined":{"name":"Decider"}}}},{"name":"posted_at","type":{"option":"i64"}},{"name":"final_at","docs":["When the Answer becomes final, so the Integrator can settle once","`final_at <= now`. `None` while Pending."],"type":{"option":"i64"}},{"name":"bump","type":"u8"}]}},{"name":"QuestionConfig","docs":["What an Integrator chooses for a Question on every Route."],"type":{"kind":"struct","fields":[{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","docs":["Defaults to 7 days after the Ask time."],"type":{"option":"i64"}}]}},{"name":"QuestionState","type":{"kind":"enum","variants":[{"name":"Pending"},{"name":"Answered"},{"name":"Resolved"}]}},{"name":"Report","docs":["What the workflow reports for an Attempt request, through Chainlink's","forwarder."],"type":{"kind":"enum","variants":[{"name":"AttemptResult","fields":[{"name":"request_number","type":"u32"},{"name":"answer","type":"u8"}]},{"name":"UncountedRun","fields":[{"name":"request_number","type":"u32"}]}]}},{"name":"ReportAccepted","docs":["Emitted when Opal accepts a report for a Question's open Attempt request:","an Attempt result, which counted an Attempt, or an Uncounted run, after","which a new request can be made at once."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"report","type":{"defined":{"name":"Report"}}}]}},{"name":"ReviewConfig","docs":["The Review configuration on a Route with a Review Step."],"type":{"kind":"struct","fields":[{"name":"reviewer","type":"pubkey"},{"name":"reviewer_can_overrule","type":"bool"},{"name":"review_window","docs":["Seconds after the Answer is posted during which the Reviewer can act,","from `MIN_REVIEW_WINDOW` to `MAX_REVIEW_WINDOW`."],"type":"u64"}]}},{"name":"Route","docs":["How a Question gets its Answer, without the configuration of its Steps.","Its byte seeds the Route's account."],"type":{"kind":"enum","variants":[{"name":"IndependentPanel"},{"name":"ReviewedPanel"},{"name":"TrustedAttester"}]}},{"name":"RouteConfig","docs":["A Route with the configuration of each of its Steps. The Integrator passes","it to `create_question`, and the Question stores it as passed. Its variants","keep `Route`'s order, so its first byte is the Route's byte."],"type":{"kind":"enum","variants":[{"name":"IndependentPanel","fields":[{"name":"panel","docs":["`None` for Opal's defaults."],"type":{"option":{"defined":{"name":"PanelConfig"}}}}]},{"name":"ReviewedPanel","fields":[{"name":"panel","docs":["`None` for Opal's defaults."],"type":{"option":{"defined":{"name":"PanelConfig"}}}},{"name":"review","type":{"defined":{"name":"ReviewConfig"}}}]},{"name":"TrustedAttester","fields":[{"name":"attest","type":{"defined":{"name":"AttestConfig"}}}]}]}},{"name":"RouteParams","docs":["The settings that apply to every Question on a Route."],"type":{"kind":"struct","fields":[{"name":"fee","docs":["What creating a Question on the Route costs, in the Fee mint's minor","units."],"type":"u64"}]}},{"name":"RouteSettings","docs":["A Route's account, at the PDA with seeds `route` and the Route's byte. The","Admin creates one for each Route, and creation on a Route is refused until","its account exists."],"type":{"kind":"struct","fields":[{"name":"route","type":{"defined":{"name":"Route"}}},{"name":"params","type":{"defined":{"name":"RouteParams"}}},{"name":"bump","type":"u8"}]}},{"name":"Specification","docs":["The Question's Specification file on Arweave."],"type":{"kind":"struct","fields":[{"name":"arweave_transaction_id","docs":["The 32 bytes behind the 43-character base64url Arweave transaction ID."],"type":{"array":["u8",32]}},{"name":"length","docs":["Byte length."],"type":"u32"},{"name":"sha256","type":{"array":["u8",32]}}]}},{"name":"Vetoed","docs":["Emitted when the Reviewer Vetoes a Question, whose Answer is then Void."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}}],"constants":[{"name":"CONFIG_SEED","type":"bytes","value":"[99, 111, 110, 102, 105, 103]"},{"name":"DEFAULT_ATTEMPT_INTERVAL","docs":["The Attempt interval of a Question created without Panel configuration."],"type":"u64","value":"43200"},{"name":"DEFAULT_MINIMUM_CONFIDENCE","docs":["The minimum confidence of a Question created without Panel configuration."],"type":"u8","value":"67"},{"name":"FORWARDER_AUTHORITY_SEED","docs":["The first seed of the forwarder's authority for Opal, a PDA of Chainlink's","forwarder program."],"type":"bytes","value":"[102, 111, 114, 119, 97, 114, 100, 101, 114]"},{"name":"MAX_ATTEMPT_INTERVAL","type":"u64","value":"864000"},{"name":"MAX_ATTEMPT_REQUESTS","docs":["Attempt requests a Question gets, renewals included. The request after the","last gives the Question a Void Answer decided by `RequestsExceeded`."],"type":"u32","value":"10"},{"name":"MAX_COUNTED_ATTEMPTS","docs":["Counted Attempts a Question gets before its Answer is Void."],"type":"u8","value":"3"},{"name":"MAX_DEADLINE_AFTER_ASK_TIME","docs":["The most seconds from the Ask time to the Deadline."],"type":"i64","value":"3153600000"},{"name":"MAX_MINIMUM_CONFIDENCE","docs":["Whole percent."],"type":"u8","value":"100"},{"name":"MAX_OUTCOME_COUNT","type":"u8","value":"32"},{"name":"MAX_REVIEW_WINDOW","type":"u64","value":"864000"},{"name":"MAX_SPECIFICATION_LENGTH","docs":["Byte length of the longest Specification file. The workflow puts the file's","text in one Parallel Decisions question, which Parallel's docs cap at 5,000","characters (https://docs.parallel.ai/decisions/question-types)."],"type":"u32","value":"5000"},{"name":"MIN_ATTEMPT_INTERVAL","docs":["The shortest Attempt interval: with it, the next Attempt can be requested","as soon as one is counted."],"type":"u64","value":"0"},{"name":"MIN_DEADLINE_AFTER_ASK_TIME","docs":["The fewest seconds from the Ask time to the Deadline."],"type":"i64","value":"1"},{"name":"MIN_MINIMUM_CONFIDENCE","docs":["Whole percent."],"type":"u8","value":"51"},{"name":"MIN_OUTCOME_COUNT","type":"u8","value":"2"},{"name":"MIN_REVIEW_WINDOW","docs":["The shortest Review window: with it, an Answer is final when it is posted,","so the Reviewer can only Veto while the Question is Pending."],"type":"u64","value":"0"},{"name":"MIN_SPECIFICATION_LENGTH","docs":["Byte length of the shortest Specification file."],"type":"u32","value":"1"},{"name":"NO_ANSWER","docs":["The Answer byte the workflow reports when a counted Attempt gives no Answer.","Opal reads any byte at or above the Question's Outcome count the same way."],"type":"u8","value":"255"},{"name":"QUESTION_SEED","type":"bytes","value":"[113, 117, 101, 115, 116, 105, 111, 110]"},{"name":"RENEWAL_DELAY","docs":["Seconds an Attempt request stays open without a report. After that, anyone","can renew it with a new request number, which counts no Attempt. A request","goes without a report when its run stops before reporting."],"type":"i64","value":"60"},{"name":"ROUTE_SEED","docs":["The first seed of a Route's account. The second is the Route's byte."],"type":"bytes","value":"[114, 111, 117, 116, 101]"}]} as const

// Base64 of the compact IDL JSON, passed to log triggers as contractIdlJson.
const OPAL_IDL_BASE64 = 'eyJhZGRyZXNzIjoiOWlNZTh5dkVpaXhUVGN4cEphRldrNVNBTGFQb1hmZUcyTXRvVmQ0Q1dRamkiLCJtZXRhZGF0YSI6eyJuYW1lIjoib3BhbCIsInZlcnNpb24iOiIwLjEuMCIsInNwZWMiOiIwLjEuMCIsImRlc2NyaXB0aW9uIjoiT3BhbCBhbnN3ZXJzIFF1ZXN0aW9ucyBmb3IgbWFya2V0cyBvbiBTb2xhbmEifSwiaW5zdHJ1Y3Rpb25zIjpbeyJuYW1lIjoiYXR0ZXN0IiwiZGlzY3JpbWluYXRvciI6WzgzLDE0OCwxMjAsMTE5LDE0NCwxMzksMTE3LDE2MF0sImFjY291bnRzIjpbeyJuYW1lIjoiYXR0ZXN0ZXIiLCJkb2NzIjpbIlRoZSBRdWVzdGlvbidzIEF0dGVzdGVyLCB3aGljaCBtYXkgc2lnbiB0aHJvdWdoIGEgQ1BJLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9XSwiYXJncyI6W3sibmFtZSI6ImFuc3dlciIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQW5zd2VyIn19fV19LHsibmFtZSI6ImNyZWF0ZV9xdWVzdGlvbiIsImRpc2NyaW1pbmF0b3IiOlsyMjIsNzQsNDksMzAsMTYwLDIyMCwxNzksMjddLCJhY2NvdW50cyI6W3sibmFtZSI6ImNyZWF0b3IiLCJkb2NzIjpbIlRoZSBJbnRlZ3JhdG9yJ3MgcHJvZ3JhbSwgYSBQREEgaXQgY29udHJvbHMsIG9yIGFueSBvdGhlciBzaWduZXIuIl0sInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoicGF5ZXIiLCJ3cml0YWJsZSI6dHJ1ZSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbMTEzLDExNywxMDEsMTE1LDExNiwxMDUsMTExLDExMF19LHsia2luZCI6ImFjY291bnQiLCJwYXRoIjoiY3JlYXRvciJ9LHsia2luZCI6ImFyZyIsInBhdGgiOiJpZCJ9XX19LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX0seyJuYW1lIjoicm91dGVfc2V0dGluZ3MiLCJkb2NzIjpbIlRoZSBhY2NvdW50IG9mIHRoZSBRdWVzdGlvbidzIFJvdXRlLCB3aGljaCBob2xkcyBpdHMgRmVlLiBPcGFsIGNyZWF0ZXMiLCJlYWNoIGF0IHRoZSBQREEgZm9yIGl0cyBSb3V0ZSwgc28gdGhlIGhhbmRsZXIgb25seSBjaGVja3Mgd2hpY2ggUm91dGUiLCJpdCBpcyBmb3IuIl19LHsibmFtZSI6ImZlZV9taW50In0seyJuYW1lIjoicGF5ZXJfdG9rZW5fYWNjb3VudCIsIndyaXRhYmxlIjp0cnVlfSx7Im5hbWUiOiJ0cmVhc3VyeSIsIndyaXRhYmxlIjp0cnVlfSx7Im5hbWUiOiJ0b2tlbl9wcm9ncmFtIiwiYWRkcmVzcyI6IlRva2Vua2VnUWZlWnlpTndBSmJOYkdLUEZYQ1d1QnZmOVNzNjIzVlE1REEifSx7Im5hbWUiOiJzeXN0ZW1fcHJvZ3JhbSIsImFkZHJlc3MiOiIxMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMSJ9XSwiYXJncyI6W3sibmFtZSI6ImlkIiwidHlwZSI6InU2NCJ9LHsibmFtZSI6InF1ZXN0aW9uX2NvbmZpZyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUXVlc3Rpb25Db25maWcifX19LHsibmFtZSI6InJvdXRlIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJSb3V0ZUNvbmZpZyJ9fX1dfSx7Im5hbWUiOiJmaW5hbGl6ZSIsImRpc2NyaW1pbmF0b3IiOlsxNzEsNjEsMjE4LDU2LDEyNywxMTUsMTIsMjE3XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOltdfSx7Im5hbWUiOiJpbml0aWFsaXplX2NvbmZpZyIsImRpc2NyaW1pbmF0b3IiOlsyMDgsMTI3LDIxLDEsMTk0LDE5MCwxOTYsNzBdLCJhY2NvdW50cyI6W3sibmFtZSI6InVwZ3JhZGVfYXV0aG9yaXR5Iiwid3JpdGFibGUiOnRydWUsInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoiY29uZmlnIiwid3JpdGFibGUiOnRydWUsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX0seyJuYW1lIjoicHJvZ3JhbSIsImFkZHJlc3MiOiI5aU1lOHl2RWlpeFRUY3hwSmFGV2s1U0FMYVBvWGZlRzJNdG9WZDRDV1FqaSJ9LHsibmFtZSI6InByb2dyYW1fZGF0YSJ9LHsibmFtZSI6InRyZWFzdXJ5In0seyJuYW1lIjoic3lzdGVtX3Byb2dyYW0iLCJhZGRyZXNzIjoiMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTEifV0sImFyZ3MiOlt7Im5hbWUiOiJwYXJhbXMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkNvbmZpZ1BhcmFtcyJ9fX1dfSx7Im5hbWUiOiJpbml0aWFsaXplX3JvdXRlX3NldHRpbmdzIiwiZGlzY3JpbWluYXRvciI6WzUzLDI2LDEzNiw0MSwxNDYsMjA0LDE1Niw0Nl0sImFjY291bnRzIjpbeyJuYW1lIjoiYWRtaW4iLCJ3cml0YWJsZSI6dHJ1ZSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJjb25maWciLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbOTksMTExLDExMCwxMDIsMTA1LDEwM119XX19LHsibmFtZSI6InJvdXRlX3NldHRpbmdzIiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6InN5c3RlbV9wcm9ncmFtIiwiYWRkcmVzcyI6IjExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExIn1dLCJhcmdzIjpbeyJuYW1lIjoicm91dGUiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlIn19fSx7Im5hbWUiOiJwYXJhbXMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlUGFyYW1zIn19fV19LHsibmFtZSI6Im9uX3JlcG9ydCIsImRvY3MiOlsiUmVjZWl2ZXMgYSByZXBvcnQgZnJvbSBDaGFpbmxpbmsncyBmb3J3YXJkZXIsIHdoaWNoIGNhbGxzIGl0IGJ5IEFuY2hvcidzIiwiZGlzY3JpbWluYXRvciBmb3IgdGhlIG5hbWUgYG9uX3JlcG9ydGAuIl0sImRpc2NyaW1pbmF0b3IiOlsyMTQsMTczLDE4LDIyMSwxNzMsMTQ4LDE1MSwyMDhdLCJhY2NvdW50cyI6W3sibmFtZSI6ImZvcndhcmRlcl9zdGF0ZSJ9LHsibmFtZSI6ImZvcndhcmRlcl9hdXRob3JpdHkiLCJkb2NzIjpbIlRoZSBmb3J3YXJkZXIncyBhdXRob3JpdHkgZm9yIE9wYWwsIGEgUERBIHRoYXQgb25seSB0aGUgZm9yd2FyZGVyIGNhbiIsInNpZ24gZm9yLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX1dLCJhcmdzIjpbeyJuYW1lIjoibWV0YWRhdGEiLCJ0eXBlIjoiYnl0ZXMifSx7Im5hbWUiOiJyZXBvcnQiLCJ0eXBlIjoiYnl0ZXMifV19LHsibmFtZSI6Im92ZXJydWxlIiwiZGlzY3JpbWluYXRvciI6WzQ1LDExMiwyMzcsMTUwLDIwOSw4Myw3NiwxMjddLCJhY2NvdW50cyI6W3sibmFtZSI6InJldmlld2VyIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOlt7Im5hbWUiOiJvdXRjb21lIiwidHlwZSI6InU4In1dfSx7Im5hbWUiOiJyZXF1ZXN0X2F0dGVtcHQiLCJkaXNjcmltaW5hdG9yIjpbNTIsMjAxLDY1LDE5MCwxOTgsMjM4LDkzLDExNV0sImFjY291bnRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX0seyJuYW1lIjoidXBkYXRlX2NvbmZpZyIsImRpc2NyaW1pbmF0b3IiOlsyOSwxNTgsMjUyLDE5MSwxMCw4MywyMTksOTldLCJhY2NvdW50cyI6W3sibmFtZSI6ImFkbWluIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJjb25maWciLCJ3cml0YWJsZSI6dHJ1ZSwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJ0cmVhc3VyeSJ9XSwiYXJncyI6W3sibmFtZSI6InBhcmFtcyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQ29uZmlnUGFyYW1zIn19fV19LHsibmFtZSI6InVwZGF0ZV9yb3V0ZV9zZXR0aW5ncyIsImRpc2NyaW1pbmF0b3IiOlsyNiwyNSw4MiwyMDUsMTM0LDg2LDc2LDIzN10sImFjY291bnRzIjpbeyJuYW1lIjoiYWRtaW4iLCJzaWduZXIiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX0seyJuYW1lIjoicm91dGVfc2V0dGluZ3MiLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbeyJuYW1lIjoicGFyYW1zIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJSb3V0ZVBhcmFtcyJ9fX1dfSx7Im5hbWUiOiJ2ZXRvIiwiZGlzY3JpbWluYXRvciI6WzE5MCwxNTIsNjksMjI2LDYxLDE1MCwxMDcsMjE1XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJyZXZpZXdlciIsInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX0seyJuYW1lIjoidm9pZF9hZnRlcl9kZWFkbGluZSIsImRpc2NyaW1pbmF0b3IiOlsxOTMsMjE2LDE2MSw0MiwyMiwyMjgsMTYwLDI1NF0sImFjY291bnRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX1dLCJhY2NvdW50cyI6W3sibmFtZSI6IkNvbmZpZyIsImRpc2NyaW1pbmF0b3IiOlsxNTUsMTIsMTcwLDIyNCwzMCwyNTAsMjA0LDEzMF19LHsibmFtZSI6IlF1ZXN0aW9uIiwiZGlzY3JpbWluYXRvciI6WzExMSwyMiwxNTAsMjIwLDE4MSwxMjIsMTE4LDEyN119LHsibmFtZSI6IlJvdXRlU2V0dGluZ3MiLCJkaXNjcmltaW5hdG9yIjpbNjcsOTAsMjUxLDksMTgzLDE5NiwyNDAsMjhdfV0sImV2ZW50cyI6W3sibmFtZSI6IkFuc3dlclBvc3RlZCIsImRpc2NyaW1pbmF0b3IiOlsyNDMsMTMsODksMTI5LDgyLDkxLDIzOSw0MV19LHsibmFtZSI6IkF0dGVtcHRSZXF1ZXN0ZWQiLCJkaXNjcmltaW5hdG9yIjpbNzAsMjA0LDUsMTA4LDE3MywxODEsMTgzLDYyXX0seyJuYW1lIjoiRmluYWxpemVkIiwiZGlzY3JpbWluYXRvciI6WzQsNzcsMjQyLDgwLDIwLDE1MiwyNDcsMjUyXX0seyJuYW1lIjoiT3ZlcnJ1bGVkIiwiZGlzY3JpbWluYXRvciI6WzM5LDE4MywxMywxNTksMTU1LDI1MCwyNiwxNzldfSx7Im5hbWUiOiJSZXBvcnRBY2NlcHRlZCIsImRpc2NyaW1pbmF0b3IiOlsxNDUsMjAsMTA5LDIzOSwyNTAsMjIwLDExMiwzNl19LHsibmFtZSI6IlZldG9lZCIsImRpc2NyaW1pbmF0b3IiOls2OCwxMiwxNzQsNDgsMjI2LDEyNiw4Niw1Nl19XSwiZXJyb3JzIjpbeyJjb2RlIjo2MDAwLCJuYW1lIjoiTm90VXBncmFkZUF1dGhvcml0eSIsIm1zZyI6Ik9ubHkgdGhlIHByb2dyYW0ncyB1cGdyYWRlIGF1dGhvcml0eSBjYW4gaW5pdGlhbGl6ZSB0aGUgQ29uZmlnIn0seyJjb2RlIjo2MDAxLCJuYW1lIjoiTm90QWRtaW4iLCJtc2ciOiJPbmx5IHRoZSBBZG1pbiBjYW4gdXBkYXRlIHRoZSBDb25maWcgb3IgYSBSb3V0ZSdzIGFjY291bnQifSx7ImNvZGUiOjYwMDIsIm5hbWUiOiJPdmVyZmxvdyIsIm1zZyI6IkEgdGltZSwgZHVyYXRpb24gb3IgY291bnQgaXMgdG9vIGxhcmdlIn0seyJjb2RlIjo2MDAzLCJuYW1lIjoiQmVmb3JlQXNrVGltZSIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIEFzayB0aW1lIGhhc24ndCBjb21lIn0seyJjb2RlIjo2MDA0LCJuYW1lIjoiQXRPckFmdGVyRGVhZGxpbmUiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBEZWFkbGluZSBoYXMgYmVlbiByZWFjaGVkIn0seyJjb2RlIjo2MDA1LCJuYW1lIjoiUXVlc3Rpb25Ob3RQZW5kaW5nIiwibXNnIjoiVGhlIFF1ZXN0aW9uIGlzbid0IFBlbmRpbmcifSx7ImNvZGUiOjYwMDYsIm5hbWUiOiJBdHRlbXB0SW50ZXJ2YWxOb3RQYXNzZWQiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBBdHRlbXB0IGludGVydmFsIGhhc24ndCBwYXNzZWQgc2luY2UgaXRzIGxhc3QgY291bnRlZCBBdHRlbXB0In0seyJjb2RlIjo2MDA3LCJuYW1lIjoiUmVxdWVzdFN0aWxsT3BlbiIsIm1zZyI6IkFub3RoZXIgQXR0ZW1wdCByZXF1ZXN0IGlzIHN0aWxsIG9wZW4ifSx7ImNvZGUiOjYwMDgsIm5hbWUiOiJCZWZvcmVEZWFkbGluZSIsIm1zZyI6IkEgUXVlc3Rpb24gY2FuJ3QgYmUgdm9pZGVkIGJlZm9yZSBpdHMgRGVhZGxpbmUifSx7ImNvZGUiOjYwMDksIm5hbWUiOiJXcm9uZ0ZvcndhcmRlclN0YXRlIiwibXNnIjoiVGhlIHJlcG9ydCBkaWRuJ3QgY29tZSBmcm9tIHRoZSBmb3J3YXJkZXIgc3RhdGUgaW4gdGhlIENvbmZpZyJ9LHsiY29kZSI6NjAxMCwibmFtZSI6Ildyb25nRm9yd2FyZGVyQXV0aG9yaXR5IiwibXNnIjoiVGhlIHJlcG9ydCB3YXNuJ3Qgc2lnbmVkIGJ5IHRoZSBmb3J3YXJkZXIncyBhdXRob3JpdHkgZm9yIE9wYWwifSx7ImNvZGUiOjYwMTEsIm5hbWUiOiJJbnZhbGlkUmVwb3J0TWV0YWRhdGEiLCJtc2ciOiJUaGUgcmVwb3J0J3MgbWV0YWRhdGEgaXNuJ3QgdGhlIDY0IGJ5dGVzIENSRSBzZW5kcyJ9LHsiY29kZSI6NjAxMiwibmFtZSI6Ildyb25nV29ya2Zsb3dPd25lciIsIm1zZyI6IlRoZSByZXBvcnQgY2FtZSBmcm9tIGEgd29ya2Zsb3cgb3duZXIgdGhlIENvbmZpZyBkb2Vzbid0IHRydXN0In0seyJjb2RlIjo2MDEzLCJuYW1lIjoiV3JvbmdXb3JrZmxvd05hbWUiLCJtc2ciOiJUaGUgcmVwb3J0IGNhbWUgZnJvbSBhIHdvcmtmbG93IG5hbWUgdGhlIENvbmZpZyBkb2Vzbid0IHRydXN0In0seyJjb2RlIjo2MDE0LCJuYW1lIjoiSW52YWxpZFJlcG9ydCIsIm1zZyI6IlRoZSByZXBvcnQgaXNuJ3QgYSBSZXBvcnQ6IGFuIEF0dGVtcHQgcmVzdWx0IG9yIGFuIFVuY291bnRlZCBydW4ifSx7ImNvZGUiOjYwMTUsIm5hbWUiOiJJbnZhbGlkT3V0Y29tZUNvdW50IiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgT3V0Y29tZSBjb3VudCBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMTYsIm5hbWUiOiJJbnZhbGlkU3BlY2lmaWNhdGlvbkxlbmd0aCIsIm1zZyI6IlRoZSBTcGVjaWZpY2F0aW9uJ3MgYnl0ZSBsZW5ndGggaXMgb3V0IG9mIHJhbmdlIn0seyJjb2RlIjo2MDE3LCJuYW1lIjoiSW52YWxpZERlYWRsaW5lIiwibXNnIjoiVGhlIERlYWRsaW5lIGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAxOCwibmFtZSI6IkludmFsaWRBdHRlbXB0SW50ZXJ2YWwiLCJtc2ciOiJUaGUgQXR0ZW1wdCBpbnRlcnZhbCBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMTksIm5hbWUiOiJJbnZhbGlkTWluaW11bUNvbmZpZGVuY2UiLCJtc2ciOiJUaGUgbWluaW11bSBjb25maWRlbmNlIGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAyMCwibmFtZSI6IkludmFsaWRSZXZpZXdXaW5kb3ciLCJtc2ciOiJUaGUgUmV2aWV3IHdpbmRvdyBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMjEsIm5hbWUiOiJOb1Jldmlld1N0ZXAiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBSb3V0ZSBoYXMgbm8gUmV2aWV3IFN0ZXAifSx7ImNvZGUiOjYwMjIsIm5hbWUiOiJOb1BhbmVsU3RlcCIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIFJvdXRlIGhhcyBubyBQYW5lbCBTdGVwIn0seyJjb2RlIjo2MDIzLCJuYW1lIjoiTm90UmV2aWV3ZXIiLCJtc2ciOiJPbmx5IHRoZSBRdWVzdGlvbidzIFJldmlld2VyIGNhbiBWZXRvIG9yIE92ZXJydWxlIGl0In0seyJjb2RlIjo2MDI0LCJuYW1lIjoiQW5zd2VyRmluYWwiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBBbnN3ZXIgaXMgZmluYWwifSx7ImNvZGUiOjYwMjUsIm5hbWUiOiJRdWVzdGlvbk5vdEFuc3dlcmVkIiwibXNnIjoiVGhlIFF1ZXN0aW9uIGlzbid0IEFuc3dlcmVkIn0seyJjb2RlIjo2MDI2LCJuYW1lIjoiT3ZlcnJ1bGVOb3RBbGxvd2VkIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgUmV2aWV3ZXIgaXNuJ3QgYWxsb3dlZCB0byBPdmVycnVsZSJ9LHsiY29kZSI6NjAyNywibmFtZSI6IkludmFsaWRPdXRjb21lIiwibXNnIjoiVGhlIFF1ZXN0aW9uIGhhcyBubyBPdXRjb21lIGF0IHRoYXQgaW5kZXgifSx7ImNvZGUiOjYwMjgsIm5hbWUiOiJSZXZpZXdXaW5kb3dPcGVuIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgUmV2aWV3IHdpbmRvdyBoYXNuJ3QgZW5kZWQifSx7ImNvZGUiOjYwMjksIm5hbWUiOiJOb0F0dGVzdFN0ZXAiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBSb3V0ZSBoYXMgbm8gQXR0ZXN0IFN0ZXAifSx7ImNvZGUiOjYwMzAsIm5hbWUiOiJOb3RBdHRlc3RlciIsIm1zZyI6Ik9ubHkgdGhlIFF1ZXN0aW9uJ3MgQXR0ZXN0ZXIgY2FuIHBvc3QgaXRzIEFuc3dlciJ9LHsiY29kZSI6NjAzMSwibmFtZSI6IkFza1RpbWVJblBhc3QiLCJtc2ciOiJUaGUgQXNrIHRpbWUgaXMgaW4gdGhlIHBhc3QifSx7ImNvZGUiOjYwMzIsIm5hbWUiOiJXcm9uZ1JvdXRlU2V0dGluZ3MiLCJtc2ciOiJUaGUgUm91dGUgYWNjb3VudCBpcyBhbm90aGVyIFJvdXRlJ3MifV0sInR5cGVzIjpbeyJuYW1lIjoiQW5zd2VyIiwiZG9jcyI6WyJBIFF1ZXN0aW9uJ3MgQW5zd2VyOiBvbmUgb2YgaXRzIE91dGNvbWVzLCBvciBWb2lkLiJdLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJPdXRjb21lIiwiZmllbGRzIjpbInU4Il19LHsibmFtZSI6IlZvaWQifV19fSx7Im5hbWUiOiJBbnN3ZXJQb3N0ZWQiLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJhbnN3ZXIiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkFuc3dlciJ9fX0seyJuYW1lIjoiZGVjaWRlZF9ieSIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiRGVjaWRlciJ9fX1dfX0seyJuYW1lIjoiQXR0ZW1wdFJlcXVlc3RlZCIsImRvY3MiOlsiRW1pdHRlZCB3aGVuIGFueW9uZSByZXF1ZXN0cyBhbiBBdHRlbXB0LiBUaGUgQ1JFIHdvcmtmbG93J3MgU29sYW5hIGxvZyIsInRyaWdnZXIgc3RhcnRzIG9uZSBydW4gZm9yIGVhY2guIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InF1ZXN0aW9uIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6InJlcXVlc3RfbnVtYmVyIiwidHlwZSI6InUzMiJ9XX19LHsibmFtZSI6IkF0dGVtcHRzIiwiZG9jcyI6WyJBIFF1ZXN0aW9uJ3MgQXR0ZW1wdHMgYW5kIEF0dGVtcHQgcmVxdWVzdHMuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImNvdW50ZWQiLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJyZXF1ZXN0X251bWJlciIsImRvY3MiOlsiVGhlIG51bWJlciBvZiB0aGUgbGF0ZXN0IEF0dGVtcHQgcmVxdWVzdCwgb3IgMCBiZWZvcmUgdGhlIGZpcnN0LiJdLCJ0eXBlIjoidTMyIn0seyJuYW1lIjoicmVxdWVzdGVkX2F0IiwiZG9jcyI6WyJXaGVuIHRoZSBvcGVuIEF0dGVtcHQgcmVxdWVzdCB3YXMgbWFkZSwgb3IgYE5vbmVgIGlmIG5vIHJlcXVlc3QgaXMgb3Blbi4iXSwidHlwZSI6eyJvcHRpb24iOiJpNjQifX0seyJuYW1lIjoibGFzdF9jb3VudGVkX2F0IiwidHlwZSI6eyJvcHRpb24iOiJpNjQifX1dfX0seyJuYW1lIjoiQXR0ZXN0Q29uZmlnIiwiZG9jcyI6WyJUaGUgQXR0ZXN0IGNvbmZpZ3VyYXRpb24gb24gYSBSb3V0ZSB3aXRoIGFuIEF0dGVzdCBTdGVwLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJhdHRlc3RlciIsImRvY3MiOlsiVGhlIGFkZHJlc3MgdGhhdCBwb3N0cyB0aGUgQW5zd2VyLCBzaWduaW5nIGRpcmVjdGx5IG9yIHRocm91Z2ggYSBDUEkuIiwiT3BhbCBjaGVja3Mgbm90aGluZyBhYm91dCBpdHMgQW5zd2VyIGJ1dCB0aGF0IGl0IG5hbWVzIGFuIE91dGNvbWUgb3IiLCJWb2lkOiBjaGVja2luZyB0aGUgU3BlY2lmaWNhdGlvbidzIHJ1bGVzIGlzIHVwIHRvIHRoZSBBdHRlc3Rlci4iXSwidHlwZSI6InB1YmtleSJ9XX19LHsibmFtZSI6IkNvbmZpZyIsInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InBhcmFtcyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQ29uZmlnUGFyYW1zIn19fSx7Im5hbWUiOiJidW1wIiwidHlwZSI6InU4In1dfX0seyJuYW1lIjoiQ29uZmlnUGFyYW1zIiwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiYWRtaW4iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiZmVlX21pbnQiLCJkb2NzIjpbIlRoZSBtaW50IG9mIGV2ZXJ5IFJvdXRlJ3MgRmVlLiJdLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoidHJlYXN1cnkiLCJkb2NzIjpbIlRva2VuIGFjY291bnQgb2YgYGZlZV9taW50YCB0aGF0IHJlY2VpdmVzIEZlZXMuIl0sInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJmb3J3YXJkZXJfcHJvZ3JhbSIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJmb3J3YXJkZXJfc3RhdGUiLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoid29ya2Zsb3dfb3duZXIiLCJ0eXBlIjp7ImFycmF5IjpbInU4IiwyMF19fSx7Im5hbWUiOiJ3b3JrZmxvd19uYW1lIiwidHlwZSI6eyJhcnJheSI6WyJ1OCIsMTBdfX1dfX0seyJuYW1lIjoiRGVjaWRlciIsInR5cGUiOnsia2luZCI6ImVudW0iLCJ2YXJpYW50cyI6W3sibmFtZSI6IlBhbmVsIn0seyJuYW1lIjoiUmV2aWV3ZXIifSx7Im5hbWUiOiJBdHRlbXB0c0V4Y2VlZGVkIn0seyJuYW1lIjoiRGVhZGxpbmVFeGNlZWRlZCJ9LHsibmFtZSI6IkF0dGVzdGVyIn0seyJuYW1lIjoiUmVxdWVzdHNFeGNlZWRlZCJ9XX19LHsibmFtZSI6IkZpbmFsaXplZCIsImRvY3MiOlsiRW1pdHRlZCB3aGVuIGFueW9uZSByZWNvcmRzIGFuIEFuc3dlcmVkIFF1ZXN0aW9uIGFzIFJlc29sdmVkIGFmdGVyIGl0cyIsIlJldmlldyB3aW5kb3cgaGFzIGVuZGVkLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifV19fSx7Im5hbWUiOiJPdmVycnVsZWQiLCJkb2NzIjpbIkVtaXR0ZWQgd2hlbiB0aGUgUmV2aWV3ZXIgT3ZlcnJ1bGVzIGEgUXVlc3Rpb24sIHdob3NlIEFuc3dlciBpcyB0aGVuIHRoZSIsIk91dGNvbWUgYXQgaW5kZXggYG91dGNvbWVgLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJvdXRjb21lIiwidHlwZSI6InU4In1dfX0seyJuYW1lIjoiUGFuZWxDb25maWciLCJkb2NzIjpbIlRoZSBQYW5lbCBjb25maWd1cmF0aW9uIG9uIGEgUm91dGUgd2l0aCBhIFBhbmVsIFN0ZXAuIEEgUXVlc3Rpb24gY3JlYXRlZCIsIndpdGhvdXQgb25lIHN0b3JlcyBub25lLCBhbmQgZ2V0cyBgREVGQVVMVF9BVFRFTVBUX0lOVEVSVkFMYCBhbmQiLCJgREVGQVVMVF9NSU5JTVVNX0NPTkZJREVOQ0VgIHdoZW5ldmVyIHRoZXkncmUgcmVhZCwgc28gYSBwcm9ncmFtIHVwZ3JhZGUiLCJ0aGF0IGNoYW5nZXMgYSBkZWZhdWx0IGNoYW5nZXMgaXQgZm9yIGV4aXN0aW5nIFF1ZXN0aW9ucyB0b28uIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImF0dGVtcHRfaW50ZXJ2YWwiLCJkb2NzIjpbIlNlY29uZHMgYmV0d2VlbiBjb3VudGVkIEF0dGVtcHRzLCBmcm9tIGBNSU5fQVRURU1QVF9JTlRFUlZBTGAgdG8iLCJgTUFYX0FUVEVNUFRfSU5URVJWQUxgLiJdLCJ0eXBlIjoidTY0In0seyJuYW1lIjoibWluaW11bV9jb25maWRlbmNlIiwiZG9jcyI6WyJXaG9sZSBwZXJjZW50LCBmcm9tIGBNSU5fTUlOSU1VTV9DT05GSURFTkNFYCB0byBgTUFYX01JTklNVU1fQ09ORklERU5DRWAuIl0sInR5cGUiOiJ1OCJ9XX19LHsibmFtZSI6IlF1ZXN0aW9uIiwiZG9jcyI6WyJBIFF1ZXN0aW9uLCBhdCB0aGUgUERBIHdpdGggc2VlZHMgYHF1ZXN0aW9uYCwgaXRzIGNyZWF0b3IgYW5kIHRoZSBjcmVhdG9yJ3MiLCI2NC1iaXQgSUQuIFRoZSBjcmVhdG9yLCB0aGUgc3RhdGUgYW5kIHRoZSBSb3V0ZSBjb21lIGZpcnN0LCBhdCBmaXhlZCIsIm9mZnNldHMsIHNvIGluZGV4ZXJzIGNhbiBmaWx0ZXIgb24gdGhlbTogdGhlIFJvdXRlJ3MgYnl0ZSBpcyB0aGUgZmlyc3QgYnl0ZSIsIm9mIGByb3V0ZWAuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImNyZWF0b3IiLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoic3RhdGUiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlF1ZXN0aW9uU3RhdGUifX19LHsibmFtZSI6InJvdXRlIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJSb3V0ZUNvbmZpZyJ9fX0seyJuYW1lIjoiaWQiLCJ0eXBlIjoidTY0In0seyJuYW1lIjoic3BlY2lmaWNhdGlvbiIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiU3BlY2lmaWNhdGlvbiJ9fX0seyJuYW1lIjoib3V0Y29tZV9jb3VudCIsInR5cGUiOiJ1OCJ9LHsibmFtZSI6ImFza190aW1lIiwidHlwZSI6Imk2NCJ9LHsibmFtZSI6ImRlYWRsaW5lIiwidHlwZSI6Imk2NCJ9LHsibmFtZSI6ImF0dGVtcHRzIiwiZG9jcyI6WyJgU29tZWAgaWYgdGhlIFJvdXRlIGhhcyBhIFBhbmVsIFN0ZXAuIl0sInR5cGUiOnsib3B0aW9uIjp7ImRlZmluZWQiOnsibmFtZSI6IkF0dGVtcHRzIn19fX0seyJuYW1lIjoiYW5zd2VyIiwiZG9jcyI6WyJgTm9uZWAgd2hpbGUgUGVuZGluZy4iXSwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiQW5zd2VyIn19fX0seyJuYW1lIjoiZGVjaWRlZF9ieSIsInR5cGUiOnsib3B0aW9uIjp7ImRlZmluZWQiOnsibmFtZSI6IkRlY2lkZXIifX19fSx7Im5hbWUiOiJwb3N0ZWRfYXQiLCJ0eXBlIjp7Im9wdGlvbiI6Imk2NCJ9fSx7Im5hbWUiOiJmaW5hbF9hdCIsImRvY3MiOlsiV2hlbiB0aGUgQW5zd2VyIGJlY29tZXMgZmluYWwsIHNvIHRoZSBJbnRlZ3JhdG9yIGNhbiBzZXR0bGUgb25jZSIsImBmaW5hbF9hdCA8PSBub3dgLiBgTm9uZWAgd2hpbGUgUGVuZGluZy4iXSwidHlwZSI6eyJvcHRpb24iOiJpNjQifX0seyJuYW1lIjoiYnVtcCIsInR5cGUiOiJ1OCJ9XX19LHsibmFtZSI6IlF1ZXN0aW9uQ29uZmlnIiwiZG9jcyI6WyJXaGF0IGFuIEludGVncmF0b3IgY2hvb3NlcyBmb3IgYSBRdWVzdGlvbiBvbiBldmVyeSBSb3V0ZS4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoic3BlY2lmaWNhdGlvbiIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiU3BlY2lmaWNhdGlvbiJ9fX0seyJuYW1lIjoib3V0Y29tZV9jb3VudCIsInR5cGUiOiJ1OCJ9LHsibmFtZSI6ImFza190aW1lIiwidHlwZSI6Imk2NCJ9LHsibmFtZSI6ImRlYWRsaW5lIiwiZG9jcyI6WyJEZWZhdWx0cyB0byA3IGRheXMgYWZ0ZXIgdGhlIEFzayB0aW1lLiJdLCJ0eXBlIjp7Im9wdGlvbiI6Imk2NCJ9fV19fSx7Im5hbWUiOiJRdWVzdGlvblN0YXRlIiwidHlwZSI6eyJraW5kIjoiZW51bSIsInZhcmlhbnRzIjpbeyJuYW1lIjoiUGVuZGluZyJ9LHsibmFtZSI6IkFuc3dlcmVkIn0seyJuYW1lIjoiUmVzb2x2ZWQifV19fSx7Im5hbWUiOiJSZXBvcnQiLCJkb2NzIjpbIldoYXQgdGhlIHdvcmtmbG93IHJlcG9ydHMgZm9yIGFuIEF0dGVtcHQgcmVxdWVzdCwgdGhyb3VnaCBDaGFpbmxpbmsncyIsImZvcndhcmRlci4iXSwidHlwZSI6eyJraW5kIjoiZW51bSIsInZhcmlhbnRzIjpbeyJuYW1lIjoiQXR0ZW1wdFJlc3VsdCIsImZpZWxkcyI6W3sibmFtZSI6InJlcXVlc3RfbnVtYmVyIiwidHlwZSI6InUzMiJ9LHsibmFtZSI6ImFuc3dlciIsInR5cGUiOiJ1OCJ9XX0seyJuYW1lIjoiVW5jb3VudGVkUnVuIiwiZmllbGRzIjpbeyJuYW1lIjoicmVxdWVzdF9udW1iZXIiLCJ0eXBlIjoidTMyIn1dfV19fSx7Im5hbWUiOiJSZXBvcnRBY2NlcHRlZCIsImRvY3MiOlsiRW1pdHRlZCB3aGVuIE9wYWwgYWNjZXB0cyBhIHJlcG9ydCBmb3IgYSBRdWVzdGlvbidzIG9wZW4gQXR0ZW1wdCByZXF1ZXN0OiIsImFuIEF0dGVtcHQgcmVzdWx0LCB3aGljaCBjb3VudGVkIGFuIEF0dGVtcHQsIG9yIGFuIFVuY291bnRlZCBydW4sIGFmdGVyIiwid2hpY2ggYSBuZXcgcmVxdWVzdCBjYW4gYmUgbWFkZSBhdCBvbmNlLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJyZXBvcnQiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJlcG9ydCJ9fX1dfX0seyJuYW1lIjoiUmV2aWV3Q29uZmlnIiwiZG9jcyI6WyJUaGUgUmV2aWV3IGNvbmZpZ3VyYXRpb24gb24gYSBSb3V0ZSB3aXRoIGEgUmV2aWV3IFN0ZXAuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InJldmlld2VyIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6InJldmlld2VyX2Nhbl9vdmVycnVsZSIsInR5cGUiOiJib29sIn0seyJuYW1lIjoicmV2aWV3X3dpbmRvdyIsImRvY3MiOlsiU2Vjb25kcyBhZnRlciB0aGUgQW5zd2VyIGlzIHBvc3RlZCBkdXJpbmcgd2hpY2ggdGhlIFJldmlld2VyIGNhbiBhY3QsIiwiZnJvbSBgTUlOX1JFVklFV19XSU5ET1dgIHRvIGBNQVhfUkVWSUVXX1dJTkRPV2AuIl0sInR5cGUiOiJ1NjQifV19fSx7Im5hbWUiOiJSb3V0ZSIsImRvY3MiOlsiSG93IGEgUXVlc3Rpb24gZ2V0cyBpdHMgQW5zd2VyLCB3aXRob3V0IHRoZSBjb25maWd1cmF0aW9uIG9mIGl0cyBTdGVwcy4iLCJJdHMgYnl0ZSBzZWVkcyB0aGUgUm91dGUncyBhY2NvdW50LiJdLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJJbmRlcGVuZGVudFBhbmVsIn0seyJuYW1lIjoiUmV2aWV3ZWRQYW5lbCJ9LHsibmFtZSI6IlRydXN0ZWRBdHRlc3RlciJ9XX19LHsibmFtZSI6IlJvdXRlQ29uZmlnIiwiZG9jcyI6WyJBIFJvdXRlIHdpdGggdGhlIGNvbmZpZ3VyYXRpb24gb2YgZWFjaCBvZiBpdHMgU3RlcHMuIFRoZSBJbnRlZ3JhdG9yIHBhc3NlcyIsIml0IHRvIGBjcmVhdGVfcXVlc3Rpb25gLCBhbmQgdGhlIFF1ZXN0aW9uIHN0b3JlcyBpdCBhcyBwYXNzZWQuIEl0cyB2YXJpYW50cyIsImtlZXAgYFJvdXRlYCdzIG9yZGVyLCBzbyBpdHMgZmlyc3QgYnl0ZSBpcyB0aGUgUm91dGUncyBieXRlLiJdLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJJbmRlcGVuZGVudFBhbmVsIiwiZmllbGRzIjpbeyJuYW1lIjoicGFuZWwiLCJkb2NzIjpbImBOb25lYCBmb3IgT3BhbCdzIGRlZmF1bHRzLiJdLCJ0eXBlIjp7Im9wdGlvbiI6eyJkZWZpbmVkIjp7Im5hbWUiOiJQYW5lbENvbmZpZyJ9fX19XX0seyJuYW1lIjoiUmV2aWV3ZWRQYW5lbCIsImZpZWxkcyI6W3sibmFtZSI6InBhbmVsIiwiZG9jcyI6WyJgTm9uZWAgZm9yIE9wYWwncyBkZWZhdWx0cy4iXSwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiUGFuZWxDb25maWcifX19fSx7Im5hbWUiOiJyZXZpZXciLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJldmlld0NvbmZpZyJ9fX1dfSx7Im5hbWUiOiJUcnVzdGVkQXR0ZXN0ZXIiLCJmaWVsZHMiOlt7Im5hbWUiOiJhdHRlc3QiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkF0dGVzdENvbmZpZyJ9fX1dfV19fSx7Im5hbWUiOiJSb3V0ZVBhcmFtcyIsImRvY3MiOlsiVGhlIHNldHRpbmdzIHRoYXQgYXBwbHkgdG8gZXZlcnkgUXVlc3Rpb24gb24gYSBSb3V0ZS4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiZmVlIiwiZG9jcyI6WyJXaGF0IGNyZWF0aW5nIGEgUXVlc3Rpb24gb24gdGhlIFJvdXRlIGNvc3RzLCBpbiB0aGUgRmVlIG1pbnQncyBtaW5vciIsInVuaXRzLiJdLCJ0eXBlIjoidTY0In1dfX0seyJuYW1lIjoiUm91dGVTZXR0aW5ncyIsImRvY3MiOlsiQSBSb3V0ZSdzIGFjY291bnQsIGF0IHRoZSBQREEgd2l0aCBzZWVkcyBgcm91dGVgIGFuZCB0aGUgUm91dGUncyBieXRlLiBUaGUiLCJBZG1pbiBjcmVhdGVzIG9uZSBmb3IgZWFjaCBSb3V0ZSwgYW5kIGNyZWF0aW9uIG9uIGEgUm91dGUgaXMgcmVmdXNlZCB1bnRpbCIsIml0cyBhY2NvdW50IGV4aXN0cy4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicm91dGUiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlIn19fSx7Im5hbWUiOiJwYXJhbXMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlUGFyYW1zIn19fSx7Im5hbWUiOiJidW1wIiwidHlwZSI6InU4In1dfX0seyJuYW1lIjoiU3BlY2lmaWNhdGlvbiIsImRvY3MiOlsiVGhlIFF1ZXN0aW9uJ3MgU3BlY2lmaWNhdGlvbiBmaWxlIG9uIEFyd2VhdmUuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImFyd2VhdmVfdHJhbnNhY3Rpb25faWQiLCJkb2NzIjpbIlRoZSAzMiBieXRlcyBiZWhpbmQgdGhlIDQzLWNoYXJhY3RlciBiYXNlNjR1cmwgQXJ3ZWF2ZSB0cmFuc2FjdGlvbiBJRC4iXSwidHlwZSI6eyJhcnJheSI6WyJ1OCIsMzJdfX0seyJuYW1lIjoibGVuZ3RoIiwiZG9jcyI6WyJCeXRlIGxlbmd0aC4iXSwidHlwZSI6InUzMiJ9LHsibmFtZSI6InNoYTI1NiIsInR5cGUiOnsiYXJyYXkiOlsidTgiLDMyXX19XX19LHsibmFtZSI6IlZldG9lZCIsImRvY3MiOlsiRW1pdHRlZCB3aGVuIHRoZSBSZXZpZXdlciBWZXRvZXMgYSBRdWVzdGlvbiwgd2hvc2UgQW5zd2VyIGlzIHRoZW4gVm9pZC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In1dfX1dLCJjb25zdGFudHMiOlt7Im5hbWUiOiJDT05GSUdfU0VFRCIsInR5cGUiOiJieXRlcyIsInZhbHVlIjoiWzk5LCAxMTEsIDExMCwgMTAyLCAxMDUsIDEwM10ifSx7Im5hbWUiOiJERUZBVUxUX0FUVEVNUFRfSU5URVJWQUwiLCJkb2NzIjpbIlRoZSBBdHRlbXB0IGludGVydmFsIG9mIGEgUXVlc3Rpb24gY3JlYXRlZCB3aXRob3V0IFBhbmVsIGNvbmZpZ3VyYXRpb24uIl0sInR5cGUiOiJ1NjQiLCJ2YWx1ZSI6IjQzMjAwIn0seyJuYW1lIjoiREVGQVVMVF9NSU5JTVVNX0NPTkZJREVOQ0UiLCJkb2NzIjpbIlRoZSBtaW5pbXVtIGNvbmZpZGVuY2Ugb2YgYSBRdWVzdGlvbiBjcmVhdGVkIHdpdGhvdXQgUGFuZWwgY29uZmlndXJhdGlvbi4iXSwidHlwZSI6InU4IiwidmFsdWUiOiI2NyJ9LHsibmFtZSI6IkZPUldBUkRFUl9BVVRIT1JJVFlfU0VFRCIsImRvY3MiOlsiVGhlIGZpcnN0IHNlZWQgb2YgdGhlIGZvcndhcmRlcidzIGF1dGhvcml0eSBmb3IgT3BhbCwgYSBQREEgb2YgQ2hhaW5saW5rJ3MiLCJmb3J3YXJkZXIgcHJvZ3JhbS4iXSwidHlwZSI6ImJ5dGVzIiwidmFsdWUiOiJbMTAyLCAxMTEsIDExNCwgMTE5LCA5NywgMTE0LCAxMDAsIDEwMSwgMTE0XSJ9LHsibmFtZSI6Ik1BWF9BVFRFTVBUX0lOVEVSVkFMIiwidHlwZSI6InU2NCIsInZhbHVlIjoiODY0MDAwIn0seyJuYW1lIjoiTUFYX0FUVEVNUFRfUkVRVUVTVFMiLCJkb2NzIjpbIkF0dGVtcHQgcmVxdWVzdHMgYSBRdWVzdGlvbiBnZXRzLCByZW5ld2FscyBpbmNsdWRlZC4gVGhlIHJlcXVlc3QgYWZ0ZXIgdGhlIiwibGFzdCBnaXZlcyB0aGUgUXVlc3Rpb24gYSBWb2lkIEFuc3dlciBkZWNpZGVkIGJ5IGBSZXF1ZXN0c0V4Y2VlZGVkYC4iXSwidHlwZSI6InUzMiIsInZhbHVlIjoiMTAifSx7Im5hbWUiOiJNQVhfQ09VTlRFRF9BVFRFTVBUUyIsImRvY3MiOlsiQ291bnRlZCBBdHRlbXB0cyBhIFF1ZXN0aW9uIGdldHMgYmVmb3JlIGl0cyBBbnN3ZXIgaXMgVm9pZC4iXSwidHlwZSI6InU4IiwidmFsdWUiOiIzIn0seyJuYW1lIjoiTUFYX0RFQURMSU5FX0FGVEVSX0FTS19USU1FIiwiZG9jcyI6WyJUaGUgbW9zdCBzZWNvbmRzIGZyb20gdGhlIEFzayB0aW1lIHRvIHRoZSBEZWFkbGluZS4iXSwidHlwZSI6Imk2NCIsInZhbHVlIjoiMzE1MzYwMDAwMCJ9LHsibmFtZSI6Ik1BWF9NSU5JTVVNX0NPTkZJREVOQ0UiLCJkb2NzIjpbIldob2xlIHBlcmNlbnQuIl0sInR5cGUiOiJ1OCIsInZhbHVlIjoiMTAwIn0seyJuYW1lIjoiTUFYX09VVENPTUVfQ09VTlQiLCJ0eXBlIjoidTgiLCJ2YWx1ZSI6IjMyIn0seyJuYW1lIjoiTUFYX1JFVklFV19XSU5ET1ciLCJ0eXBlIjoidTY0IiwidmFsdWUiOiI4NjQwMDAifSx7Im5hbWUiOiJNQVhfU1BFQ0lGSUNBVElPTl9MRU5HVEgiLCJkb2NzIjpbIkJ5dGUgbGVuZ3RoIG9mIHRoZSBsb25nZXN0IFNwZWNpZmljYXRpb24gZmlsZS4gVGhlIHdvcmtmbG93IHB1dHMgdGhlIGZpbGUncyIsInRleHQgaW4gb25lIFBhcmFsbGVsIERlY2lzaW9ucyBxdWVzdGlvbiwgd2hpY2ggUGFyYWxsZWwncyBkb2NzIGNhcCBhdCA1LDAwMCIsImNoYXJhY3RlcnMgKGh0dHBzOi8vZG9jcy5wYXJhbGxlbC5haS9kZWNpc2lvbnMvcXVlc3Rpb24tdHlwZXMpLiJdLCJ0eXBlIjoidTMyIiwidmFsdWUiOiI1MDAwIn0seyJuYW1lIjoiTUlOX0FUVEVNUFRfSU5URVJWQUwiLCJkb2NzIjpbIlRoZSBzaG9ydGVzdCBBdHRlbXB0IGludGVydmFsOiB3aXRoIGl0LCB0aGUgbmV4dCBBdHRlbXB0IGNhbiBiZSByZXF1ZXN0ZWQiLCJhcyBzb29uIGFzIG9uZSBpcyBjb3VudGVkLiJdLCJ0eXBlIjoidTY0IiwidmFsdWUiOiIwIn0seyJuYW1lIjoiTUlOX0RFQURMSU5FX0FGVEVSX0FTS19USU1FIiwiZG9jcyI6WyJUaGUgZmV3ZXN0IHNlY29uZHMgZnJvbSB0aGUgQXNrIHRpbWUgdG8gdGhlIERlYWRsaW5lLiJdLCJ0eXBlIjoiaTY0IiwidmFsdWUiOiIxIn0seyJuYW1lIjoiTUlOX01JTklNVU1fQ09ORklERU5DRSIsImRvY3MiOlsiV2hvbGUgcGVyY2VudC4iXSwidHlwZSI6InU4IiwidmFsdWUiOiI1MSJ9LHsibmFtZSI6Ik1JTl9PVVRDT01FX0NPVU5UIiwidHlwZSI6InU4IiwidmFsdWUiOiIyIn0seyJuYW1lIjoiTUlOX1JFVklFV19XSU5ET1ciLCJkb2NzIjpbIlRoZSBzaG9ydGVzdCBSZXZpZXcgd2luZG93OiB3aXRoIGl0LCBhbiBBbnN3ZXIgaXMgZmluYWwgd2hlbiBpdCBpcyBwb3N0ZWQsIiwic28gdGhlIFJldmlld2VyIGNhbiBvbmx5IFZldG8gd2hpbGUgdGhlIFF1ZXN0aW9uIGlzIFBlbmRpbmcuIl0sInR5cGUiOiJ1NjQiLCJ2YWx1ZSI6IjAifSx7Im5hbWUiOiJNSU5fU1BFQ0lGSUNBVElPTl9MRU5HVEgiLCJkb2NzIjpbIkJ5dGUgbGVuZ3RoIG9mIHRoZSBzaG9ydGVzdCBTcGVjaWZpY2F0aW9uIGZpbGUuIl0sInR5cGUiOiJ1MzIiLCJ2YWx1ZSI6IjEifSx7Im5hbWUiOiJOT19BTlNXRVIiLCJkb2NzIjpbIlRoZSBBbnN3ZXIgYnl0ZSB0aGUgd29ya2Zsb3cgcmVwb3J0cyB3aGVuIGEgY291bnRlZCBBdHRlbXB0IGdpdmVzIG5vIEFuc3dlci4iLCJPcGFsIHJlYWRzIGFueSBieXRlIGF0IG9yIGFib3ZlIHRoZSBRdWVzdGlvbidzIE91dGNvbWUgY291bnQgdGhlIHNhbWUgd2F5LiJdLCJ0eXBlIjoidTgiLCJ2YWx1ZSI6IjI1NSJ9LHsibmFtZSI6IlFVRVNUSU9OX1NFRUQiLCJ0eXBlIjoiYnl0ZXMiLCJ2YWx1ZSI6IlsxMTMsIDExNywgMTAxLCAxMTUsIDExNiwgMTA1LCAxMTEsIDExMF0ifSx7Im5hbWUiOiJSRU5FV0FMX0RFTEFZIiwiZG9jcyI6WyJTZWNvbmRzIGFuIEF0dGVtcHQgcmVxdWVzdCBzdGF5cyBvcGVuIHdpdGhvdXQgYSByZXBvcnQuIEFmdGVyIHRoYXQsIGFueW9uZSIsImNhbiByZW5ldyBpdCB3aXRoIGEgbmV3IHJlcXVlc3QgbnVtYmVyLCB3aGljaCBjb3VudHMgbm8gQXR0ZW1wdC4gQSByZXF1ZXN0IiwiZ29lcyB3aXRob3V0IGEgcmVwb3J0IHdoZW4gaXRzIHJ1biBzdG9wcyBiZWZvcmUgcmVwb3J0aW5nLiJdLCJ0eXBlIjoiaTY0IiwidmFsdWUiOiI2MCJ9LHsibmFtZSI6IlJPVVRFX1NFRUQiLCJkb2NzIjpbIlRoZSBmaXJzdCBzZWVkIG9mIGEgUm91dGUncyBhY2NvdW50LiBUaGUgc2Vjb25kIGlzIHRoZSBSb3V0ZSdzIGJ5dGUuIl0sInR5cGUiOiJieXRlcyIsInZhbHVlIjoiWzExNCwgMTExLCAxMTcsIDExNiwgMTAxXSJ9XX0='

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

export type RouteConfig =
  | { __kind: 'IndependentPanel'; panel: PanelConfig | null }
  | { __kind: 'ReviewedPanel'; panel: PanelConfig | null; review: ReviewConfig }
  | { __kind: 'TrustedAttester'; attest: AttestConfig }

export const routeConfigCodec = getDiscriminatedUnionCodec([
  ['IndependentPanel', getStructCodec([
    ['panel', getNullableCodec(panelConfigCodec)],
  ])],
  ['ReviewedPanel', getStructCodec([
    ['panel', getNullableCodec(panelConfigCodec)],
    ['review', reviewConfigCodec],
  ])],
  ['TrustedAttester', getStructCodec([
    ['attest', attestConfigCodec],
  ])],
])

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
  route: RouteConfig
  id: bigint
  specification: Specification
  outcomeCount: number
  askTime: bigint
  deadline: bigint
  attempts: Attempts | null
  answer: Answer | null
  decidedBy: Decider | null
  postedAt: bigint | null
  finalAt: bigint | null
  bump: number
}

export const questionCodec = getStructCodec([
  ['creator', getAddressCodec()],
  ['state', questionStateCodec],
  ['route', routeConfigCodec],
  ['id', getU64Codec()],
  ['specification', specificationCodec],
  ['outcomeCount', getU8Codec()],
  ['askTime', getI64Codec()],
  ['deadline', getI64Codec()],
  ['attempts', getNullableCodec(attemptsCodec)],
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

export type Report =
  | { __kind: 'AttemptResult'; requestNumber: number; answer: number }
  | { __kind: 'UncountedRun'; requestNumber: number }

export const reportCodec = getDiscriminatedUnionCodec([
  ['AttemptResult', getStructCodec([
    ['requestNumber', getU32Codec()],
    ['answer', getU8Codec()],
  ])],
  ['UncountedRun', getStructCodec([
    ['requestNumber', getU32Codec()],
  ])],
])

export type ReportAccepted = {
  question: Address
  report: Report
}

export const reportAcceptedCodec = getStructCodec([
  ['question', getAddressCodec()],
  ['report', reportCodec],
])

export enum Route {
  IndependentPanel = 0,
  ReviewedPanel = 1,
  TrustedAttester = 2,
}

export const routeCodec = getEnumCodec(Route)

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

export const EVENT_REPORT_ACCEPTED_DISCRIMINATOR = new Uint8Array([145, 20, 109, 239, 250, 220, 112, 36])

/**
 * Decodes raw ReportAccepted event data (with its 8-byte discriminator) into ReportAccepted.
 */
export const decodeReportAcceptedEvent = (data: Uint8Array): ReportAccepted =>
  reportAcceptedCodec.decode(expectDiscriminator('event ReportAccepted', EVENT_REPORT_ACCEPTED_DISCRIMINATOR, data)) as ReportAccepted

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

export const parseAnyEvent = (data: Uint8Array): AnswerPosted | AttemptRequested | Finalized | Overruled | ReportAccepted | Vetoed => {
  const disc = data.subarray(0, DISCRIMINATOR_SIZE)
  const matches = (expected: Uint8Array) => expected.every((b, i) => disc[i] === b)
  if (matches(EVENT_ANSWER_POSTED_DISCRIMINATOR)) return decodeAnswerPostedEvent(data)
  if (matches(EVENT_ATTEMPT_REQUESTED_DISCRIMINATOR)) return decodeAttemptRequestedEvent(data)
  if (matches(EVENT_FINALIZED_DISCRIMINATOR)) return decodeFinalizedEvent(data)
  if (matches(EVENT_OVERRULED_DISCRIMINATOR)) return decodeOverruledEvent(data)
  if (matches(EVENT_REPORT_ACCEPTED_DISCRIMINATOR)) return decodeReportAcceptedEvent(data)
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
 * Optional filter values for ReportAccepted log triggers. Set fields in one row to
 * AND those predicates. Multiple rows are OR alternatives, but current trigger
 * configuration supports only a single row. Leave unset for wildcard. Only top-level
 * scalar fields with supported subkey encodings are auto-filterable — nested
 * structs, vecs, arrays, bool, u128, and i128 need a manual SubkeyConfig.
 */
export type ReportAcceptedFilters = {
  question?: Address | null
}

export const encodeReportAcceptedSubkeys = (filters: ReportAcceptedFilters[]): SolanaSubkeyConfigJson[] => {
  if (filters.length > 1) {
    throw new Error('multiple filter rows are not supported for ReportAccepted; provide a single filter row')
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

  writeReportFromReportAccepted(
    runtime: Runtime<unknown>,
    input: ReportAccepted,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(reportAcceptedCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromReportAccepteds(
    runtime: Runtime<unknown>,
    inputs: ReportAccepted[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(reportAcceptedCodec.encode(input))),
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
   * Registers a typed log trigger for ReportAccepted events. The trigger
   * output is adapted to the decoded ReportAccepted data alongside the raw log.
   * Pass opts.cpi for events emitted via Anchor's emit_cpi!.
   */
  logTriggerReportAcceptedLog(
    filterName: string,
    filters: ReportAcceptedFilters[] = [],
    opts?: SolanaLogTriggerOptions,
  ): Trigger<SolanaLog, SolanaDecodedLog<ReportAccepted>> {
    const config: SolanaFilterLogTriggerRequestJson = {
      name: filterName,
      address: bytesToBase64(this.programId),
      eventName: 'ReportAccepted',
      contractIdlJson: OPAL_IDL_BASE64,
      subkeys: encodeReportAcceptedSubkeys(filters),
    }
    if (opts?.cpi) {
      config.cpiFilterConfig = anchorCPILogTriggerConfig(this.programId)
    }
    return adaptTrigger(this.client.logTrigger(config), (log) => ({
      log,
      data: decodeReportAcceptedEvent(log.data),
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
