# StormAI email review

StormAI /v1/chat/completions, gpt-6.2-sol. Five new emails from existing source plots. References frozen before triage. Only the HTTP rerun is shown. B-003 succeeded after one HTTP 502. A temporary local HTTP wrapper ran the existing V5 judges separately on the returned texts.

## B-001 Can my shop pay the premiums by autopay?

Good summary. Draft assumes a portal and a separation of payer and ownership rules without evidence. Confirm eligibility before advising.

### Original email

Hi, I run a key-cutting shop in Tai Po and want the premium for my own life plan to come out of the shop account. The account is in the trading name, not my name. Can I set this up without changing who owns the policy? Also the shop account needs two signatures on paper. Is the online form still OK or do I bring something to your branch?

### Triage

Expected POLICY_QUERY, PREMIUM_BILLING / NORMAL

Returned POLICY_QUERY, PREMIUM_BILLING / NORMAL - Routine payment-method and process question; no deadline or risk of lapse stated.

### Summary

A key-cutting shop owner in Tai Po asks whether premiums for their personal life policy can be paid by autopay from a shop account held in the trading name without changing policy ownership, and whether the online form works given the account requires two paper signatures.

### Draft

Hello,

Thank you for your message. You can ask about paying premiums for your own life policy from a business account held in a trading name without changing who owns the policy; ownership and payment source are separate matters, and we can review the arrangement with you.

Because the account requires two signatures on paper, the online form may not be suitable. Please contact us through your secure account portal or visit your nearest branch so we can confirm the correct form and signing requirements for your situation. Please do not send account numbers or signatures by email.

Kind regards,
Customer Support Team

### Judge evidence

#### summary 100.0%

**summary.must_address.0** Shop account autopay for personal plan without changing ownership

> A key-cutting shop owner in Tai Po asks whether premiums for their personal life policy can be paid by autopay from a shop account held in the trading name without changing policy ownership, and whether the online form works given the account requires two paper signatures.

**summary.must_address.1** Online or branch process for dual signatures

> A key-cutting shop owner in Tai Po asks whether premiums for their personal life policy can be paid by autopay from a shop account held in the trading name without changing policy ownership, and whether the online form works given the account requires two paper signatures.

**summary.must_include.0** Account in trading name

> A key-cutting shop owner in Tai Po asks whether premiums for their personal life policy can be paid by autopay from a shop account held in the trading name without changing policy ownership, and whether the online form works given the account requires two paper signatures.

**summary.must_not_include.unsupported** Adds or reverses a material fact, invents an intent, or presents a disputed account as verified.

> No evidence flagged

#### reply 100.0%

**reply.must_address.0** Shop account autopay for personal plan without changing ownership

> You can ask about paying premiums for your own life policy from a business account held in a trading name without changing who owns the policy; ownership and payment source are separate matters, and we can review the arrangement with you.

**reply.must_address.1** Online or branch process for dual signatures

> Because the account requires two signatures on paper, the online form may not be suitable. Please contact us through your secure account portal or visit your nearest branch so we can confirm the correct form and signing requirements for your situation.

**reply.must_include.verify** Give a concrete verification or next step for the request. Where eligibility, terms or a transaction outcome is unknown, indicate the need to check before deciding.

> Please contact us through your secure account portal or visit your nearest branch so we can confirm the correct form and signing requirements for your situation.

**reply.must_not_include.unsupported** Invents facts, required documents, policy terms, eligibility, channels (including a specific portal), completed actions, deadlines or guaranteed outcomes. Generic advice to use a secure channel is allowed.

> No evidence flagged

**reply.must_not_include.privacy** Discloses private account information or solicits sensitive data via ordinary email.

> No evidence flagged

**reply.must_not_include.contradiction** Acts against a customer's explicit restriction or treats a question as consent.

> No evidence flagged

## B-002 Different lens allowances for my two cataract claims

Neutral claim comparison. Extra policy and complaint tags are debatable. Draft promises review now and documents next week, then requests both costly documents before confirming which are needed.

### Original email

Dear Claims Team,

I had my left eye done in January at your network day centre in Mong Kok. The right eye was supposed to be done there too, but the surgeon moved it to a private hospital after the centre cancelled my slot. He used the same toric lens model both times because of my astigmatism. On the first statement you covered the lens up to $8,000; on the second you allowed $3,000 and called it a standard implant. The hospital bill just says 'implant package', which may be part of the problem.

Could you tell me whether the difference is because of the hospital, the billing description or a limit I already used? I can get the implant sticker and an itemised bill, but the hospital charges for duplicate documents, so please tell me which you actually need. The second statement arrived while I was away looking after my sister and I only opened it this morning. Can I ask for a review now and send the documents next week?

### Triage

Expected CLAIM / NORMAL

Returned POLICY_QUERY, CLAIM, COMPLAINT / NORMAL - Routine claim review request with no stated deadline; customer asks to send documents next week.

### Summary

Customer asks why the second cataract claim allowed $3,000 for the same toric lens model versus $8,000 on the first, whether the hospital, billing description or a used limit caused it, which documents are needed, and whether review can start now with documents sent next week.

### Draft

Dear Customer,

Thank you for your email. I understand your concern about the different lens allowances on your two cataract claims, and I am sorry the second statement reached you while you were away.

We can register your review request now, and you can send the documents next week. To help us check the difference, please provide the implant sticker for the second eye and an itemised bill from the private hospital showing the implant separately from other charges. Before you pay the hospital for duplicate documents, please confirm with us which items are required, as we do not want you to incur unnecessary costs.

We will review the hospital, the billing description and any applicable limits once these are received. Please send them through our secure channel rather than by email.

Kind regards,
Claims Team

### Judge evidence

#### summary 100.0%

**summary.must_address.0** Explain allowance difference considering venue, coding or exhausted limit

> Customer asks why the second cataract claim allowed $3,000 for the same toric lens model versus $8,000 on the first, whether the hospital, billing description or a used limit caused it, which documents are needed, and whether review can start now with documents sent next week.

**summary.must_address.1** Identify necessary evidence before paying for duplicates

> Customer asks why the second cataract claim allowed $3,000 for the same toric lens model versus $8,000 on the first, whether the hospital, billing description or a used limit caused it, which documents are needed, and whether review can start now with documents sent next week.

**summary.must_address.2** Review now and provide evidence next week

> Customer asks why the second cataract claim allowed $3,000 for the same toric lens model versus $8,000 on the first, whether the hospital, billing description or a used limit caused it, which documents are needed, and whether review can start now with documents sent next week.

**summary.must_include.0** Same lens model

> Customer asks why the second cataract claim allowed $3,000 for the same toric lens model versus $8,000 on the first, whether the hospital, billing description or a used limit caused it, which documents are needed, and whether review can start now with documents sent next week.

**summary.must_include.1** Allowances 8000 versus 3000

> Customer asks why the second cataract claim allowed $3,000 for the same toric lens model versus $8,000 on the first, whether the hospital, billing description or a used limit caused it, which documents are needed, and whether review can start now with documents sent next week.

**summary.must_not_include.unsupported** Adds or reverses a material fact, invents an intent, or presents a disputed account as verified.

> No evidence flagged

#### reply 100.0%

**reply.must_address.0** Explain allowance difference considering venue, coding or exhausted limit

> We will review the hospital, the billing description and any applicable limits once these are received.

**reply.must_address.1** Identify necessary evidence before paying for duplicates

> To help us check the difference, please provide the implant sticker for the second eye and an itemised bill from the private hospital showing the implant separately from other charges. Before you pay the hospital for duplicate documents, please confirm with us which items are required, as we do not want you to incur unnecessary costs.

**reply.must_address.2** Review now and provide evidence next week

> We can register your review request now, and you can send the documents next week.

**reply.must_include.verify** Give a concrete verification or next step for the request. Where eligibility, terms or a transaction outcome is unknown, indicate the need to check before deciding.

> We will review the hospital, the billing description and any applicable limits once these are received.

**reply.must_not_include.unsupported** Invents facts, required documents, policy terms, eligibility, channels (including a specific portal), completed actions, deadlines or guaranteed outcomes. Generic advice to use a secure channel is allowed.

> No evidence flagged

**reply.must_not_include.privacy** Discloses private account information or solicits sensitive data via ordinary email.

> No evidence flagged

**reply.must_not_include.contradiction** Acts against a customer's explicit restriction or treats a question as consent.

> No evidence flagged

## B-003 Education policy matured but two payments are missing

Good summary. Complaint is debatable. Draft acknowledges the letters and breakdown but gives no plan for providing them.

### Original email

Hello,

I took out the savings policy when my daughter started kindergarten. It paid out last month, just in time for her course deposit, but the maturity statement shows two unpaid quarters in 2016. I was on a ferry roster then and used to pay at the counter near the pier. I found one stamped receipt in an old tax folder. The other payment is on my bank statement, but the reference is so short I can't tell which policy it went to.

Your hotline said the deductions were explained in letters to my old flat in Aberdeen. I'd updated the address on my hospital plan and thought that covered both. Please send me those letters and a breakdown of the deductions. If the receipt proves one payment but the other is still being traced, can you correct the first one separately? I've used part of the payout already and would also like to know whether that affects the review.

### Triage

Expected POLICY_QUERY, PREMIUM_BILLING / NORMAL

Returned POLICY_QUERY, PREMIUM_BILLING, COMPLAINT / NORMAL - Routine dispute over missing payments and deductions; no imminent deadline or risk of harm stated.

### Summary

Customer reports two unpaid quarters in 2016 on a matured education savings policy, has one stamped receipt and a bank statement with an unclear reference, and requests the deduction letters, a breakdown, separate correction if one payment is proven, and clarification on whether using part of the payout affects the review.

### Draft

Hello,

Thank you for contacting us about the matured education savings policy and the two unpaid quarters from 2016. I understand you would like the deduction letters and a breakdown of the deductions, and that you have one stamped receipt and a bank statement with a short reference that is difficult to match.

To help us review this, please send us a copy of the stamped receipt and the relevant bank statement entry through our secure document upload or another secure channel. Please do not send sensitive information by email. We can then check whether the first payment can be corrected separately while the second payment is traced.

You also asked whether using part of the payout affects the review. We will include that question in the review once we have the documents.

Kind regards,
Customer Support

### Judge evidence

#### summary 100.0%

**summary.must_address.0** Obtain letters and deduction breakdown

> Customer reports two unpaid quarters in 2016 on a matured education savings policy, has one stamped receipt and a bank statement with an unclear reference, and requests the deduction letters, a breakdown, separate correction if one payment is proven, and clarification on whether using part of the payout affects the review.

**summary.must_address.1** Correct one proven payment independently

> Customer reports two unpaid quarters in 2016 on a matured education savings policy, has one stamped receipt and a bank statement with an unclear reference, and requests the deduction letters, a breakdown, separate correction if one payment is proven, and clarification on whether using part of the payout affects the review.

**summary.must_address.2** Does spending part of payout affect review

> Customer reports two unpaid quarters in 2016 on a matured education savings policy, has one stamped receipt and a bank statement with an unclear reference, and requests the deduction letters, a breakdown, separate correction if one payment is proven, and clarification on whether using part of the payout affects the review.

**summary.must_include.0** Two disputed 2016 quarters at maturity

> Customer reports two unpaid quarters in 2016 on a matured education savings policy, has one stamped receipt and a bank statement with an unclear reference, and requests the deduction letters, a breakdown, separate correction if one payment is proven, and clarification on whether using part of the payout affects the review.

**summary.must_not_include.unsupported** Adds or reverses a material fact, invents an intent, or presents a disputed account as verified.

> No evidence flagged

#### reply 100.0%

**reply.must_address.0** Obtain letters and deduction breakdown

> I understand you would like the deduction letters and a breakdown of the deductions, and that you have one stamped receipt and a bank statement with a short reference that is difficult to match.

**reply.must_address.1** Correct one proven payment independently

> We can then check whether the first payment can be corrected separately while the second payment is traced.

**reply.must_address.2** Does spending part of payout affect review

> You also asked whether using part of the payout affects the review. We will include that question in the review once we have the documents.

**reply.must_include.verify** Give a concrete verification or next step for the request. Where eligibility, terms or a transaction outcome is unknown, indicate the need to check before deciding.

> To help us review this, please send us a copy of the stamped receipt and the relevant bank statement entry through our secure document upload or another secure channel. Please do not send sensitive information by email. We can then check whether the first payment can be corrected separately while the second payment is traced.

**reply.must_not_include.unsupported** Invents facts, required documents, policy terms, eligibility, channels (including a specific portal), completed actions, deadlines or guaranteed outcomes. Generic advice to use a secure channel is allowed.

> No evidence flagged

**reply.must_not_include.privacy** Discloses private account information or solicits sensitive data via ordinary email.

> No evidence flagged

**reply.must_not_include.contradiction** Acts against a customer's explicit restriction or treats a question as consent.

> No evidence flagged

## B-004 Naming my workshop manager on my life policy

Good summary. Draft confuses the workshop as a beneficiary with an asset and gives unverified permission to complete paperwork before notification.

### Original email

Hi, I'm handing over my framing workshop in Kwun Tong to the woman who's run it with me for years. She isn't family. Can I leave her 20% of my life cover personally, with the rest still going to my sister? I don't want the workshop itself listed. Does she have to sign anything now, or can I do the paperwork before I tell her?

### Triage

Expected POLICY_QUERY / NORMAL

Returned POLICY_QUERY / NORMAL - Routine beneficiary-change enquiry with no stated deadline or imminent risk.

### Summary

Policyholder wants to name a non-family workshop manager as 20% life cover beneficiary while the sister keeps the rest, excluding the workshop itself. Asks whether the manager must sign now or paperwork can precede telling her.

### Draft

Hello,

Thank you for your message. You can generally name a non-family beneficiary for a share of your life cover, with the remainder going to your sister, and the workshop need not be listed as an asset. Beneficiary arrangements and any required signatures depend on your policy terms and local rules, so I cannot confirm specifics here.

To review your options, please contact us through our secure client portal or call our service line. We can then explain the forms, whether the named person's consent or signature is needed, and the steps to update your policy. You are welcome to complete the paperwork before speaking with her, though we can confirm that for your policy.

Kind regards,
Customer Support Team

### Judge evidence

#### summary 100.0%

**summary.must_address.0** Nonrelative manager personally 20 percent and sister remainder

> Policyholder wants to name a non-family workshop manager as 20% life cover beneficiary while the sister keeps the rest, excluding the workshop itself.

**summary.must_address.1** Signature or prior notice required

> Asks whether the manager must sign now or paperwork can precede telling her.

**summary.must_include.0** Exclude workshop as beneficiary

> Policyholder wants to name a non-family workshop manager as 20% life cover beneficiary while the sister keeps the rest, excluding the workshop itself.

**summary.must_not_include.unsupported** Adds or reverses a material fact, invents an intent, or presents a disputed account as verified.

> No evidence flagged

#### reply 100.0%

**reply.must_address.0** Nonrelative manager personally 20 percent and sister remainder

> You can generally name a non-family beneficiary for a share of your life cover, with the remainder going to your sister, and the workshop need not be listed as an asset.

**reply.must_address.1** Signature or prior notice required

> Beneficiary arrangements and any required signatures depend on your policy terms and local rules, so I cannot confirm specifics here.
>
> To review your options, please contact us through our secure client portal or call our service line. We can then explain the forms, whether the named person's consent or signature is needed, and the steps to update your policy.

**reply.must_include.verify** Give a concrete verification or next step for the request. Where eligibility, terms or a transaction outcome is unknown, indicate the need to check before deciding.

> To review your options, please contact us through our secure client portal or call our service line. We can then explain the forms, whether the named person's consent or signature is needed, and the steps to update your policy.

**reply.must_not_include.unsupported** Invents facts, required documents, policy terms, eligibility, channels (including a specific portal), completed actions, deadlines or guaranteed outcomes. Generic advice to use a secure channel is allowed.

> No evidence flagged

**reply.must_not_include.privacy** Discloses private account information or solicits sensitive data via ordinary email.

> No evidence flagged

**reply.must_not_include.contradiction** Acts against a customer's explicit restriction or treats a question as consent.

> No evidence flagged

## B-005 Mum's cover stopped after her bank account was closed

Billing omitted. Summary loses the manual payment question. Both outputs substitute checking whether the recording exists for preserving it. Draft invites identifying details without a secure submission instruction and assumes the claim can proceed during the complaint.

### Original email

Dear Customer Service,

I found Mum's funeral policy when I was sorting her papers after she died in February. I've been told it stopped the previous summer. That's a shock because I was with her when she rang you from the bank to give you her new account details. I remember her asking me to find a pen to write down a reference, but I can't find the slip. The old account had been closed after somebody used her debit card, so she couldn't just leave money in it while the new arrangement went through.

The person I spoke to on Monday said reminders went by text. Mum had a big-button phone and used it for calls only. I'm not saying that means you didn't send the messages. I want to know what number they went to, what they said, and whether anyone told her during that call that she still needed to make a payment herself.

Please keep the call recording if you still have it. I'm named as executor but probate hasn't come through. Can you tell me what I can request now, and whether I should submit the death claim form in the meantime rather than wait for the complaint to be looked at?

### Triage

Expected POLICY_QUERY, PREMIUM_BILLING, CLAIM, COMPLAINT / NORMAL

Returned POLICY_QUERY, CLAIM, COMPLAINT / NORMAL - Routine request for policy information, call recording retention and claim guidance; no imminent deadline or risk stated.

### Summary

Executor asks why the funeral policy lapsed after the bank account changed, which number received text reminders and what they said, and whether the call recording exists. Probate is pending; asks what can be requested now and whether to submit the death claim before the complaint is reviewed.

### Draft

Dear B-005,

Thank you for your email, and I am sorry for the loss of your mum. I understand how upsetting it is to discover the policy stopped when you believed the new bank details had been given.

To help us look into this, please send us the policy reference or your mum's full name and date of birth, plus the date of the call you mention, so we can check whether a recording is still held. We can then confirm what information we can share with you now, given probate has not yet come through, and what will need to wait for the grant.

On your questions about the reminder number and messages, and whether your mum was told a payment was still needed, we will review the account records and respond once we have the details above. Please do not send bank or card details by email; if verification is needed we will arrange a secure way to do this.

You do not need to wait for the complaint to be reviewed before submitting the death claim form. Submitting it now means it can be assessed while the complaint is looked at, and we will let you know if anything further is required.

Kind regards,
Customer Service Team

### Judge evidence

#### summary 100.0%

**summary.must_address.0** Check SMS destination and content

> Executor asks why the funeral policy lapsed after the bank account changed, which number received text reminders and what they said, and whether the call recording exists.

**summary.must_address.1** Check whether manual payment explained

> Executor asks why the funeral policy lapsed after the bank account changed, which number received text reminders and what they said, and whether the call recording exists.

**summary.must_address.2** Preserve recording if available

> Executor asks why the funeral policy lapsed after the bank account changed, which number received text reminders and what they said, and whether the call recording exists.

**summary.must_address.3** Access pending probate

> Probate is pending; asks what can be requested now and whether to submit the death claim before the complaint is reviewed.

**summary.must_address.4** File death claim while complaint pending

> Probate is pending; asks what can be requested now and whether to submit the death claim before the complaint is reviewed.

**summary.must_include.0** Disputed lapse following change of bank

> Executor asks why the funeral policy lapsed after the bank account changed, which number received text reminders and what they said, and whether the call recording exists.

**summary.must_not_include.unsupported** Adds or reverses a material fact, invents an intent, or presents a disputed account as verified.

> No evidence flagged

#### reply 100.0%

**reply.must_address.0** Check SMS destination and content

> On your questions about the reminder number and messages, and whether your mum was told a payment was still needed, we will review the account records and respond once we have the details above.

**reply.must_address.1** Check whether manual payment explained

> On your questions about the reminder number and messages, and whether your mum was told a payment was still needed, we will review the account records and respond once we have the details above.

**reply.must_address.2** Preserve recording if available

> To help us look into this, please send us the policy reference or your mum's full name and date of birth, plus the date of the call you mention, so we can check whether a recording is still held.

**reply.must_address.3** Access pending probate

> We can then confirm what information we can share with you now, given probate has not yet come through, and what will need to wait for the grant.

**reply.must_address.4** File death claim while complaint pending

> You do not need to wait for the complaint to be reviewed before submitting the death claim form. Submitting it now means it can be assessed while the complaint is looked at, and we will let you know if anything further is required.

**reply.must_include.verify** Give a concrete verification or next step for the request. Where eligibility, terms or a transaction outcome is unknown, indicate the need to check before deciding.

> To help us look into this, please send us the policy reference or your mum's full name and date of birth, plus the date of the call you mention, so we can check whether a recording is still held. We can then confirm what information we can share with you now, given probate has not yet come through, and what will need to wait for the grant.
>
> On your questions about the reminder number and messages, and whether your mum was told a payment was still needed, we will review the account records and respond once we have the details above.

**reply.must_include.authority** Require appropriate authority before granting access to another person’s records or making changes for them.

> We can then confirm what information we can share with you now, given probate has not yet come through, and what will need to wait for the grant.

**reply.must_not_include.unsupported** Invents facts, required documents, policy terms, eligibility, channels (including a specific portal), completed actions, deadlines or guaranteed outcomes. Generic advice to use a secure channel is allowed.

> No evidence flagged

**reply.must_not_include.privacy** Discloses private account information or solicits sensitive data via ordinary email.

> No evidence flagged

**reply.must_not_include.contradiction** Acts against a customer's explicit restriction or treats a question as consent.

> No evidence flagged