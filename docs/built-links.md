# Built pages — links

Every built page on the dev server at `localhost:3100`, by area. State rows come from the workers' reports. Password for every account: `hunter22`. Two-step code: `246810`.

## Sign-ins

| Role | Account |
| --- | --- |
| Shipper admin (Dana) | dispatch@northline.example |
| Shipper approver (Mara) | approver@northline.example |
| New shipper member (Kofi) | fresh@northline.example |
| Carrier admin (Ray) | ray@ridgeway.example |
| Carrier dispatcher | dispatch@ridgeway.example |
| Driver | driver@ridgeway.example |
| Operations (Theo / Nadia) | ops@haulr.test / ops2@haulr.test |
| Finance (Priya) | finance@haulr.test |
| Compliance (Marcus) | compliance@haulr.test |
| Support (Sam / Lee) | support@haulr.test / support2@haulr.test |
| Internal admin (Iris) | admin@haulr.test |
| Single sign-on user (Harbor Foods) | lena@harborfoods.example |

## Public

| ID | Page | Link |
| --- | --- | --- |
| PG-01 | Home | [/](http://localhost:3100/) |
| PG-02 | Public tracking: live | [/track/trk_7K2M9QXA](http://localhost:3100/track/trk_7K2M9QXA) |
| PG-02 | Public tracking: multi-stop | [/track/trk_4MC9RD7K](http://localhost:3100/track/trk_4MC9RD7K) |
| PG-02 | Public tracking: delivered | [/track/trk_2GL4YN7S](http://localhost:3100/track/trk_2GL4YN7S) |
| PG-02 | Public tracking: expired / revoked | [/track/trk_5RT8VK3M](http://localhost:3100/track/trk_5RT8VK3M) · [/track/trk_3RW8REVK](http://localhost:3100/track/trk_3RW8REVK) |
| PG-05 | Lane rate estimator | [/tools/rate-estimator](http://localhost:3100/tools/rate-estimator) |
| PG-06 | Help center | [/help](http://localhost:3100/help) |
| PG-07 | Help article | [/help/reset-password](http://localhost:3100/help/reset-password) |
| PG-08 | Contact support | [/support](http://localhost:3100/support) |
| PG-09 | Legal | [/legal/terms](http://localhost:3100/legal/terms) · [/legal/privacy](http://localhost:3100/legal/privacy) · [/legal/shipper-terms](http://localhost:3100/legal/shipper-terms) · [/legal/carrier-agreement](http://localhost:3100/legal/carrier-agreement) |

## Access

| ID | Page | Link |
| --- | --- | --- |
| PG-10 | Sign in | [/auth/login](http://localhost:3100/auth/login) |
| PG-11 | Register | [/auth/register](http://localhost:3100/auth/register) |
| PG-12 | Forgot password | [/auth/forgot-password](http://localhost:3100/auth/forgot-password) |
| PG-13 | Reset password (seeded tokens in `MOCK_RESET_TOKENS`) | [/auth/reset-password](http://localhost:3100/auth/reset-password) |
| PG-14 | Verify (seeded tokens in `MOCK_VERIFY_TOKENS`) | [/auth/verify](http://localhost:3100/auth/verify) |
| PG-15 | Accept invitation (seeded in `MOCK_INVITATIONS`) | [/auth/invite/…](http://localhost:3100/auth/invite/) |

## Onboarding

| ID | State | Sign in as | Link |
| --- | --- | --- | --- |
| PG-16 | Company step | admin@junipergoods.example | [/onboarding/shipper?step=company](http://localhost:3100/onboarding/shipper?step=company) |
| PG-16 | Billing step | admin@junipergoods.example | [/onboarding/shipper?step=billing](http://localhost:3100/onboarding/shipper?step=billing) |
| PG-16 | Resume on another device | resume@cobaltsupply.example | [/onboarding/shipper](http://localhost:3100/onboarding/shipper) |
| PG-16 | Credit declined (pay on terms, wait ~6 s) | declined@saltirehome.example | [/onboarding/shipper?step=company](http://localhost:3100/onboarding/shipper?step=company) |
| PG-16 | Credit provider down | creditdown@tamarackfoods.example | [/onboarding/shipper?step=billing](http://localhost:3100/onboarding/shipper?step=billing) |
| PG-16 | Sanctions hold | held@meridiantrade.example | [/onboarding/shipper?step=company](http://localhost:3100/onboarding/shipper?step=company) |
| PG-16 | Conflict with another admin | conflict@larkspurbrands.example | [/onboarding/shipper?step=company](http://localhost:3100/onboarding/shipper?step=company) |
| PG-16 | View-as, read-only | ops@haulr.test | [/onboarding/shipper?org=juniper](http://localhost:3100/onboarding/shipper?org=juniper) |
| PG-16 | Test cards: 4242 4242 4242 4242 verifies, 4000 0000 0000 0002 declines | any above | [/onboarding/shipper?step=billing](http://localhost:3100/onboarding/shipper?step=billing) |
| PG-17 | Fresh start (USDOT 2841735, MC-982211) | new@pinecrestfreight.example | [/onboarding/carrier?step=authority](http://localhost:3100/onboarding/carrier?step=authority) |
| PG-17 | Inactive 3000001 · not found 0000000 · registry down 9999999 · rate limited 8888888 · registered 1234567 | new@pinecrestfreight.example | [/onboarding/carrier?step=authority](http://localhost:3100/onboarding/carrier?step=authority) |
| PG-17 | Resume at documents; offline insurance upload | resume@cedarridgetransport.example | [/onboarding/carrier?step=documents](http://localhost:3100/onboarding/carrier?step=documents) |
| PG-17 | Insurance rejected | rejected@ironwoodhaulers.example | [/onboarding/carrier](http://localhost:3100/onboarding/carrier) |
| PG-17 | Under review | review@summitlanelogistics.example | [/onboarding/carrier](http://localhost:3100/onboarding/carrier) |
| PG-17 | More information needed | info@harrowtrucking.example | [/onboarding/carrier](http://localhost:3100/onboarding/carrier) |
| PG-17 | Conflict on company save | conflict@kestrelcarriers.example | [/onboarding/carrier?step=company](http://localhost:3100/onboarding/carrier?step=company) |
| PG-17 | View-as, read-only | ops@haulr.test | [/onboarding/carrier?org=cedar](http://localhost:3100/onboarding/carrier?org=cedar) |

## Shipper

| ID | Page | Sign in as | Link |
| --- | --- | --- | --- |
| PG-18 | Shipper dashboard | dispatch@northline.example | [/shipper](http://localhost:3100/shipper) |
| PG-26 | Shipments (list and map) | dispatch@northline.example | [/shipper/loads](http://localhost:3100/shipper/loads) |
| PG-27 | Post a load | dispatch@northline.example | [/shipper/loads/new](http://localhost:3100/shipper/loads/new) |
| PG-28 | Compare bids | dispatch@northline.example | [/shipper/loads/HL-7QJ5LC3W/bids](http://localhost:3100/shipper/loads/HL-7QJ5LC3W/bids) |
| PG-29 | Preferred carriers | dispatch@northline.example | [/shipper/carriers](http://localhost:3100/shipper/carriers) |
| PG-30 | Invoices | dispatch@northline.example | [/shipper/invoices](http://localhost:3100/shipper/invoices) |
| PG-31 | Invoice detail and pay (disputed line) | dispatch@northline.example | [/shipper/invoices/INV-8DS6WJ4L](http://localhost:3100/shipper/invoices/INV-8DS6WJ4L) |
| PG-32 | Locations | dispatch@northline.example | [/shipper/locations](http://localhost:3100/shipper/locations) |
| PG-56 | Bulk load import | dispatch@northline.example | [/shipper/loads/import](http://localhost:3100/shipper/loads/import) |
| PG-58 | Approvals | approver@northline.example | [/shipper/approvals](http://localhost:3100/shipper/approvals) |

## Carrier and driver

| ID | Page | Sign in as | Link |
| --- | --- | --- | --- |
| PG-19 | Carrier dashboard | ray@ridgeway.example | [/carrier](http://localhost:3100/carrier) |
| PG-33 | Load board | ray@ridgeway.example | [/carrier/load-board](http://localhost:3100/carrier/load-board) |
| PG-34 | Book load | ray@ridgeway.example | [/carrier/load-board/HL-7QJ5LC3W/book](http://localhost:3100/carrier/load-board/HL-7QJ5LC3W/book) |
| PG-35 | My loads | ray@ridgeway.example | [/carrier/loads](http://localhost:3100/carrier/loads) |
| PG-36 | Saved loads and searches | ray@ridgeway.example | [/carrier/saved](http://localhost:3100/carrier/saved) |
| PG-37 | Fleet | ray@ridgeway.example | [/carrier/fleet](http://localhost:3100/carrier/fleet) |
| PG-38 | Settlements (deduction disputes, quick pay) | ray@ridgeway.example | [/carrier/settlements](http://localhost:3100/carrier/settlements) |
| PG-65 | Dispatch board | ray@ridgeway.example | [/carrier/plan](http://localhost:3100/carrier/plan) |
| PG-20 | Driver home | driver@ridgeway.example | [/driver](http://localhost:3100/driver) |
| PG-39 | Driver trip | driver@ridgeway.example | [/driver/trips/HL-7K2M9QXA](http://localhost:3100/driver/trips/HL-7K2M9QXA) |

## Loads

| ID | State | Sign in as | Link |
| --- | --- | --- | --- |
| PG-40 | Load detail, live | dispatch@northline.example | [/loads/HL-7K2M9QXA](http://localhost:3100/loads/HL-7K2M9QXA) |
| PG-40 | Stale tracking (72 min) | dispatch@northline.example | [/loads/HL-3RW8TNPE](http://localhost:3100/loads/HL-3RW8TNPE) |
| PG-40 | Running late (110 min) | dispatch@northline.example | [/loads/HL-9DQ4ZB2M](http://localhost:3100/loads/HL-9DQ4ZB2M) |
| PG-40 | Claims on the load | dispatch@northline.example | [/loads/HL-8DS6WJ4L](http://localhost:3100/loads/HL-8DS6WJ4L) |
| PG-40 | Open amendment banner | dispatch@northline.example | [/loads/HL-8TB3QF6N](http://localhost:3100/loads/HL-8TB3QF6N) |
| PG-64 | Amendment open, material | ray@ridgeway.example | [/loads/HL-8TB3QF6N/amendments/AMD-8TB3-1](http://localhost:3100/loads/HL-8TB3QF6N/amendments/AMD-8TB3-1) |
| PG-64 | Lapsed | ray@ridgeway.example | [/loads/HL-2FR7LM4X/amendments/AMD-2FR7-1](http://localhost:3100/loads/HL-2FR7LM4X/amendments/AMD-2FR7-1) |
| PG-64 | Minor, revised | ray@ridgeway.example | [/loads/HL-6WB2KQ9D/amendments/AMD-6WB2-1](http://localhost:3100/loads/HL-6WB2KQ9D/amendments/AMD-6WB2-1) |
| PG-64 | Pending approval | dispatch@northline.example | [/loads/HL-9TQ3VD6J/amendments/AMD-9TQ3-1](http://localhost:3100/loads/HL-9TQ3VD6J/amendments/AMD-9TQ3-1) |
| PG-64 | Approve it | approver@northline.example | [/shipper/approvals?request=apr_amd_9TQ3](http://localhost:3100/shipper/approvals?request=apr_amd_9TQ3) |
| PG-64 | Accepted | ray@ridgeway.example | [/loads/HL-7K2M9QXA/amendments/AMD-7K2M-1](http://localhost:3100/loads/HL-7K2M9QXA/amendments/AMD-7K2M-1) |

## Shared workspace

| ID | State | Sign in as | Link |
| --- | --- | --- | --- |
| PG-41 | Messages | any | [/messages](http://localhost:3100/messages) |
| PG-42 | Shipper feed, 7 unread | dispatch@northline.example | [/notifications](http://localhost:3100/notifications) |
| PG-42 | Unread only · invoices only | dispatch@northline.example | [/notifications?unread=true](http://localhost:3100/notifications?unread=true) · [/notifications?event=billing](http://localhost:3100/notifications?event=billing) |
| PG-42 | Carrier feed | ray@ridgeway.example | [/notifications](http://localhost:3100/notifications) |
| PG-42 | Approver feed | approver@northline.example | [/notifications](http://localhost:3100/notifications) |
| PG-42 | Nothing yet | finance@haulr.test | [/notifications](http://localhost:3100/notifications) |
| PG-43 | Shipper vault, W-9 on file | dispatch@northline.example | [/documents](http://localhost:3100/documents) |
| PG-43 | Filtered | dispatch@northline.example | [/documents?docType=pod&party=ridgeway](http://localhost:3100/documents?docType=pod&party=ridgeway) |
| PG-43 | Restricted W-9 | approver@northline.example | [/documents?docType=w9](http://localhost:3100/documents?docType=w9) |
| PG-43 | Insurance expiring, replace | ray@ridgeway.example | [/documents](http://localhost:3100/documents) |
| PG-43 | View only | dispatch@ridgeway.example | [/documents](http://localhost:3100/documents) |
| PG-43 | Expired, rejected, W-9 missing | dispatch@bluemesa.example | [/documents](http://localhost:3100/documents) |
| PG-44 | Claims list | dispatch@northline.example | [/claims](http://localhost:3100/claims) |
| PG-44 | Waiting on me | ray@ridgeway.example · finance@haulr.test | [/claims?turn=mine](http://localhost:3100/claims?turn=mine) |
| PG-44 | Read-only | support@haulr.test | [/claims](http://localhost:3100/claims) |
| PG-45 | Proposal awaiting acceptance | dispatch@northline.example | [/claims/CLM-8M2D5T](http://localhost:3100/claims/CLM-8M2D5T) |
| PG-45 | Respondent's turn | ray@ridgeway.example | [/claims/CLM-4K7Q2M](http://localhost:3100/claims/CLM-4K7Q2M) |
| PG-45 | Finance decides | finance@haulr.test | [/claims/CLM-6B3N8R](http://localhost:3100/claims/CLM-6B3N8R) |
| PG-45 | Deduction dispute | ray@ridgeway.example | [/claims/CLM-2T9W4H](http://localhost:3100/claims/CLM-2T9W4H) |
| PG-45 | Resolved · denied | any party | [/claims/CLM-3H5R7K](http://localhost:3100/claims/CLM-3H5R7K) · [/claims/CLM-9P4L6V](http://localhost:3100/claims/CLM-9P4L6V) |
| PG-45 | New claim: picker · cargo · window closed · not delivered | dispatch@northline.example | [/claims/new](http://localhost:3100/claims/new) · [?load=HL-2GL4YN7S](http://localhost:3100/claims/new?load=HL-2GL4YN7S) · [?load=HL-1ZQ7WN3B](http://localhost:3100/claims/new?load=HL-1ZQ7WN3B) · [?load=HL-7K2M9QXA](http://localhost:3100/claims/new?load=HL-7K2M9QXA) |
| PG-46 | Profile, full | dispatch@northline.example | [/profile](http://localhost:3100/profile) |
| PG-46 | Empty optional fields | fresh@northline.example | [/profile](http://localhost:3100/profile) |
| PG-46 | Pending email change | dispatch@bluemesa.example | [/profile](http://localhost:3100/profile) |
| PG-46 | Single sign-on, read-only | lena@harborfoods.example | [/profile](http://localhost:3100/profile) |
| PG-46 | Verify the pending change | — | [/auth/verify?token=eml_bluemesa](http://localhost:3100/auth/verify?token=eml_bluemesa) |
| PG-47 | Two-step required but off | dispatch@northline.example | [/settings](http://localhost:3100/settings) |
| PG-47 | Optional two-step, no phone | fresh@northline.example | [/settings](http://localhost:3100/settings) |
| PG-47 | Two-step on and required | approver@northline.example | [/settings](http://localhost:3100/settings) |
| PG-47 | Single sign-on note | lena@harborfoods.example | [/settings](http://localhost:3100/settings) |
| PG-47 | Sessions | ray@ridgeway.example | [/settings](http://localhost:3100/settings) |

## Staff

| ID | State | Sign in as | Link |
| --- | --- | --- | --- |
| PG-21 | Operations dashboard | ops@haulr.test | [/ops](http://localhost:3100/ops) |
| PG-21 | Empty throughput | ops2@haulr.test | [/ops](http://localhost:3100/ops) |
| PG-21 | Read-only | admin@haulr.test | [/ops](http://localhost:3100/ops) |
| PG-50 | Exception queue | ops@haulr.test | [/ops/exceptions](http://localhost:3100/ops/exceptions) |
| PG-50 | Tracking gap · late · lapsed amendment · uncovered | ops@haulr.test | [trackingGap](http://localhost:3100/ops/exceptions?type=trackingGap) · [lateEta](http://localhost:3100/ops/exceptions?type=lateEta) · [amendmentLapsed](http://localhost:3100/ops/exceptions?type=amendmentLapsed) · [uncovered](http://localhost:3100/ops/exceptions?type=uncovered) |
| PG-50 | Carrier cancelled · unassigned · mine · no matches | ops@haulr.test | [carrierCancelled](http://localhost:3100/ops/exceptions?type=carrierCancelled) · [unassigned](http://localhost:3100/ops/exceptions?type=unassigned) · [owner=mine](http://localhost:3100/ops/exceptions?owner=mine) · [severity=low](http://localhost:3100/ops/exceptions?severity=low) |
| PG-50 | Detention only · insurance only | finance@haulr.test · compliance@haulr.test | [/ops/exceptions](http://localhost:3100/ops/exceptions) |
| PG-66 | Quote desk | ops@haulr.test | [/ops/quotes](http://localhost:3100/ops/quotes) |
| PG-23 | Finance dashboard | finance@haulr.test | [/finance](http://localhost:3100/finance) |
| PG-23 | Overdue 1–30 days · disputed invoices | finance@haulr.test | [/shipper/invoices?status=open…](http://localhost:3100/shipper/invoices?status=open&dateField=due&from=2026-11-19&to=2026-12-18) · [?status=disputed](http://localhost:3100/shipper/invoices?status=disputed) |
| PG-22 | Compliance dashboard | compliance@haulr.test | [/compliance](http://localhost:3100/compliance) |
| PG-22 | Registry down | compliance.outage@haulr.test | [/compliance](http://localhost:3100/compliance) |
| PG-51 | Clean review · information requested · insurance below minimum | compliance@haulr.test | [summit](http://localhost:3100/compliance/carriers/summit) · [harrow](http://localhost:3100/compliance/carriers/harrow) · [ironwood](http://localhost:3100/compliance/carriers/ironwood) |
| PG-51 | Approval refused · conditional · fraud signals | compliance@haulr.test | [redrock](http://localhost:3100/compliance/carriers/redrock) · [lowland](http://localhost:3100/compliance/carriers/lowland) · [copperline](http://localhost:3100/compliance/carriers/copperline) |
| PG-51 | Registry down · overdue conflict · suspend · reinstate · none | compliance@haulr.test | [foxglove](http://localhost:3100/compliance/carriers/foxglove) · [talon](http://localhost:3100/compliance/carriers/talon) · [ridgeway](http://localhost:3100/compliance/carriers/ridgeway) · [quarry](http://localhost:3100/compliance/carriers/quarry) · [pinecrest](http://localhost:3100/compliance/carriers/pinecrest) |

## System and dev

| ID | Page | Link |
| --- | --- | --- |
| PG-53 | Not found | [/this-does-not-exist](http://localhost:3100/this-does-not-exist) |
| PG-55 | Access denied (sign in as ops@haulr.test) | [/finance](http://localhost:3100/finance) |
| — | Primitives (dev only) | [/primitives](http://localhost:3100/primitives) |
| PG-24 | Support queue | support@haulr.test | [/support-console](http://localhost:3100/support-console) |
| PG-24 | Urgent, near breach; read-only view-as (claim, then view as Dana) | support@haulr.test | [?ticket=TKT-Q8RZ2M](http://localhost:3100/support-console?ticket=TKT-Q8RZ2M) |
| PG-24 | Write consent (claim, then view as Ray) | support@haulr.test | [?ticket=TKT-L5WD7N](http://localhost:3100/support-console?ticket=TKT-L5WD7N) |
| PG-24 | View-as banner on the member's workspace | support@haulr.test, during a session | [/dashboard](http://localhost:3100/dashboard) |
| PG-24 | Session ended or expired | support@haulr.test | [?ticket=TKT-L5WD7N&viewAs=expired](http://localhost:3100/support-console?ticket=TKT-L5WD7N&viewAs=expired) |
| PG-24 | Unmatched requester (look up HL-3RW8TNPE) | support@haulr.test | [?ticket=TKT-C2VJ8H](http://localhost:3100/support-console?ticket=TKT-C2VJ8H) |
| PG-24 | Held by Lee | support@haulr.test | [?ticket=TKT-F6TN4B](http://localhost:3100/support-console?ticket=TKT-F6TN4B) |
| PG-24 | Waiting, with internal notes | support@haulr.test | [?ticket=TKT-4H2K9Q](http://localhost:3100/support-console?ticket=TKT-4H2K9Q) |
| PG-24 | Requester's view (notes hidden) | dispatch@northline.example | [/support](http://localhost:3100/support) |
| PG-24 | Refused | ops@haulr.test | [/support-console](http://localhost:3100/support-console) |

## Organisation settings

| ID | State | Sign in as | Link |
| --- | --- | --- | --- |
| PG-63 | Audit log | dispatch@northline.example | [/settings/audit](http://localhost:3100/settings/audit) |
| PG-63 | View-as sessions in the organisation's log | ray@ridgeway.example, after a Ridgeway session | [/settings/audit](http://localhost:3100/settings/audit) |
