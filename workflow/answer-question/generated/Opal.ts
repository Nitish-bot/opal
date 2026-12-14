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
  getU16Codec,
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

export const OPAL_IDL = {"address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji","metadata":{"name":"opal","version":"0.1.0","spec":"0.1.0","description":"Opal answers Questions for markets on Solana"},"instructions":[{"name":"add_panel_member","discriminator":[88,27,53,176,132,252,89,5],"accounts":[{"name":"admin","signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}}],"args":[{"name":"name","type":{"array":["u8",32]}}]},{"name":"attest","discriminator":[83,148,120,119,144,139,117,160],"accounts":[{"name":"attester","docs":["The Question's Attester, which may sign through a CPI."],"signer":true},{"name":"question","writable":true}],"args":[{"name":"answer","type":{"defined":{"name":"Answer"}}}]},{"name":"create_question","discriminator":[222,74,49,30,160,220,179,27],"accounts":[{"name":"creator","docs":["The Integrator's program, a PDA it controls, or any other signer."],"signer":true},{"name":"payer","writable":true,"signer":true},{"name":"question","writable":true,"pda":{"seeds":[{"kind":"const","value":[113,117,101,115,116,105,111,110]},{"kind":"account","path":"creator"},{"kind":"arg","path":"id"}]}},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","docs":["The account of the Question's Route, which holds its Fee. Opal creates","each at the PDA for its Route, so the handler only checks which Route","it is for."]},{"name":"fee_mint"},{"name":"payer_token_account","writable":true},{"name":"treasury","writable":true},{"name":"token_program","address":"TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"id","type":"u64"},{"name":"question_config","type":{"defined":{"name":"QuestionConfig"}}},{"name":"route","type":{"defined":{"name":"RouteConfig"}}}]},{"name":"finalize","discriminator":[171,61,218,56,127,115,12,217],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"initialize_config","discriminator":[208,127,21,1,194,190,196,70],"accounts":[{"name":"upgrade_authority","writable":true,"signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"program","address":"9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji"},{"name":"program_data"},{"name":"treasury"},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}}]},{"name":"initialize_route_settings","discriminator":[53,26,136,41,146,204,156,46],"accounts":[{"name":"admin","writable":true,"signer":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","writable":true},{"name":"system_program","address":"11111111111111111111111111111111"}],"args":[{"name":"route","type":{"defined":{"name":"Route"}}},{"name":"params","type":{"defined":{"name":"RouteParams"}}}]},{"name":"on_report","docs":["Receives a report from Chainlink's forwarder, which calls it by Anchor's","discriminator for the name `on_report`."],"discriminator":[214,173,18,221,173,148,151,208],"accounts":[{"name":"forwarder_state"},{"name":"forwarder_authority","docs":["The forwarder's authority for Opal, a PDA that only the forwarder can","sign for."],"signer":true},{"name":"question","writable":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}}],"args":[{"name":"metadata","type":"bytes"},{"name":"report","type":"bytes"}]},{"name":"overrule","discriminator":[45,112,237,150,209,83,76,127],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[{"name":"outcome","type":"u8"}]},{"name":"request_attempt","discriminator":[52,201,65,190,198,238,93,115],"accounts":[{"name":"question","writable":true}],"args":[]},{"name":"set_default_panel_members","discriminator":[115,208,0,49,180,14,105,88],"accounts":[{"name":"admin","signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}}],"args":[{"name":"default_panel_members","type":"u32"}]},{"name":"set_panel_member_open","discriminator":[55,211,82,160,116,122,67,52],"accounts":[{"name":"admin","signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}}],"args":[{"name":"slot","type":"u8"},{"name":"open","type":"bool"}]},{"name":"update_config","discriminator":[29,158,252,191,10,83,219,99],"accounts":[{"name":"admin","signer":true},{"name":"config","writable":true,"pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"treasury"}],"args":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}}]},{"name":"update_route_settings","discriminator":[26,25,82,205,134,86,76,237],"accounts":[{"name":"admin","signer":true},{"name":"config","pda":{"seeds":[{"kind":"const","value":[99,111,110,102,105,103]}]}},{"name":"route_settings","writable":true}],"args":[{"name":"params","type":{"defined":{"name":"RouteParams"}}}]},{"name":"veto","discriminator":[190,152,69,226,61,150,107,215],"accounts":[{"name":"reviewer","signer":true},{"name":"question","writable":true}],"args":[]},{"name":"void_after_deadline","discriminator":[193,216,161,42,22,228,160,254],"accounts":[{"name":"question","writable":true}],"args":[]}],"accounts":[{"name":"Config","discriminator":[155,12,170,224,30,250,204,130]},{"name":"Question","discriminator":[111,22,150,220,181,122,118,127]},{"name":"RouteSettings","discriminator":[67,90,251,9,183,196,240,28]}],"events":[{"name":"AnswerPosted","discriminator":[243,13,89,129,82,91,239,41]},{"name":"AttemptRequested","discriminator":[70,204,5,108,173,181,183,62]},{"name":"Finalized","discriminator":[4,77,242,80,20,152,247,252]},{"name":"Overruled","discriminator":[39,183,13,159,155,250,26,179]},{"name":"ReportAccepted","discriminator":[145,20,109,239,250,220,112,36]},{"name":"Vetoed","discriminator":[68,12,174,48,226,126,86,56]}],"errors":[{"code":6000,"name":"NotUpgradeAuthority","msg":"Only the program's upgrade authority can initialize the Config"},{"code":6001,"name":"NotAdmin","msg":"Only the Admin can update the Config or a Route's account"},{"code":6002,"name":"Overflow","msg":"A time, duration or count is too large"},{"code":6003,"name":"BeforeAskTime","msg":"The Question's Ask time hasn't come"},{"code":6004,"name":"AtOrAfterDeadline","msg":"The Question's Deadline has been reached"},{"code":6005,"name":"QuestionNotPending","msg":"The Question isn't Pending"},{"code":6006,"name":"AttemptIntervalNotPassed","msg":"The Question's Attempt interval hasn't passed since its last counted Attempt"},{"code":6007,"name":"RequestStillOpen","msg":"Another Attempt request is still open"},{"code":6008,"name":"BeforeDeadline","msg":"A Question can't be voided before its Deadline"},{"code":6009,"name":"WrongForwarderState","msg":"The report didn't come from the forwarder state in the Config"},{"code":6010,"name":"WrongForwarderAuthority","msg":"The report wasn't signed by the forwarder's authority for Opal"},{"code":6011,"name":"InvalidReportMetadata","msg":"The report's metadata isn't the 64 bytes CRE sends"},{"code":6012,"name":"WrongWorkflowOwner","msg":"The report came from a workflow owner the Config doesn't trust"},{"code":6013,"name":"WrongWorkflowName","msg":"The report came from a workflow name the Config doesn't trust"},{"code":6014,"name":"InvalidReport","msg":"The report isn't a valid Report for this Question"},{"code":6015,"name":"InvalidOutcomeCount","msg":"The Question's Outcome count is out of range"},{"code":6016,"name":"InvalidSpecificationLength","msg":"The Specification's byte length is out of range"},{"code":6017,"name":"InvalidDeadline","msg":"The Deadline is out of range"},{"code":6018,"name":"InvalidAttemptInterval","msg":"The Attempt interval is out of range"},{"code":6019,"name":"InvalidMinimumConfidence","msg":"The minimum confidence is out of range"},{"code":6020,"name":"InvalidPanelMemberName","msg":"The Panel member name must be a non-empty zero-padded lowercase slug"},{"code":6021,"name":"PanelMemberSlotsFull","msg":"All Panel member slots in the Config are full"},{"code":6022,"name":"DuplicatePanelMemberName","msg":"That Panel member name is already in the Config"},{"code":6023,"name":"UnusedPanelMemberSlot","msg":"That Panel member slot is unused"},{"code":6024,"name":"PanelMemberInDefaults","msg":"Cannot close a Panel member while it is in the Config's defaults"},{"code":6025,"name":"InvalidPanelMembers","msg":"The Panel members must select 1 to 5 used and open slots"},{"code":6026,"name":"InvalidThreshold","msg":"The Panel Threshold must be from a majority up to the number of members"},{"code":6027,"name":"InvalidReviewWindow","msg":"The Review window is out of range"},{"code":6028,"name":"NoReviewStep","msg":"The Question's Route has no Review Step"},{"code":6029,"name":"NoPanelStep","msg":"The Question's Route has no Panel Step"},{"code":6030,"name":"NotReviewer","msg":"Only the Question's Reviewer can Veto or Overrule it"},{"code":6031,"name":"AnswerFinal","msg":"The Question's Answer is final"},{"code":6032,"name":"QuestionNotAnswered","msg":"The Question isn't Answered"},{"code":6033,"name":"OverruleNotAllowed","msg":"The Question's Reviewer isn't allowed to Overrule"},{"code":6034,"name":"InvalidOutcome","msg":"The Question has no Outcome at that index"},{"code":6035,"name":"ReviewWindowOpen","msg":"The Question's Review window hasn't ended"},{"code":6036,"name":"NoAttestStep","msg":"The Question's Route has no Attest Step"},{"code":6037,"name":"NotAttester","msg":"Only the Question's Attester can post its Answer"},{"code":6038,"name":"AskTimeInPast","msg":"The Ask time is in the past"},{"code":6039,"name":"WrongRouteSettings","msg":"The Route account is another Route's"}],"types":[{"name":"Answer","docs":["A Question's Answer: one of its Outcomes, or Void."],"type":{"kind":"enum","variants":[{"name":"Outcome","fields":["u8"]},{"name":"Void"}]}},{"name":"AnswerPosted","type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"answer","type":{"defined":{"name":"Answer"}}},{"name":"decided_by","type":{"defined":{"name":"Decider"}}}]}},{"name":"AttemptRequested","docs":["Emitted when anyone requests an Attempt. The CRE workflow's Solana log","trigger starts one run for each."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"request_number","type":"u32"}]}},{"name":"Attempts","docs":["A Question's Attempts and Attempt requests."],"type":{"kind":"struct","fields":[{"name":"counted","type":"u8"},{"name":"request_number","docs":["The number of the latest Attempt request, or 0 before the first."],"type":"u32"},{"name":"requested_at","docs":["When the open Attempt request was made, or `None` if no request is open."],"type":{"option":"i64"}},{"name":"last_counted_at","type":{"option":"i64"}}]}},{"name":"AttestConfig","docs":["The Attest configuration on a Route with an Attest Step."],"type":{"kind":"struct","fields":[{"name":"attester","docs":["The address that posts the Answer, signing directly or through a CPI.","Opal checks nothing about its Answer but that it names an Outcome or","Void: checking the Specification's rules is up to the Attester."],"type":"pubkey"}]}},{"name":"Config","type":{"kind":"struct","fields":[{"name":"params","type":{"defined":{"name":"ConfigParams"}}},{"name":"panel_members","type":{"array":[{"defined":{"name":"PanelMember"}},32]}},{"name":"default_panel_members","type":"u32"},{"name":"bump","type":"u8"},{"name":"reserved","type":{"array":["u8",64]}}]}},{"name":"ConfigParams","type":{"kind":"struct","fields":[{"name":"admin","type":"pubkey"},{"name":"fee_mint","docs":["The mint of every Route's Fee."],"type":"pubkey"},{"name":"treasury","docs":["Token account of `fee_mint` that receives Fees."],"type":"pubkey"},{"name":"forwarder_program","type":"pubkey"},{"name":"forwarder_state","type":"pubkey"},{"name":"workflow_owner","type":{"array":["u8",20]}},{"name":"workflow_name","type":{"array":["u8",10]}}]}},{"name":"Decider","type":{"kind":"enum","variants":[{"name":"Panel"},{"name":"Reviewer"},{"name":"AttemptsExceeded"},{"name":"DeadlineExceeded"},{"name":"Attester"},{"name":"RequestsExceeded"}]}},{"name":"Finalized","docs":["Emitted when anyone records an Answered Question as Resolved after its","Review window has ended."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}},{"name":"MemberPick","docs":["A single Panel member's pick in an `AttemptResult` report."],"type":{"kind":"enum","variants":[{"name":"Outcome","fields":[{"name":"index","type":"u8"},{"name":"confidence","type":"u16"}]},{"name":"Unknown"},{"name":"Failed"}]}},{"name":"Overruled","docs":["Emitted when the Reviewer Overrules a Question, whose Answer is then the","Outcome at index `outcome`."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"outcome","type":"u8"}]}},{"name":"PanelConfig","docs":["The Panel configuration on a Route with a Panel Step. A Question created","without one gets Opal's defaults filled in at creation, so its Panel","configuration stays fixed for its lifetime."],"type":{"kind":"struct","fields":[{"name":"attempt_interval","docs":["Seconds between counted Attempts, from `MIN_ATTEMPT_INTERVAL` to","`MAX_ATTEMPT_INTERVAL`."],"type":"u64"},{"name":"minimum_confidence","docs":["Basis points, from `MIN_MINIMUM_CONFIDENCE` to `MAX_MINIMUM_CONFIDENCE`."],"type":"u16"},{"name":"members","docs":["Bitmask of selected slots in the Config's Panel member list."],"type":"u32"},{"name":"threshold","docs":["Picks at or above `minimum_confidence` needed for an Outcome to win,","from a majority of selected members up to all of them."],"type":"u8"}]}},{"name":"PanelMember","type":{"kind":"struct","fields":[{"name":"name","docs":["Non-empty ASCII slug (`a-z`, `0-9`, `-`), right-padded with zero bytes.","An all-zero name marks an unused slot."],"type":{"array":["u8",32]}},{"name":"open","type":"bool"}]}},{"name":"Question","docs":["A Question, at the PDA with seeds `question`, its creator and the creator's","64-bit ID. The creator, the state and the Route come first, at fixed","offsets, so indexers can filter on them: the Route's byte is the first byte","of `route`."],"type":{"kind":"struct","fields":[{"name":"creator","type":"pubkey"},{"name":"state","type":{"defined":{"name":"QuestionState"}}},{"name":"route","type":{"defined":{"name":"RouteConfig"}}},{"name":"id","type":"u64"},{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","type":"i64"},{"name":"attempts","docs":["`Some` if the Route has a Panel Step."],"type":{"option":{"defined":{"name":"Attempts"}}}},{"name":"answer","docs":["`None` while Pending."],"type":{"option":{"defined":{"name":"Answer"}}}},{"name":"decided_by","type":{"option":{"defined":{"name":"Decider"}}}},{"name":"posted_at","type":{"option":"i64"}},{"name":"final_at","docs":["When the Answer becomes final, so the Integrator can settle once","`final_at <= now`. `None` while Pending."],"type":{"option":"i64"}},{"name":"bump","type":"u8"}]}},{"name":"QuestionConfig","docs":["What an Integrator chooses for a Question on every Route."],"type":{"kind":"struct","fields":[{"name":"specification","type":{"defined":{"name":"Specification"}}},{"name":"outcome_count","type":"u8"},{"name":"ask_time","type":"i64"},{"name":"deadline","docs":["Defaults to 7 days after the Ask time."],"type":{"option":"i64"}}]}},{"name":"QuestionState","type":{"kind":"enum","variants":[{"name":"Pending"},{"name":"Answered"},{"name":"Resolved"}]}},{"name":"Report","docs":["What the workflow reports for an Attempt request, through Chainlink's","forwarder."],"type":{"kind":"enum","variants":[{"name":"AttemptResult","fields":[{"name":"request_number","type":"u32"},{"name":"picks","type":{"vec":{"defined":{"name":"MemberPick"}}}}]},{"name":"SpecificationRejected","fields":[{"name":"request_number","type":"u32"}]},{"name":"UncountedRun","fields":[{"name":"request_number","type":"u32"}]}]}},{"name":"ReportAccepted","docs":["Emitted when Opal accepts a report for a Question's open Attempt request:","an Attempt result, a Specification rejected, or an Uncounted run."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"},{"name":"report","type":{"defined":{"name":"Report"}}}]}},{"name":"ReviewConfig","docs":["The Review configuration on a Route with a Review Step."],"type":{"kind":"struct","fields":[{"name":"reviewer","type":"pubkey"},{"name":"reviewer_can_overrule","type":"bool"},{"name":"review_window","docs":["Seconds after the Answer is posted during which the Reviewer can act,","from `MIN_REVIEW_WINDOW` to `MAX_REVIEW_WINDOW`."],"type":"u64"}]}},{"name":"Route","docs":["How a Question gets its Answer, without the configuration of its Steps.","Its byte seeds the Route's account."],"type":{"kind":"enum","variants":[{"name":"IndependentPanel"},{"name":"ReviewedPanel"},{"name":"TrustedAttester"}]}},{"name":"RouteConfig","docs":["A Route with the configuration of each of its Steps. The Integrator passes","it to `create_question`, and the Question stores it as passed. Its variants","keep `Route`'s order, so its first byte is the Route's byte."],"type":{"kind":"enum","variants":[{"name":"IndependentPanel","fields":[{"name":"panel","docs":["`None` for Opal's defaults."],"type":{"option":{"defined":{"name":"PanelConfig"}}}}]},{"name":"ReviewedPanel","fields":[{"name":"panel","docs":["`None` for Opal's defaults."],"type":{"option":{"defined":{"name":"PanelConfig"}}}},{"name":"review","type":{"defined":{"name":"ReviewConfig"}}}]},{"name":"TrustedAttester","fields":[{"name":"attest","type":{"defined":{"name":"AttestConfig"}}}]}]}},{"name":"RouteParams","docs":["The settings that apply to every Question on a Route."],"type":{"kind":"struct","fields":[{"name":"fee","docs":["What creating a Question on the Route costs, in the Fee mint's minor","units."],"type":"u64"}]}},{"name":"RouteSettings","docs":["A Route's account, at the PDA with seeds `route` and the Route's byte. The","Admin creates one for each Route, and creation on a Route is refused until","its account exists."],"type":{"kind":"struct","fields":[{"name":"route","type":{"defined":{"name":"Route"}}},{"name":"params","type":{"defined":{"name":"RouteParams"}}},{"name":"bump","type":"u8"},{"name":"reserved","type":{"array":["u8",64]}}]}},{"name":"Specification","docs":["The Question's Specification file on Arweave."],"type":{"kind":"struct","fields":[{"name":"arweave_transaction_id","docs":["The 32 bytes behind the 43-character base64url Arweave transaction ID."],"type":{"array":["u8",32]}},{"name":"length","docs":["Byte length."],"type":"u32"},{"name":"sha256","type":{"array":["u8",32]}}]}},{"name":"Vetoed","docs":["Emitted when the Reviewer Vetoes a Question, whose Answer is then Void."],"type":{"kind":"struct","fields":[{"name":"question","type":"pubkey"}]}}],"constants":[{"name":"CONFIG_SEED","type":"bytes","value":"[99, 111, 110, 102, 105, 103]"},{"name":"DEFAULT_ATTEMPT_INTERVAL","docs":["The Attempt interval of a Question created without Panel configuration."],"type":"u64","value":"43200"},{"name":"DEFAULT_MINIMUM_CONFIDENCE","docs":["The minimum confidence of a Question created without Panel configuration,","in basis points."],"type":"u16","value":"6700"},{"name":"FORWARDER_AUTHORITY_SEED","docs":["The first seed of the forwarder's authority for Opal, a PDA of Chainlink's","forwarder program."],"type":"bytes","value":"[102, 111, 114, 119, 97, 114, 100, 101, 114]"},{"name":"MAX_ATTEMPT_INTERVAL","type":"u64","value":"864000"},{"name":"MAX_ATTEMPT_REQUESTS","docs":["Attempt requests a Question gets, renewals included. The request after the","last gives the Question a Void Answer decided by `RequestsExceeded`."],"type":"u32","value":"10"},{"name":"MAX_COUNTED_ATTEMPTS","docs":["Counted Attempts a Question gets before its Answer is Void."],"type":"u8","value":"3"},{"name":"MAX_DEADLINE_AFTER_ASK_TIME","docs":["The most seconds from the Ask time to the Deadline."],"type":"i64","value":"3153600000"},{"name":"MAX_MINIMUM_CONFIDENCE","docs":["Basis points."],"type":"u16","value":"10000"},{"name":"MAX_OUTCOME_COUNT","type":"u8","value":"32"},{"name":"MAX_PANEL_MEMBERS","docs":["Maximum number of Panel members a Question can select."],"type":"u8","value":"5"},{"name":"MAX_REVIEW_WINDOW","type":"u64","value":"864000"},{"name":"MAX_SPECIFICATION_LENGTH","docs":["Byte length of the longest Specification file. Keeps the rendered question","well under Parallel Decisions' and Exa Decisions' 5,000-character limits","after adding the guard prompt and formatting."],"type":"u32","value":"3200"},{"name":"MIN_ATTEMPT_INTERVAL","docs":["The shortest Attempt interval: with it, the next Attempt can be requested","as soon as one is counted."],"type":"u64","value":"0"},{"name":"MIN_DEADLINE_AFTER_ASK_TIME","docs":["The fewest seconds from the Ask time to the Deadline."],"type":"i64","value":"1"},{"name":"MIN_MINIMUM_CONFIDENCE","docs":["Basis points."],"type":"u16","value":"5100"},{"name":"MIN_OUTCOME_COUNT","type":"u8","value":"2"},{"name":"MIN_REVIEW_WINDOW","docs":["The shortest Review window: with it, an Answer is final when it is posted,","so the Reviewer can only Veto while the Question is Pending."],"type":"u64","value":"0"},{"name":"MIN_SPECIFICATION_LENGTH","docs":["Byte length of the shortest Specification file."],"type":"u32","value":"1"},{"name":"PANEL_MEMBER_NAME_LENGTH","docs":["Byte length of a Panel member's slug name in the Config."],"type":"u8","value":"32"},{"name":"PANEL_MEMBER_SLOTS","docs":["Number of Panel member slots stored in the Config."],"type":"u8","value":"32"},{"name":"QUESTION_SEED","type":"bytes","value":"[113, 117, 101, 115, 116, 105, 111, 110]"},{"name":"RENEWAL_DELAY","docs":["Seconds an Attempt request stays open without a report. After that, anyone","can renew it with a new request number, which counts no Attempt. A request","goes without a report when its run stops before reporting."],"type":"i64","value":"60"},{"name":"ROUTE_SEED","docs":["The first seed of a Route's account. The second is the Route's byte."],"type":"bytes","value":"[114, 111, 117, 116, 101]"}]} as const

// Base64 of the compact IDL JSON, passed to log triggers as contractIdlJson.
const OPAL_IDL_BASE64 = 'eyJhZGRyZXNzIjoiOWlNZTh5dkVpaXhUVGN4cEphRldrNVNBTGFQb1hmZUcyTXRvVmQ0Q1dRamkiLCJtZXRhZGF0YSI6eyJuYW1lIjoib3BhbCIsInZlcnNpb24iOiIwLjEuMCIsInNwZWMiOiIwLjEuMCIsImRlc2NyaXB0aW9uIjoiT3BhbCBhbnN3ZXJzIFF1ZXN0aW9ucyBmb3IgbWFya2V0cyBvbiBTb2xhbmEifSwiaW5zdHJ1Y3Rpb25zIjpbeyJuYW1lIjoiYWRkX3BhbmVsX21lbWJlciIsImRpc2NyaW1pbmF0b3IiOls4OCwyNyw1MywxNzYsMTMyLDI1Miw4OSw1XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJhZG1pbiIsInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoiY29uZmlnIiwid3JpdGFibGUiOnRydWUsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX1dLCJhcmdzIjpbeyJuYW1lIjoibmFtZSIsInR5cGUiOnsiYXJyYXkiOlsidTgiLDMyXX19XX0seyJuYW1lIjoiYXR0ZXN0IiwiZGlzY3JpbWluYXRvciI6WzgzLDE0OCwxMjAsMTE5LDE0NCwxMzksMTE3LDE2MF0sImFjY291bnRzIjpbeyJuYW1lIjoiYXR0ZXN0ZXIiLCJkb2NzIjpbIlRoZSBRdWVzdGlvbidzIEF0dGVzdGVyLCB3aGljaCBtYXkgc2lnbiB0aHJvdWdoIGEgQ1BJLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9XSwiYXJncyI6W3sibmFtZSI6ImFuc3dlciIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQW5zd2VyIn19fV19LHsibmFtZSI6ImNyZWF0ZV9xdWVzdGlvbiIsImRpc2NyaW1pbmF0b3IiOlsyMjIsNzQsNDksMzAsMTYwLDIyMCwxNzksMjddLCJhY2NvdW50cyI6W3sibmFtZSI6ImNyZWF0b3IiLCJkb2NzIjpbIlRoZSBJbnRlZ3JhdG9yJ3MgcHJvZ3JhbSwgYSBQREEgaXQgY29udHJvbHMsIG9yIGFueSBvdGhlciBzaWduZXIuIl0sInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoicGF5ZXIiLCJ3cml0YWJsZSI6dHJ1ZSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbMTEzLDExNywxMDEsMTE1LDExNiwxMDUsMTExLDExMF19LHsia2luZCI6ImFjY291bnQiLCJwYXRoIjoiY3JlYXRvciJ9LHsia2luZCI6ImFyZyIsInBhdGgiOiJpZCJ9XX19LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX0seyJuYW1lIjoicm91dGVfc2V0dGluZ3MiLCJkb2NzIjpbIlRoZSBhY2NvdW50IG9mIHRoZSBRdWVzdGlvbidzIFJvdXRlLCB3aGljaCBob2xkcyBpdHMgRmVlLiBPcGFsIGNyZWF0ZXMiLCJlYWNoIGF0IHRoZSBQREEgZm9yIGl0cyBSb3V0ZSwgc28gdGhlIGhhbmRsZXIgb25seSBjaGVja3Mgd2hpY2ggUm91dGUiLCJpdCBpcyBmb3IuIl19LHsibmFtZSI6ImZlZV9taW50In0seyJuYW1lIjoicGF5ZXJfdG9rZW5fYWNjb3VudCIsIndyaXRhYmxlIjp0cnVlfSx7Im5hbWUiOiJ0cmVhc3VyeSIsIndyaXRhYmxlIjp0cnVlfSx7Im5hbWUiOiJ0b2tlbl9wcm9ncmFtIiwiYWRkcmVzcyI6IlRva2Vua2VnUWZlWnlpTndBSmJOYkdLUEZYQ1d1QnZmOVNzNjIzVlE1REEifSx7Im5hbWUiOiJzeXN0ZW1fcHJvZ3JhbSIsImFkZHJlc3MiOiIxMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMSJ9XSwiYXJncyI6W3sibmFtZSI6ImlkIiwidHlwZSI6InU2NCJ9LHsibmFtZSI6InF1ZXN0aW9uX2NvbmZpZyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUXVlc3Rpb25Db25maWcifX19LHsibmFtZSI6InJvdXRlIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJSb3V0ZUNvbmZpZyJ9fX1dfSx7Im5hbWUiOiJmaW5hbGl6ZSIsImRpc2NyaW1pbmF0b3IiOlsxNzEsNjEsMjE4LDU2LDEyNywxMTUsMTIsMjE3XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOltdfSx7Im5hbWUiOiJpbml0aWFsaXplX2NvbmZpZyIsImRpc2NyaW1pbmF0b3IiOlsyMDgsMTI3LDIxLDEsMTk0LDE5MCwxOTYsNzBdLCJhY2NvdW50cyI6W3sibmFtZSI6InVwZ3JhZGVfYXV0aG9yaXR5Iiwid3JpdGFibGUiOnRydWUsInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoiY29uZmlnIiwid3JpdGFibGUiOnRydWUsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX0seyJuYW1lIjoicHJvZ3JhbSIsImFkZHJlc3MiOiI5aU1lOHl2RWlpeFRUY3hwSmFGV2s1U0FMYVBvWGZlRzJNdG9WZDRDV1FqaSJ9LHsibmFtZSI6InByb2dyYW1fZGF0YSJ9LHsibmFtZSI6InRyZWFzdXJ5In0seyJuYW1lIjoic3lzdGVtX3Byb2dyYW0iLCJhZGRyZXNzIjoiMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTEifV0sImFyZ3MiOlt7Im5hbWUiOiJwYXJhbXMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkNvbmZpZ1BhcmFtcyJ9fX1dfSx7Im5hbWUiOiJpbml0aWFsaXplX3JvdXRlX3NldHRpbmdzIiwiZGlzY3JpbWluYXRvciI6WzUzLDI2LDEzNiw0MSwxNDYsMjA0LDE1Niw0Nl0sImFjY291bnRzIjpbeyJuYW1lIjoiYWRtaW4iLCJ3cml0YWJsZSI6dHJ1ZSwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJjb25maWciLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbOTksMTExLDExMCwxMDIsMTA1LDEwM119XX19LHsibmFtZSI6InJvdXRlX3NldHRpbmdzIiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6InN5c3RlbV9wcm9ncmFtIiwiYWRkcmVzcyI6IjExMTExMTExMTExMTExMTExMTExMTExMTExMTExMTExIn1dLCJhcmdzIjpbeyJuYW1lIjoicm91dGUiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlIn19fSx7Im5hbWUiOiJwYXJhbXMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlUGFyYW1zIn19fV19LHsibmFtZSI6Im9uX3JlcG9ydCIsImRvY3MiOlsiUmVjZWl2ZXMgYSByZXBvcnQgZnJvbSBDaGFpbmxpbmsncyBmb3J3YXJkZXIsIHdoaWNoIGNhbGxzIGl0IGJ5IEFuY2hvcidzIiwiZGlzY3JpbWluYXRvciBmb3IgdGhlIG5hbWUgYG9uX3JlcG9ydGAuIl0sImRpc2NyaW1pbmF0b3IiOlsyMTQsMTczLDE4LDIyMSwxNzMsMTQ4LDE1MSwyMDhdLCJhY2NvdW50cyI6W3sibmFtZSI6ImZvcndhcmRlcl9zdGF0ZSJ9LHsibmFtZSI6ImZvcndhcmRlcl9hdXRob3JpdHkiLCJkb2NzIjpbIlRoZSBmb3J3YXJkZXIncyBhdXRob3JpdHkgZm9yIE9wYWwsIGEgUERBIHRoYXQgb25seSB0aGUgZm9yd2FyZGVyIGNhbiIsInNpZ24gZm9yLiJdLCJzaWduZXIiOnRydWV9LHsibmFtZSI6InF1ZXN0aW9uIiwid3JpdGFibGUiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsInBkYSI6eyJzZWVkcyI6W3sia2luZCI6ImNvbnN0IiwidmFsdWUiOls5OSwxMTEsMTEwLDEwMiwxMDUsMTAzXX1dfX1dLCJhcmdzIjpbeyJuYW1lIjoibWV0YWRhdGEiLCJ0eXBlIjoiYnl0ZXMifSx7Im5hbWUiOiJyZXBvcnQiLCJ0eXBlIjoiYnl0ZXMifV19LHsibmFtZSI6Im92ZXJydWxlIiwiZGlzY3JpbWluYXRvciI6WzQ1LDExMiwyMzcsMTUwLDIwOSw4Myw3NiwxMjddLCJhY2NvdW50cyI6W3sibmFtZSI6InJldmlld2VyIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOlt7Im5hbWUiOiJvdXRjb21lIiwidHlwZSI6InU4In1dfSx7Im5hbWUiOiJyZXF1ZXN0X2F0dGVtcHQiLCJkaXNjcmltaW5hdG9yIjpbNTIsMjAxLDY1LDE5MCwxOTgsMjM4LDkzLDExNV0sImFjY291bnRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ3cml0YWJsZSI6dHJ1ZX1dLCJhcmdzIjpbXX0seyJuYW1lIjoic2V0X2RlZmF1bHRfcGFuZWxfbWVtYmVycyIsImRpc2NyaW1pbmF0b3IiOlsxMTUsMjA4LDAsNDksMTgwLDE0LDEwNSw4OF0sImFjY291bnRzIjpbeyJuYW1lIjoiYWRtaW4iLCJzaWduZXIiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsIndyaXRhYmxlIjp0cnVlLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbOTksMTExLDExMCwxMDIsMTA1LDEwM119XX19XSwiYXJncyI6W3sibmFtZSI6ImRlZmF1bHRfcGFuZWxfbWVtYmVycyIsInR5cGUiOiJ1MzIifV19LHsibmFtZSI6InNldF9wYW5lbF9tZW1iZXJfb3BlbiIsImRpc2NyaW1pbmF0b3IiOls1NSwyMTEsODIsMTYwLDExNiwxMjIsNjcsNTJdLCJhY2NvdW50cyI6W3sibmFtZSI6ImFkbWluIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJjb25maWciLCJ3cml0YWJsZSI6dHJ1ZSwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fV0sImFyZ3MiOlt7Im5hbWUiOiJzbG90IiwidHlwZSI6InU4In0seyJuYW1lIjoib3BlbiIsInR5cGUiOiJib29sIn1dfSx7Im5hbWUiOiJ1cGRhdGVfY29uZmlnIiwiZGlzY3JpbWluYXRvciI6WzI5LDE1OCwyNTIsMTkxLDEwLDgzLDIxOSw5OV0sImFjY291bnRzIjpbeyJuYW1lIjoiYWRtaW4iLCJzaWduZXIiOnRydWV9LHsibmFtZSI6ImNvbmZpZyIsIndyaXRhYmxlIjp0cnVlLCJwZGEiOnsic2VlZHMiOlt7ImtpbmQiOiJjb25zdCIsInZhbHVlIjpbOTksMTExLDExMCwxMDIsMTA1LDEwM119XX19LHsibmFtZSI6InRyZWFzdXJ5In1dLCJhcmdzIjpbeyJuYW1lIjoicGFyYW1zIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJDb25maWdQYXJhbXMifX19XX0seyJuYW1lIjoidXBkYXRlX3JvdXRlX3NldHRpbmdzIiwiZGlzY3JpbWluYXRvciI6WzI2LDI1LDgyLDIwNSwxMzQsODYsNzYsMjM3XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJhZG1pbiIsInNpZ25lciI6dHJ1ZX0seyJuYW1lIjoiY29uZmlnIiwicGRhIjp7InNlZWRzIjpbeyJraW5kIjoiY29uc3QiLCJ2YWx1ZSI6Wzk5LDExMSwxMTAsMTAyLDEwNSwxMDNdfV19fSx7Im5hbWUiOiJyb3V0ZV9zZXR0aW5ncyIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOlt7Im5hbWUiOiJwYXJhbXMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlUGFyYW1zIn19fV19LHsibmFtZSI6InZldG8iLCJkaXNjcmltaW5hdG9yIjpbMTkwLDE1Miw2OSwyMjYsNjEsMTUwLDEwNywyMTVdLCJhY2NvdW50cyI6W3sibmFtZSI6InJldmlld2VyIiwic2lnbmVyIjp0cnVlfSx7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOltdfSx7Im5hbWUiOiJ2b2lkX2FmdGVyX2RlYWRsaW5lIiwiZGlzY3JpbWluYXRvciI6WzE5MywyMTYsMTYxLDQyLDIyLDIyOCwxNjAsMjU0XSwiYWNjb3VudHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsIndyaXRhYmxlIjp0cnVlfV0sImFyZ3MiOltdfV0sImFjY291bnRzIjpbeyJuYW1lIjoiQ29uZmlnIiwiZGlzY3JpbWluYXRvciI6WzE1NSwxMiwxNzAsMjI0LDMwLDI1MCwyMDQsMTMwXX0seyJuYW1lIjoiUXVlc3Rpb24iLCJkaXNjcmltaW5hdG9yIjpbMTExLDIyLDE1MCwyMjAsMTgxLDEyMiwxMTgsMTI3XX0seyJuYW1lIjoiUm91dGVTZXR0aW5ncyIsImRpc2NyaW1pbmF0b3IiOls2Nyw5MCwyNTEsOSwxODMsMTk2LDI0MCwyOF19XSwiZXZlbnRzIjpbeyJuYW1lIjoiQW5zd2VyUG9zdGVkIiwiZGlzY3JpbWluYXRvciI6WzI0MywxMyw4OSwxMjksODIsOTEsMjM5LDQxXX0seyJuYW1lIjoiQXR0ZW1wdFJlcXVlc3RlZCIsImRpc2NyaW1pbmF0b3IiOls3MCwyMDQsNSwxMDgsMTczLDE4MSwxODMsNjJdfSx7Im5hbWUiOiJGaW5hbGl6ZWQiLCJkaXNjcmltaW5hdG9yIjpbNCw3NywyNDIsODAsMjAsMTUyLDI0NywyNTJdfSx7Im5hbWUiOiJPdmVycnVsZWQiLCJkaXNjcmltaW5hdG9yIjpbMzksMTgzLDEzLDE1OSwxNTUsMjUwLDI2LDE3OV19LHsibmFtZSI6IlJlcG9ydEFjY2VwdGVkIiwiZGlzY3JpbWluYXRvciI6WzE0NSwyMCwxMDksMjM5LDI1MCwyMjAsMTEyLDM2XX0seyJuYW1lIjoiVmV0b2VkIiwiZGlzY3JpbWluYXRvciI6WzY4LDEyLDE3NCw0OCwyMjYsMTI2LDg2LDU2XX1dLCJlcnJvcnMiOlt7ImNvZGUiOjYwMDAsIm5hbWUiOiJOb3RVcGdyYWRlQXV0aG9yaXR5IiwibXNnIjoiT25seSB0aGUgcHJvZ3JhbSdzIHVwZ3JhZGUgYXV0aG9yaXR5IGNhbiBpbml0aWFsaXplIHRoZSBDb25maWcifSx7ImNvZGUiOjYwMDEsIm5hbWUiOiJOb3RBZG1pbiIsIm1zZyI6Ik9ubHkgdGhlIEFkbWluIGNhbiB1cGRhdGUgdGhlIENvbmZpZyBvciBhIFJvdXRlJ3MgYWNjb3VudCJ9LHsiY29kZSI6NjAwMiwibmFtZSI6Ik92ZXJmbG93IiwibXNnIjoiQSB0aW1lLCBkdXJhdGlvbiBvciBjb3VudCBpcyB0b28gbGFyZ2UifSx7ImNvZGUiOjYwMDMsIm5hbWUiOiJCZWZvcmVBc2tUaW1lIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgQXNrIHRpbWUgaGFzbid0IGNvbWUifSx7ImNvZGUiOjYwMDQsIm5hbWUiOiJBdE9yQWZ0ZXJEZWFkbGluZSIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIERlYWRsaW5lIGhhcyBiZWVuIHJlYWNoZWQifSx7ImNvZGUiOjYwMDUsIm5hbWUiOiJRdWVzdGlvbk5vdFBlbmRpbmciLCJtc2ciOiJUaGUgUXVlc3Rpb24gaXNuJ3QgUGVuZGluZyJ9LHsiY29kZSI6NjAwNiwibmFtZSI6IkF0dGVtcHRJbnRlcnZhbE5vdFBhc3NlZCIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIEF0dGVtcHQgaW50ZXJ2YWwgaGFzbid0IHBhc3NlZCBzaW5jZSBpdHMgbGFzdCBjb3VudGVkIEF0dGVtcHQifSx7ImNvZGUiOjYwMDcsIm5hbWUiOiJSZXF1ZXN0U3RpbGxPcGVuIiwibXNnIjoiQW5vdGhlciBBdHRlbXB0IHJlcXVlc3QgaXMgc3RpbGwgb3BlbiJ9LHsiY29kZSI6NjAwOCwibmFtZSI6IkJlZm9yZURlYWRsaW5lIiwibXNnIjoiQSBRdWVzdGlvbiBjYW4ndCBiZSB2b2lkZWQgYmVmb3JlIGl0cyBEZWFkbGluZSJ9LHsiY29kZSI6NjAwOSwibmFtZSI6Ildyb25nRm9yd2FyZGVyU3RhdGUiLCJtc2ciOiJUaGUgcmVwb3J0IGRpZG4ndCBjb21lIGZyb20gdGhlIGZvcndhcmRlciBzdGF0ZSBpbiB0aGUgQ29uZmlnIn0seyJjb2RlIjo2MDEwLCJuYW1lIjoiV3JvbmdGb3J3YXJkZXJBdXRob3JpdHkiLCJtc2ciOiJUaGUgcmVwb3J0IHdhc24ndCBzaWduZWQgYnkgdGhlIGZvcndhcmRlcidzIGF1dGhvcml0eSBmb3IgT3BhbCJ9LHsiY29kZSI6NjAxMSwibmFtZSI6IkludmFsaWRSZXBvcnRNZXRhZGF0YSIsIm1zZyI6IlRoZSByZXBvcnQncyBtZXRhZGF0YSBpc24ndCB0aGUgNjQgYnl0ZXMgQ1JFIHNlbmRzIn0seyJjb2RlIjo2MDEyLCJuYW1lIjoiV3JvbmdXb3JrZmxvd093bmVyIiwibXNnIjoiVGhlIHJlcG9ydCBjYW1lIGZyb20gYSB3b3JrZmxvdyBvd25lciB0aGUgQ29uZmlnIGRvZXNuJ3QgdHJ1c3QifSx7ImNvZGUiOjYwMTMsIm5hbWUiOiJXcm9uZ1dvcmtmbG93TmFtZSIsIm1zZyI6IlRoZSByZXBvcnQgY2FtZSBmcm9tIGEgd29ya2Zsb3cgbmFtZSB0aGUgQ29uZmlnIGRvZXNuJ3QgdHJ1c3QifSx7ImNvZGUiOjYwMTQsIm5hbWUiOiJJbnZhbGlkUmVwb3J0IiwibXNnIjoiVGhlIHJlcG9ydCBpc24ndCBhIHZhbGlkIFJlcG9ydCBmb3IgdGhpcyBRdWVzdGlvbiJ9LHsiY29kZSI6NjAxNSwibmFtZSI6IkludmFsaWRPdXRjb21lQ291bnQiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBPdXRjb21lIGNvdW50IGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAxNiwibmFtZSI6IkludmFsaWRTcGVjaWZpY2F0aW9uTGVuZ3RoIiwibXNnIjoiVGhlIFNwZWNpZmljYXRpb24ncyBieXRlIGxlbmd0aCBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMTcsIm5hbWUiOiJJbnZhbGlkRGVhZGxpbmUiLCJtc2ciOiJUaGUgRGVhZGxpbmUgaXMgb3V0IG9mIHJhbmdlIn0seyJjb2RlIjo2MDE4LCJuYW1lIjoiSW52YWxpZEF0dGVtcHRJbnRlcnZhbCIsIm1zZyI6IlRoZSBBdHRlbXB0IGludGVydmFsIGlzIG91dCBvZiByYW5nZSJ9LHsiY29kZSI6NjAxOSwibmFtZSI6IkludmFsaWRNaW5pbXVtQ29uZmlkZW5jZSIsIm1zZyI6IlRoZSBtaW5pbXVtIGNvbmZpZGVuY2UgaXMgb3V0IG9mIHJhbmdlIn0seyJjb2RlIjo2MDIwLCJuYW1lIjoiSW52YWxpZFBhbmVsTWVtYmVyTmFtZSIsIm1zZyI6IlRoZSBQYW5lbCBtZW1iZXIgbmFtZSBtdXN0IGJlIGEgbm9uLWVtcHR5IHplcm8tcGFkZGVkIGxvd2VyY2FzZSBzbHVnIn0seyJjb2RlIjo2MDIxLCJuYW1lIjoiUGFuZWxNZW1iZXJTbG90c0Z1bGwiLCJtc2ciOiJBbGwgUGFuZWwgbWVtYmVyIHNsb3RzIGluIHRoZSBDb25maWcgYXJlIGZ1bGwifSx7ImNvZGUiOjYwMjIsIm5hbWUiOiJEdXBsaWNhdGVQYW5lbE1lbWJlck5hbWUiLCJtc2ciOiJUaGF0IFBhbmVsIG1lbWJlciBuYW1lIGlzIGFscmVhZHkgaW4gdGhlIENvbmZpZyJ9LHsiY29kZSI6NjAyMywibmFtZSI6IlVudXNlZFBhbmVsTWVtYmVyU2xvdCIsIm1zZyI6IlRoYXQgUGFuZWwgbWVtYmVyIHNsb3QgaXMgdW51c2VkIn0seyJjb2RlIjo2MDI0LCJuYW1lIjoiUGFuZWxNZW1iZXJJbkRlZmF1bHRzIiwibXNnIjoiQ2Fubm90IGNsb3NlIGEgUGFuZWwgbWVtYmVyIHdoaWxlIGl0IGlzIGluIHRoZSBDb25maWcncyBkZWZhdWx0cyJ9LHsiY29kZSI6NjAyNSwibmFtZSI6IkludmFsaWRQYW5lbE1lbWJlcnMiLCJtc2ciOiJUaGUgUGFuZWwgbWVtYmVycyBtdXN0IHNlbGVjdCAxIHRvIDUgdXNlZCBhbmQgb3BlbiBzbG90cyJ9LHsiY29kZSI6NjAyNiwibmFtZSI6IkludmFsaWRUaHJlc2hvbGQiLCJtc2ciOiJUaGUgUGFuZWwgVGhyZXNob2xkIG11c3QgYmUgZnJvbSBhIG1ham9yaXR5IHVwIHRvIHRoZSBudW1iZXIgb2YgbWVtYmVycyJ9LHsiY29kZSI6NjAyNywibmFtZSI6IkludmFsaWRSZXZpZXdXaW5kb3ciLCJtc2ciOiJUaGUgUmV2aWV3IHdpbmRvdyBpcyBvdXQgb2YgcmFuZ2UifSx7ImNvZGUiOjYwMjgsIm5hbWUiOiJOb1Jldmlld1N0ZXAiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBSb3V0ZSBoYXMgbm8gUmV2aWV3IFN0ZXAifSx7ImNvZGUiOjYwMjksIm5hbWUiOiJOb1BhbmVsU3RlcCIsIm1zZyI6IlRoZSBRdWVzdGlvbidzIFJvdXRlIGhhcyBubyBQYW5lbCBTdGVwIn0seyJjb2RlIjo2MDMwLCJuYW1lIjoiTm90UmV2aWV3ZXIiLCJtc2ciOiJPbmx5IHRoZSBRdWVzdGlvbidzIFJldmlld2VyIGNhbiBWZXRvIG9yIE92ZXJydWxlIGl0In0seyJjb2RlIjo2MDMxLCJuYW1lIjoiQW5zd2VyRmluYWwiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBBbnN3ZXIgaXMgZmluYWwifSx7ImNvZGUiOjYwMzIsIm5hbWUiOiJRdWVzdGlvbk5vdEFuc3dlcmVkIiwibXNnIjoiVGhlIFF1ZXN0aW9uIGlzbid0IEFuc3dlcmVkIn0seyJjb2RlIjo2MDMzLCJuYW1lIjoiT3ZlcnJ1bGVOb3RBbGxvd2VkIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgUmV2aWV3ZXIgaXNuJ3QgYWxsb3dlZCB0byBPdmVycnVsZSJ9LHsiY29kZSI6NjAzNCwibmFtZSI6IkludmFsaWRPdXRjb21lIiwibXNnIjoiVGhlIFF1ZXN0aW9uIGhhcyBubyBPdXRjb21lIGF0IHRoYXQgaW5kZXgifSx7ImNvZGUiOjYwMzUsIm5hbWUiOiJSZXZpZXdXaW5kb3dPcGVuIiwibXNnIjoiVGhlIFF1ZXN0aW9uJ3MgUmV2aWV3IHdpbmRvdyBoYXNuJ3QgZW5kZWQifSx7ImNvZGUiOjYwMzYsIm5hbWUiOiJOb0F0dGVzdFN0ZXAiLCJtc2ciOiJUaGUgUXVlc3Rpb24ncyBSb3V0ZSBoYXMgbm8gQXR0ZXN0IFN0ZXAifSx7ImNvZGUiOjYwMzcsIm5hbWUiOiJOb3RBdHRlc3RlciIsIm1zZyI6Ik9ubHkgdGhlIFF1ZXN0aW9uJ3MgQXR0ZXN0ZXIgY2FuIHBvc3QgaXRzIEFuc3dlciJ9LHsiY29kZSI6NjAzOCwibmFtZSI6IkFza1RpbWVJblBhc3QiLCJtc2ciOiJUaGUgQXNrIHRpbWUgaXMgaW4gdGhlIHBhc3QifSx7ImNvZGUiOjYwMzksIm5hbWUiOiJXcm9uZ1JvdXRlU2V0dGluZ3MiLCJtc2ciOiJUaGUgUm91dGUgYWNjb3VudCBpcyBhbm90aGVyIFJvdXRlJ3MifV0sInR5cGVzIjpbeyJuYW1lIjoiQW5zd2VyIiwiZG9jcyI6WyJBIFF1ZXN0aW9uJ3MgQW5zd2VyOiBvbmUgb2YgaXRzIE91dGNvbWVzLCBvciBWb2lkLiJdLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJPdXRjb21lIiwiZmllbGRzIjpbInU4Il19LHsibmFtZSI6IlZvaWQifV19fSx7Im5hbWUiOiJBbnN3ZXJQb3N0ZWQiLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJhbnN3ZXIiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkFuc3dlciJ9fX0seyJuYW1lIjoiZGVjaWRlZF9ieSIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiRGVjaWRlciJ9fX1dfX0seyJuYW1lIjoiQXR0ZW1wdFJlcXVlc3RlZCIsImRvY3MiOlsiRW1pdHRlZCB3aGVuIGFueW9uZSByZXF1ZXN0cyBhbiBBdHRlbXB0LiBUaGUgQ1JFIHdvcmtmbG93J3MgU29sYW5hIGxvZyIsInRyaWdnZXIgc3RhcnRzIG9uZSBydW4gZm9yIGVhY2guIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InF1ZXN0aW9uIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6InJlcXVlc3RfbnVtYmVyIiwidHlwZSI6InUzMiJ9XX19LHsibmFtZSI6IkF0dGVtcHRzIiwiZG9jcyI6WyJBIFF1ZXN0aW9uJ3MgQXR0ZW1wdHMgYW5kIEF0dGVtcHQgcmVxdWVzdHMuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImNvdW50ZWQiLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJyZXF1ZXN0X251bWJlciIsImRvY3MiOlsiVGhlIG51bWJlciBvZiB0aGUgbGF0ZXN0IEF0dGVtcHQgcmVxdWVzdCwgb3IgMCBiZWZvcmUgdGhlIGZpcnN0LiJdLCJ0eXBlIjoidTMyIn0seyJuYW1lIjoicmVxdWVzdGVkX2F0IiwiZG9jcyI6WyJXaGVuIHRoZSBvcGVuIEF0dGVtcHQgcmVxdWVzdCB3YXMgbWFkZSwgb3IgYE5vbmVgIGlmIG5vIHJlcXVlc3QgaXMgb3Blbi4iXSwidHlwZSI6eyJvcHRpb24iOiJpNjQifX0seyJuYW1lIjoibGFzdF9jb3VudGVkX2F0IiwidHlwZSI6eyJvcHRpb24iOiJpNjQifX1dfX0seyJuYW1lIjoiQXR0ZXN0Q29uZmlnIiwiZG9jcyI6WyJUaGUgQXR0ZXN0IGNvbmZpZ3VyYXRpb24gb24gYSBSb3V0ZSB3aXRoIGFuIEF0dGVzdCBTdGVwLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJhdHRlc3RlciIsImRvY3MiOlsiVGhlIGFkZHJlc3MgdGhhdCBwb3N0cyB0aGUgQW5zd2VyLCBzaWduaW5nIGRpcmVjdGx5IG9yIHRocm91Z2ggYSBDUEkuIiwiT3BhbCBjaGVja3Mgbm90aGluZyBhYm91dCBpdHMgQW5zd2VyIGJ1dCB0aGF0IGl0IG5hbWVzIGFuIE91dGNvbWUgb3IiLCJWb2lkOiBjaGVja2luZyB0aGUgU3BlY2lmaWNhdGlvbidzIHJ1bGVzIGlzIHVwIHRvIHRoZSBBdHRlc3Rlci4iXSwidHlwZSI6InB1YmtleSJ9XX19LHsibmFtZSI6IkNvbmZpZyIsInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InBhcmFtcyIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiQ29uZmlnUGFyYW1zIn19fSx7Im5hbWUiOiJwYW5lbF9tZW1iZXJzIiwidHlwZSI6eyJhcnJheSI6W3siZGVmaW5lZCI6eyJuYW1lIjoiUGFuZWxNZW1iZXIifX0sMzJdfX0seyJuYW1lIjoiZGVmYXVsdF9wYW5lbF9tZW1iZXJzIiwidHlwZSI6InUzMiJ9LHsibmFtZSI6ImJ1bXAiLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJyZXNlcnZlZCIsInR5cGUiOnsiYXJyYXkiOlsidTgiLDY0XX19XX19LHsibmFtZSI6IkNvbmZpZ1BhcmFtcyIsInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImFkbWluIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6ImZlZV9taW50IiwiZG9jcyI6WyJUaGUgbWludCBvZiBldmVyeSBSb3V0ZSdzIEZlZS4iXSwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6InRyZWFzdXJ5IiwiZG9jcyI6WyJUb2tlbiBhY2NvdW50IG9mIGBmZWVfbWludGAgdGhhdCByZWNlaXZlcyBGZWVzLiJdLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiZm9yd2FyZGVyX3Byb2dyYW0iLCJ0eXBlIjoicHVia2V5In0seyJuYW1lIjoiZm9yd2FyZGVyX3N0YXRlIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6IndvcmtmbG93X293bmVyIiwidHlwZSI6eyJhcnJheSI6WyJ1OCIsMjBdfX0seyJuYW1lIjoid29ya2Zsb3dfbmFtZSIsInR5cGUiOnsiYXJyYXkiOlsidTgiLDEwXX19XX19LHsibmFtZSI6IkRlY2lkZXIiLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJQYW5lbCJ9LHsibmFtZSI6IlJldmlld2VyIn0seyJuYW1lIjoiQXR0ZW1wdHNFeGNlZWRlZCJ9LHsibmFtZSI6IkRlYWRsaW5lRXhjZWVkZWQifSx7Im5hbWUiOiJBdHRlc3RlciJ9LHsibmFtZSI6IlJlcXVlc3RzRXhjZWVkZWQifV19fSx7Im5hbWUiOiJGaW5hbGl6ZWQiLCJkb2NzIjpbIkVtaXR0ZWQgd2hlbiBhbnlvbmUgcmVjb3JkcyBhbiBBbnN3ZXJlZCBRdWVzdGlvbiBhcyBSZXNvbHZlZCBhZnRlciBpdHMiLCJSZXZpZXcgd2luZG93IGhhcyBlbmRlZC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicXVlc3Rpb24iLCJ0eXBlIjoicHVia2V5In1dfX0seyJuYW1lIjoiTWVtYmVyUGljayIsImRvY3MiOlsiQSBzaW5nbGUgUGFuZWwgbWVtYmVyJ3MgcGljayBpbiBhbiBgQXR0ZW1wdFJlc3VsdGAgcmVwb3J0LiJdLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJPdXRjb21lIiwiZmllbGRzIjpbeyJuYW1lIjoiaW5kZXgiLCJ0eXBlIjoidTgifSx7Im5hbWUiOiJjb25maWRlbmNlIiwidHlwZSI6InUxNiJ9XX0seyJuYW1lIjoiVW5rbm93biJ9LHsibmFtZSI6IkZhaWxlZCJ9XX19LHsibmFtZSI6Ik92ZXJydWxlZCIsImRvY3MiOlsiRW1pdHRlZCB3aGVuIHRoZSBSZXZpZXdlciBPdmVycnVsZXMgYSBRdWVzdGlvbiwgd2hvc2UgQW5zd2VyIGlzIHRoZW4gdGhlIiwiT3V0Y29tZSBhdCBpbmRleCBgb3V0Y29tZWAuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InF1ZXN0aW9uIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6Im91dGNvbWUiLCJ0eXBlIjoidTgifV19fSx7Im5hbWUiOiJQYW5lbENvbmZpZyIsImRvY3MiOlsiVGhlIFBhbmVsIGNvbmZpZ3VyYXRpb24gb24gYSBSb3V0ZSB3aXRoIGEgUGFuZWwgU3RlcC4gQSBRdWVzdGlvbiBjcmVhdGVkIiwid2l0aG91dCBvbmUgZ2V0cyBPcGFsJ3MgZGVmYXVsdHMgZmlsbGVkIGluIGF0IGNyZWF0aW9uLCBzbyBpdHMgUGFuZWwiLCJjb25maWd1cmF0aW9uIHN0YXlzIGZpeGVkIGZvciBpdHMgbGlmZXRpbWUuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6ImF0dGVtcHRfaW50ZXJ2YWwiLCJkb2NzIjpbIlNlY29uZHMgYmV0d2VlbiBjb3VudGVkIEF0dGVtcHRzLCBmcm9tIGBNSU5fQVRURU1QVF9JTlRFUlZBTGAgdG8iLCJgTUFYX0FUVEVNUFRfSU5URVJWQUxgLiJdLCJ0eXBlIjoidTY0In0seyJuYW1lIjoibWluaW11bV9jb25maWRlbmNlIiwiZG9jcyI6WyJCYXNpcyBwb2ludHMsIGZyb20gYE1JTl9NSU5JTVVNX0NPTkZJREVOQ0VgIHRvIGBNQVhfTUlOSU1VTV9DT05GSURFTkNFYC4iXSwidHlwZSI6InUxNiJ9LHsibmFtZSI6Im1lbWJlcnMiLCJkb2NzIjpbIkJpdG1hc2sgb2Ygc2VsZWN0ZWQgc2xvdHMgaW4gdGhlIENvbmZpZydzIFBhbmVsIG1lbWJlciBsaXN0LiJdLCJ0eXBlIjoidTMyIn0seyJuYW1lIjoidGhyZXNob2xkIiwiZG9jcyI6WyJQaWNrcyBhdCBvciBhYm92ZSBgbWluaW11bV9jb25maWRlbmNlYCBuZWVkZWQgZm9yIGFuIE91dGNvbWUgdG8gd2luLCIsImZyb20gYSBtYWpvcml0eSBvZiBzZWxlY3RlZCBtZW1iZXJzIHVwIHRvIGFsbCBvZiB0aGVtLiJdLCJ0eXBlIjoidTgifV19fSx7Im5hbWUiOiJQYW5lbE1lbWJlciIsInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6Im5hbWUiLCJkb2NzIjpbIk5vbi1lbXB0eSBBU0NJSSBzbHVnIChgYS16YCwgYDAtOWAsIGAtYCksIHJpZ2h0LXBhZGRlZCB3aXRoIHplcm8gYnl0ZXMuIiwiQW4gYWxsLXplcm8gbmFtZSBtYXJrcyBhbiB1bnVzZWQgc2xvdC4iXSwidHlwZSI6eyJhcnJheSI6WyJ1OCIsMzJdfX0seyJuYW1lIjoib3BlbiIsInR5cGUiOiJib29sIn1dfX0seyJuYW1lIjoiUXVlc3Rpb24iLCJkb2NzIjpbIkEgUXVlc3Rpb24sIGF0IHRoZSBQREEgd2l0aCBzZWVkcyBgcXVlc3Rpb25gLCBpdHMgY3JlYXRvciBhbmQgdGhlIGNyZWF0b3IncyIsIjY0LWJpdCBJRC4gVGhlIGNyZWF0b3IsIHRoZSBzdGF0ZSBhbmQgdGhlIFJvdXRlIGNvbWUgZmlyc3QsIGF0IGZpeGVkIiwib2Zmc2V0cywgc28gaW5kZXhlcnMgY2FuIGZpbHRlciBvbiB0aGVtOiB0aGUgUm91dGUncyBieXRlIGlzIHRoZSBmaXJzdCBieXRlIiwib2YgYHJvdXRlYC4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiY3JlYXRvciIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJzdGF0ZSIsInR5cGUiOnsiZGVmaW5lZCI6eyJuYW1lIjoiUXVlc3Rpb25TdGF0ZSJ9fX0seyJuYW1lIjoicm91dGUiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlQ29uZmlnIn19fSx7Im5hbWUiOiJpZCIsInR5cGUiOiJ1NjQifSx7Im5hbWUiOiJzcGVjaWZpY2F0aW9uIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJTcGVjaWZpY2F0aW9uIn19fSx7Im5hbWUiOiJvdXRjb21lX2NvdW50IiwidHlwZSI6InU4In0seyJuYW1lIjoiYXNrX3RpbWUiLCJ0eXBlIjoiaTY0In0seyJuYW1lIjoiZGVhZGxpbmUiLCJ0eXBlIjoiaTY0In0seyJuYW1lIjoiYXR0ZW1wdHMiLCJkb2NzIjpbImBTb21lYCBpZiB0aGUgUm91dGUgaGFzIGEgUGFuZWwgU3RlcC4iXSwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiQXR0ZW1wdHMifX19fSx7Im5hbWUiOiJhbnN3ZXIiLCJkb2NzIjpbImBOb25lYCB3aGlsZSBQZW5kaW5nLiJdLCJ0eXBlIjp7Im9wdGlvbiI6eyJkZWZpbmVkIjp7Im5hbWUiOiJBbnN3ZXIifX19fSx7Im5hbWUiOiJkZWNpZGVkX2J5IiwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiRGVjaWRlciJ9fX19LHsibmFtZSI6InBvc3RlZF9hdCIsInR5cGUiOnsib3B0aW9uIjoiaTY0In19LHsibmFtZSI6ImZpbmFsX2F0IiwiZG9jcyI6WyJXaGVuIHRoZSBBbnN3ZXIgYmVjb21lcyBmaW5hbCwgc28gdGhlIEludGVncmF0b3IgY2FuIHNldHRsZSBvbmNlIiwiYGZpbmFsX2F0IDw9IG5vd2AuIGBOb25lYCB3aGlsZSBQZW5kaW5nLiJdLCJ0eXBlIjp7Im9wdGlvbiI6Imk2NCJ9fSx7Im5hbWUiOiJidW1wIiwidHlwZSI6InU4In1dfX0seyJuYW1lIjoiUXVlc3Rpb25Db25maWciLCJkb2NzIjpbIldoYXQgYW4gSW50ZWdyYXRvciBjaG9vc2VzIGZvciBhIFF1ZXN0aW9uIG9uIGV2ZXJ5IFJvdXRlLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJzcGVjaWZpY2F0aW9uIiwidHlwZSI6eyJkZWZpbmVkIjp7Im5hbWUiOiJTcGVjaWZpY2F0aW9uIn19fSx7Im5hbWUiOiJvdXRjb21lX2NvdW50IiwidHlwZSI6InU4In0seyJuYW1lIjoiYXNrX3RpbWUiLCJ0eXBlIjoiaTY0In0seyJuYW1lIjoiZGVhZGxpbmUiLCJkb2NzIjpbIkRlZmF1bHRzIHRvIDcgZGF5cyBhZnRlciB0aGUgQXNrIHRpbWUuIl0sInR5cGUiOnsib3B0aW9uIjoiaTY0In19XX19LHsibmFtZSI6IlF1ZXN0aW9uU3RhdGUiLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJQZW5kaW5nIn0seyJuYW1lIjoiQW5zd2VyZWQifSx7Im5hbWUiOiJSZXNvbHZlZCJ9XX19LHsibmFtZSI6IlJlcG9ydCIsImRvY3MiOlsiV2hhdCB0aGUgd29ya2Zsb3cgcmVwb3J0cyBmb3IgYW4gQXR0ZW1wdCByZXF1ZXN0LCB0aHJvdWdoIENoYWlubGluaydzIiwiZm9yd2FyZGVyLiJdLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJBdHRlbXB0UmVzdWx0IiwiZmllbGRzIjpbeyJuYW1lIjoicmVxdWVzdF9udW1iZXIiLCJ0eXBlIjoidTMyIn0seyJuYW1lIjoicGlja3MiLCJ0eXBlIjp7InZlYyI6eyJkZWZpbmVkIjp7Im5hbWUiOiJNZW1iZXJQaWNrIn19fX1dfSx7Im5hbWUiOiJTcGVjaWZpY2F0aW9uUmVqZWN0ZWQiLCJmaWVsZHMiOlt7Im5hbWUiOiJyZXF1ZXN0X251bWJlciIsInR5cGUiOiJ1MzIifV19LHsibmFtZSI6IlVuY291bnRlZFJ1biIsImZpZWxkcyI6W3sibmFtZSI6InJlcXVlc3RfbnVtYmVyIiwidHlwZSI6InUzMiJ9XX1dfX0seyJuYW1lIjoiUmVwb3J0QWNjZXB0ZWQiLCJkb2NzIjpbIkVtaXR0ZWQgd2hlbiBPcGFsIGFjY2VwdHMgYSByZXBvcnQgZm9yIGEgUXVlc3Rpb24ncyBvcGVuIEF0dGVtcHQgcmVxdWVzdDoiLCJhbiBBdHRlbXB0IHJlc3VsdCwgYSBTcGVjaWZpY2F0aW9uIHJlamVjdGVkLCBvciBhbiBVbmNvdW50ZWQgcnVuLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifSx7Im5hbWUiOiJyZXBvcnQiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJlcG9ydCJ9fX1dfX0seyJuYW1lIjoiUmV2aWV3Q29uZmlnIiwiZG9jcyI6WyJUaGUgUmV2aWV3IGNvbmZpZ3VyYXRpb24gb24gYSBSb3V0ZSB3aXRoIGEgUmV2aWV3IFN0ZXAuIl0sInR5cGUiOnsia2luZCI6InN0cnVjdCIsImZpZWxkcyI6W3sibmFtZSI6InJldmlld2VyIiwidHlwZSI6InB1YmtleSJ9LHsibmFtZSI6InJldmlld2VyX2Nhbl9vdmVycnVsZSIsInR5cGUiOiJib29sIn0seyJuYW1lIjoicmV2aWV3X3dpbmRvdyIsImRvY3MiOlsiU2Vjb25kcyBhZnRlciB0aGUgQW5zd2VyIGlzIHBvc3RlZCBkdXJpbmcgd2hpY2ggdGhlIFJldmlld2VyIGNhbiBhY3QsIiwiZnJvbSBgTUlOX1JFVklFV19XSU5ET1dgIHRvIGBNQVhfUkVWSUVXX1dJTkRPV2AuIl0sInR5cGUiOiJ1NjQifV19fSx7Im5hbWUiOiJSb3V0ZSIsImRvY3MiOlsiSG93IGEgUXVlc3Rpb24gZ2V0cyBpdHMgQW5zd2VyLCB3aXRob3V0IHRoZSBjb25maWd1cmF0aW9uIG9mIGl0cyBTdGVwcy4iLCJJdHMgYnl0ZSBzZWVkcyB0aGUgUm91dGUncyBhY2NvdW50LiJdLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJJbmRlcGVuZGVudFBhbmVsIn0seyJuYW1lIjoiUmV2aWV3ZWRQYW5lbCJ9LHsibmFtZSI6IlRydXN0ZWRBdHRlc3RlciJ9XX19LHsibmFtZSI6IlJvdXRlQ29uZmlnIiwiZG9jcyI6WyJBIFJvdXRlIHdpdGggdGhlIGNvbmZpZ3VyYXRpb24gb2YgZWFjaCBvZiBpdHMgU3RlcHMuIFRoZSBJbnRlZ3JhdG9yIHBhc3NlcyIsIml0IHRvIGBjcmVhdGVfcXVlc3Rpb25gLCBhbmQgdGhlIFF1ZXN0aW9uIHN0b3JlcyBpdCBhcyBwYXNzZWQuIEl0cyB2YXJpYW50cyIsImtlZXAgYFJvdXRlYCdzIG9yZGVyLCBzbyBpdHMgZmlyc3QgYnl0ZSBpcyB0aGUgUm91dGUncyBieXRlLiJdLCJ0eXBlIjp7ImtpbmQiOiJlbnVtIiwidmFyaWFudHMiOlt7Im5hbWUiOiJJbmRlcGVuZGVudFBhbmVsIiwiZmllbGRzIjpbeyJuYW1lIjoicGFuZWwiLCJkb2NzIjpbImBOb25lYCBmb3IgT3BhbCdzIGRlZmF1bHRzLiJdLCJ0eXBlIjp7Im9wdGlvbiI6eyJkZWZpbmVkIjp7Im5hbWUiOiJQYW5lbENvbmZpZyJ9fX19XX0seyJuYW1lIjoiUmV2aWV3ZWRQYW5lbCIsImZpZWxkcyI6W3sibmFtZSI6InBhbmVsIiwiZG9jcyI6WyJgTm9uZWAgZm9yIE9wYWwncyBkZWZhdWx0cy4iXSwidHlwZSI6eyJvcHRpb24iOnsiZGVmaW5lZCI6eyJuYW1lIjoiUGFuZWxDb25maWcifX19fSx7Im5hbWUiOiJyZXZpZXciLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJldmlld0NvbmZpZyJ9fX1dfSx7Im5hbWUiOiJUcnVzdGVkQXR0ZXN0ZXIiLCJmaWVsZHMiOlt7Im5hbWUiOiJhdHRlc3QiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IkF0dGVzdENvbmZpZyJ9fX1dfV19fSx7Im5hbWUiOiJSb3V0ZVBhcmFtcyIsImRvY3MiOlsiVGhlIHNldHRpbmdzIHRoYXQgYXBwbHkgdG8gZXZlcnkgUXVlc3Rpb24gb24gYSBSb3V0ZS4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiZmVlIiwiZG9jcyI6WyJXaGF0IGNyZWF0aW5nIGEgUXVlc3Rpb24gb24gdGhlIFJvdXRlIGNvc3RzLCBpbiB0aGUgRmVlIG1pbnQncyBtaW5vciIsInVuaXRzLiJdLCJ0eXBlIjoidTY0In1dfX0seyJuYW1lIjoiUm91dGVTZXR0aW5ncyIsImRvY3MiOlsiQSBSb3V0ZSdzIGFjY291bnQsIGF0IHRoZSBQREEgd2l0aCBzZWVkcyBgcm91dGVgIGFuZCB0aGUgUm91dGUncyBieXRlLiBUaGUiLCJBZG1pbiBjcmVhdGVzIG9uZSBmb3IgZWFjaCBSb3V0ZSwgYW5kIGNyZWF0aW9uIG9uIGEgUm91dGUgaXMgcmVmdXNlZCB1bnRpbCIsIml0cyBhY2NvdW50IGV4aXN0cy4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoicm91dGUiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlIn19fSx7Im5hbWUiOiJwYXJhbXMiLCJ0eXBlIjp7ImRlZmluZWQiOnsibmFtZSI6IlJvdXRlUGFyYW1zIn19fSx7Im5hbWUiOiJidW1wIiwidHlwZSI6InU4In0seyJuYW1lIjoicmVzZXJ2ZWQiLCJ0eXBlIjp7ImFycmF5IjpbInU4Iiw2NF19fV19fSx7Im5hbWUiOiJTcGVjaWZpY2F0aW9uIiwiZG9jcyI6WyJUaGUgUXVlc3Rpb24ncyBTcGVjaWZpY2F0aW9uIGZpbGUgb24gQXJ3ZWF2ZS4iXSwidHlwZSI6eyJraW5kIjoic3RydWN0IiwiZmllbGRzIjpbeyJuYW1lIjoiYXJ3ZWF2ZV90cmFuc2FjdGlvbl9pZCIsImRvY3MiOlsiVGhlIDMyIGJ5dGVzIGJlaGluZCB0aGUgNDMtY2hhcmFjdGVyIGJhc2U2NHVybCBBcndlYXZlIHRyYW5zYWN0aW9uIElELiJdLCJ0eXBlIjp7ImFycmF5IjpbInU4IiwzMl19fSx7Im5hbWUiOiJsZW5ndGgiLCJkb2NzIjpbIkJ5dGUgbGVuZ3RoLiJdLCJ0eXBlIjoidTMyIn0seyJuYW1lIjoic2hhMjU2IiwidHlwZSI6eyJhcnJheSI6WyJ1OCIsMzJdfX1dfX0seyJuYW1lIjoiVmV0b2VkIiwiZG9jcyI6WyJFbWl0dGVkIHdoZW4gdGhlIFJldmlld2VyIFZldG9lcyBhIFF1ZXN0aW9uLCB3aG9zZSBBbnN3ZXIgaXMgdGhlbiBWb2lkLiJdLCJ0eXBlIjp7ImtpbmQiOiJzdHJ1Y3QiLCJmaWVsZHMiOlt7Im5hbWUiOiJxdWVzdGlvbiIsInR5cGUiOiJwdWJrZXkifV19fV0sImNvbnN0YW50cyI6W3sibmFtZSI6IkNPTkZJR19TRUVEIiwidHlwZSI6ImJ5dGVzIiwidmFsdWUiOiJbOTksIDExMSwgMTEwLCAxMDIsIDEwNSwgMTAzXSJ9LHsibmFtZSI6IkRFRkFVTFRfQVRURU1QVF9JTlRFUlZBTCIsImRvY3MiOlsiVGhlIEF0dGVtcHQgaW50ZXJ2YWwgb2YgYSBRdWVzdGlvbiBjcmVhdGVkIHdpdGhvdXQgUGFuZWwgY29uZmlndXJhdGlvbi4iXSwidHlwZSI6InU2NCIsInZhbHVlIjoiNDMyMDAifSx7Im5hbWUiOiJERUZBVUxUX01JTklNVU1fQ09ORklERU5DRSIsImRvY3MiOlsiVGhlIG1pbmltdW0gY29uZmlkZW5jZSBvZiBhIFF1ZXN0aW9uIGNyZWF0ZWQgd2l0aG91dCBQYW5lbCBjb25maWd1cmF0aW9uLCIsImluIGJhc2lzIHBvaW50cy4iXSwidHlwZSI6InUxNiIsInZhbHVlIjoiNjcwMCJ9LHsibmFtZSI6IkZPUldBUkRFUl9BVVRIT1JJVFlfU0VFRCIsImRvY3MiOlsiVGhlIGZpcnN0IHNlZWQgb2YgdGhlIGZvcndhcmRlcidzIGF1dGhvcml0eSBmb3IgT3BhbCwgYSBQREEgb2YgQ2hhaW5saW5rJ3MiLCJmb3J3YXJkZXIgcHJvZ3JhbS4iXSwidHlwZSI6ImJ5dGVzIiwidmFsdWUiOiJbMTAyLCAxMTEsIDExNCwgMTE5LCA5NywgMTE0LCAxMDAsIDEwMSwgMTE0XSJ9LHsibmFtZSI6Ik1BWF9BVFRFTVBUX0lOVEVSVkFMIiwidHlwZSI6InU2NCIsInZhbHVlIjoiODY0MDAwIn0seyJuYW1lIjoiTUFYX0FUVEVNUFRfUkVRVUVTVFMiLCJkb2NzIjpbIkF0dGVtcHQgcmVxdWVzdHMgYSBRdWVzdGlvbiBnZXRzLCByZW5ld2FscyBpbmNsdWRlZC4gVGhlIHJlcXVlc3QgYWZ0ZXIgdGhlIiwibGFzdCBnaXZlcyB0aGUgUXVlc3Rpb24gYSBWb2lkIEFuc3dlciBkZWNpZGVkIGJ5IGBSZXF1ZXN0c0V4Y2VlZGVkYC4iXSwidHlwZSI6InUzMiIsInZhbHVlIjoiMTAifSx7Im5hbWUiOiJNQVhfQ09VTlRFRF9BVFRFTVBUUyIsImRvY3MiOlsiQ291bnRlZCBBdHRlbXB0cyBhIFF1ZXN0aW9uIGdldHMgYmVmb3JlIGl0cyBBbnN3ZXIgaXMgVm9pZC4iXSwidHlwZSI6InU4IiwidmFsdWUiOiIzIn0seyJuYW1lIjoiTUFYX0RFQURMSU5FX0FGVEVSX0FTS19USU1FIiwiZG9jcyI6WyJUaGUgbW9zdCBzZWNvbmRzIGZyb20gdGhlIEFzayB0aW1lIHRvIHRoZSBEZWFkbGluZS4iXSwidHlwZSI6Imk2NCIsInZhbHVlIjoiMzE1MzYwMDAwMCJ9LHsibmFtZSI6Ik1BWF9NSU5JTVVNX0NPTkZJREVOQ0UiLCJkb2NzIjpbIkJhc2lzIHBvaW50cy4iXSwidHlwZSI6InUxNiIsInZhbHVlIjoiMTAwMDAifSx7Im5hbWUiOiJNQVhfT1VUQ09NRV9DT1VOVCIsInR5cGUiOiJ1OCIsInZhbHVlIjoiMzIifSx7Im5hbWUiOiJNQVhfUEFORUxfTUVNQkVSUyIsImRvY3MiOlsiTWF4aW11bSBudW1iZXIgb2YgUGFuZWwgbWVtYmVycyBhIFF1ZXN0aW9uIGNhbiBzZWxlY3QuIl0sInR5cGUiOiJ1OCIsInZhbHVlIjoiNSJ9LHsibmFtZSI6Ik1BWF9SRVZJRVdfV0lORE9XIiwidHlwZSI6InU2NCIsInZhbHVlIjoiODY0MDAwIn0seyJuYW1lIjoiTUFYX1NQRUNJRklDQVRJT05fTEVOR1RIIiwiZG9jcyI6WyJCeXRlIGxlbmd0aCBvZiB0aGUgbG9uZ2VzdCBTcGVjaWZpY2F0aW9uIGZpbGUuIEtlZXBzIHRoZSByZW5kZXJlZCBxdWVzdGlvbiIsIndlbGwgdW5kZXIgUGFyYWxsZWwgRGVjaXNpb25zJyBhbmQgRXhhIERlY2lzaW9ucycgNSwwMDAtY2hhcmFjdGVyIGxpbWl0cyIsImFmdGVyIGFkZGluZyB0aGUgZ3VhcmQgcHJvbXB0IGFuZCBmb3JtYXR0aW5nLiJdLCJ0eXBlIjoidTMyIiwidmFsdWUiOiIzMjAwIn0seyJuYW1lIjoiTUlOX0FUVEVNUFRfSU5URVJWQUwiLCJkb2NzIjpbIlRoZSBzaG9ydGVzdCBBdHRlbXB0IGludGVydmFsOiB3aXRoIGl0LCB0aGUgbmV4dCBBdHRlbXB0IGNhbiBiZSByZXF1ZXN0ZWQiLCJhcyBzb29uIGFzIG9uZSBpcyBjb3VudGVkLiJdLCJ0eXBlIjoidTY0IiwidmFsdWUiOiIwIn0seyJuYW1lIjoiTUlOX0RFQURMSU5FX0FGVEVSX0FTS19USU1FIiwiZG9jcyI6WyJUaGUgZmV3ZXN0IHNlY29uZHMgZnJvbSB0aGUgQXNrIHRpbWUgdG8gdGhlIERlYWRsaW5lLiJdLCJ0eXBlIjoiaTY0IiwidmFsdWUiOiIxIn0seyJuYW1lIjoiTUlOX01JTklNVU1fQ09ORklERU5DRSIsImRvY3MiOlsiQmFzaXMgcG9pbnRzLiJdLCJ0eXBlIjoidTE2IiwidmFsdWUiOiI1MTAwIn0seyJuYW1lIjoiTUlOX09VVENPTUVfQ09VTlQiLCJ0eXBlIjoidTgiLCJ2YWx1ZSI6IjIifSx7Im5hbWUiOiJNSU5fUkVWSUVXX1dJTkRPVyIsImRvY3MiOlsiVGhlIHNob3J0ZXN0IFJldmlldyB3aW5kb3c6IHdpdGggaXQsIGFuIEFuc3dlciBpcyBmaW5hbCB3aGVuIGl0IGlzIHBvc3RlZCwiLCJzbyB0aGUgUmV2aWV3ZXIgY2FuIG9ubHkgVmV0byB3aGlsZSB0aGUgUXVlc3Rpb24gaXMgUGVuZGluZy4iXSwidHlwZSI6InU2NCIsInZhbHVlIjoiMCJ9LHsibmFtZSI6Ik1JTl9TUEVDSUZJQ0FUSU9OX0xFTkdUSCIsImRvY3MiOlsiQnl0ZSBsZW5ndGggb2YgdGhlIHNob3J0ZXN0IFNwZWNpZmljYXRpb24gZmlsZS4iXSwidHlwZSI6InUzMiIsInZhbHVlIjoiMSJ9LHsibmFtZSI6IlBBTkVMX01FTUJFUl9OQU1FX0xFTkdUSCIsImRvY3MiOlsiQnl0ZSBsZW5ndGggb2YgYSBQYW5lbCBtZW1iZXIncyBzbHVnIG5hbWUgaW4gdGhlIENvbmZpZy4iXSwidHlwZSI6InU4IiwidmFsdWUiOiIzMiJ9LHsibmFtZSI6IlBBTkVMX01FTUJFUl9TTE9UUyIsImRvY3MiOlsiTnVtYmVyIG9mIFBhbmVsIG1lbWJlciBzbG90cyBzdG9yZWQgaW4gdGhlIENvbmZpZy4iXSwidHlwZSI6InU4IiwidmFsdWUiOiIzMiJ9LHsibmFtZSI6IlFVRVNUSU9OX1NFRUQiLCJ0eXBlIjoiYnl0ZXMiLCJ2YWx1ZSI6IlsxMTMsIDExNywgMTAxLCAxMTUsIDExNiwgMTA1LCAxMTEsIDExMF0ifSx7Im5hbWUiOiJSRU5FV0FMX0RFTEFZIiwiZG9jcyI6WyJTZWNvbmRzIGFuIEF0dGVtcHQgcmVxdWVzdCBzdGF5cyBvcGVuIHdpdGhvdXQgYSByZXBvcnQuIEFmdGVyIHRoYXQsIGFueW9uZSIsImNhbiByZW5ldyBpdCB3aXRoIGEgbmV3IHJlcXVlc3QgbnVtYmVyLCB3aGljaCBjb3VudHMgbm8gQXR0ZW1wdC4gQSByZXF1ZXN0IiwiZ29lcyB3aXRob3V0IGEgcmVwb3J0IHdoZW4gaXRzIHJ1biBzdG9wcyBiZWZvcmUgcmVwb3J0aW5nLiJdLCJ0eXBlIjoiaTY0IiwidmFsdWUiOiI2MCJ9LHsibmFtZSI6IlJPVVRFX1NFRUQiLCJkb2NzIjpbIlRoZSBmaXJzdCBzZWVkIG9mIGEgUm91dGUncyBhY2NvdW50LiBUaGUgc2Vjb25kIGlzIHRoZSBSb3V0ZSdzIGJ5dGUuIl0sInR5cGUiOiJieXRlcyIsInZhbHVlIjoiWzExNCwgMTExLCAxMTcsIDExNiwgMTAxXSJ9XX0='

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

export type PanelMember = {
  name: number[]
  open: boolean
}

export const panelMemberCodec = getStructCodec([
  ['name', getArrayCodec(getU8Codec(), { size: 32 })],
  ['open', getBooleanCodec()],
])

export type Config = {
  params: ConfigParams
  panelMembers: PanelMember[]
  defaultPanelMembers: number
  bump: number
  reserved: number[]
}

export const configCodec = getStructCodec([
  ['params', configParamsCodec],
  ['panelMembers', getArrayCodec(panelMemberCodec, { size: 32 })],
  ['defaultPanelMembers', getU32Codec()],
  ['bump', getU8Codec()],
  ['reserved', getArrayCodec(getU8Codec(), { size: 64 })],
])

export type Finalized = {
  question: Address
}

export const finalizedCodec = getStructCodec([
  ['question', getAddressCodec()],
])

export type MemberPick =
  | { __kind: 'Outcome'; index: number; confidence: number }
  | { __kind: 'Unknown' }
  | { __kind: 'Failed' }

export const memberPickCodec = getDiscriminatedUnionCodec([
  ['Outcome', getStructCodec([
    ['index', getU8Codec()],
    ['confidence', getU16Codec()],
  ])],
  ['Unknown', getUnitCodec()],
  ['Failed', getUnitCodec()],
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
  members: number
  threshold: number
}

export const panelConfigCodec = getStructCodec([
  ['attemptInterval', getU64Codec()],
  ['minimumConfidence', getU16Codec()],
  ['members', getU32Codec()],
  ['threshold', getU8Codec()],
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
  | { __kind: 'AttemptResult'; requestNumber: number; picks: MemberPick[] }
  | { __kind: 'SpecificationRejected'; requestNumber: number }
  | { __kind: 'UncountedRun'; requestNumber: number }

export const reportCodec = getDiscriminatedUnionCodec([
  ['AttemptResult', getStructCodec([
    ['requestNumber', getU32Codec()],
    ['picks', getArrayCodec(memberPickCodec, { size: getU32Codec() })],
  ])],
  ['SpecificationRejected', getStructCodec([
    ['requestNumber', getU32Codec()],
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
  reserved: number[]
}

export const routeSettingsCodec = getStructCodec([
  ['route', routeCodec],
  ['params', routeParamsCodec],
  ['bump', getU8Codec()],
  ['reserved', getArrayCodec(getU8Codec(), { size: 64 })],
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

  writeReportFromPanelMember(
    runtime: Runtime<unknown>,
    input: PanelMember,
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReport(runtime, new Uint8Array(panelMemberCodec.encode(input)), remainingAccounts, computeConfig)
  }

  writeReportFromPanelMembers(
    runtime: Runtime<unknown>,
    inputs: PanelMember[],
    remainingAccounts: SolanaAccountMeta[],
    computeConfig?: SolanaComputeConfig,
  ) {
    return this.writeReportFromBorshEncodedVec(
      runtime,
      inputs.map((input) => new Uint8Array(panelMemberCodec.encode(input))),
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
