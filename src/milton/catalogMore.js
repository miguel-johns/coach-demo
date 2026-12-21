import { z } from 'zod'

const contactId = z.string().describe('A contact id from contacts.search, never a name')
const packageId = z.string().describe('A package id from packages.list')
const workflowId = z.string().describe('A workflow id from workflows.list')
const funnelId = z.string().describe('A funnel id from funnels.list')
const money = z.number().positive().max(10000)
const items = z
  .array(z.object({ item_id: z.string().describe('An item id from packages.list or pos.list_items'), qty: z.number().int().min(1).max(20).optional() }))
  .min(1)
  .max(20)

export const MORE_TOOLS = [
  {
    name: 'memberships.pause',
    tier: 'confirm',
    label: 'Paused a membership',
    description:
      'Pause any plan a contact has (membership, pack or subscription) so it stops billing. Same as payments.pause_membership. The pause starts today and needs the day billing resumes: pass end_date, or days for a length ("two weeks" is 14). If the owner gave neither, ask them which day; never pick a length. On that day it turns back on by itself and starts a new billing cycle. The owner confirms on a card.',
    input: z.object({
      contact_id: contactId,
      plan_id: z.string().describe('The plan_id from contacts.get plans'),
      days: z.number().int().min(1).max(365).optional().describe('How long the pause lasts, in days. Two weeks is 14.'),
      end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('The day billing resumes, YYYY-MM-DD. Use instead of days.'),
      reason: z.string().optional(),
      note: z.string().optional(),
    }),
  },
  {
    name: 'memberships.resume',
    tier: 'confirm',
    label: 'Asked to resume a membership',
    description:
      'Resume a paused membership early. Same as payments.resume_membership. The card asks which day to charge, set to today unless the owner named a day (pass it as charge_on). That day starts a new billing cycle.',
    input: z.object({
      contact_id: contactId,
      plan_id: z.string(),
      charge_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe('The day to charge, YYYY-MM-DD, only if the owner named one.'),
    }),
  },
  {
    name: 'memberships.cancel',
    tier: 'confirm',
    label: 'Canceled a membership',
    description: 'Cancel a membership. Same as payments.cancel_membership. The owner confirms on a card.',
    input: z.object({ contact_id: contactId, plan_id: z.string(), reason: z.string().optional(), note: z.string().optional() }),
  },
  {
    name: 'promos.create',
    tier: 'write',
    label: 'Created a promo',
    description: 'Create a promo code. Same as payments.create_promo.',
    input: z.object({
      code: z.string().min(1).describe('Letters and numbers only, like FALL20'),
      name: z.string().optional(),
      type: z.enum(['percent', 'amount']),
      value: z.number().positive().describe('Percent off, or dollars off'),
      live: z.boolean().optional().describe('Only true if the owner said to make it live now'),
    }),
  },
  {
    name: 'contacts.merge_duplicates',
    tier: 'confirm',
    label: 'Merged duplicates',
    description: 'Merge a duplicate pair from contacts.list_duplicates. The card shows both records side by side before the owner confirms.',
    input: z.object({ dup_id: z.string(), keep_id: contactId.optional().describe('Which record to keep. Leave out to keep the suggested one.') }),
  },
  {
    name: 'payments.charge',
    tier: 'confirm',
    label: 'Charged a card',
    description: 'Charge a custom amount to the card on file, for something not in the catalog. For catalog items use pos.take_sale. The owner confirms on a card.',
    input: z.object({ contact_id: contactId, amount: money, description: z.string().min(1).max(80).describe('What the charge is for, shown on the receipt') }),
  },
  {
    name: 'payments.send_payment_link',
    tier: 'confirm',
    label: 'Sent a payment link',
    description: 'Text someone a link to pay for catalog items. Nothing is charged until they pay. The owner confirms on a card.',
    input: z.object({ contact_id: contactId, items }),
  },
  {
    name: 'packages.update_draft',
    tier: 'write',
    label: 'Updated a draft package',
    description: 'Change a Draft package before it is published. Live packages: use packages.change_price.',
    input: z.object({
      package_id: packageId,
      name: z.string().min(1).max(60).optional(),
      price: money.optional(),
      sessions: z.number().int().min(1).max(200).optional(),
      expires_days: z.number().int().min(1).max(730).optional(),
    }),
  },
  {
    name: 'packages.change_price',
    tier: 'confirm',
    label: 'Changed a price',
    description: 'Change the price of a live package or membership. The card shows the old and new price. Current members keep their price.',
    input: z.object({ package_id: packageId, price: money }),
  },
  {
    name: 'packages.archive',
    tier: 'confirm',
    label: 'Archived a package',
    description: 'Stop selling a package. People who already have it keep it. The owner confirms on a card.',
    input: z.object({ package_id: packageId }),
  },
  {
    name: 'members.invite_to_app',
    tier: 'write',
    label: 'Invited to the app',
    description: 'Text people the app download link. One person sends right away; more than one shows a card for the owner to confirm. People who cannot get texts are skipped.',
    input: z.object({ contact_ids: z.array(contactId).min(1).max(500) }),
  },
  {
    name: 'inbox.send_broadcast',
    tier: 'confirm',
    label: 'Sent a broadcast',
    description: 'Text the same message to many people. The card shows the count and names before anything sends. People who cannot get texts are skipped. If the owner gave the message text, body must be exactly that text: do not add sentences, facts, greetings or sign-offs. Only offer edits if they ask.',
    input: z.object({ contact_ids: z.array(contactId).min(2).max(1000), body: z.string().min(1).max(480) }),
  },
  {
    name: 'leads.update_stage',
    tier: 'write',
    label: 'Moved a lead',
    description: 'Move a lead to another pipeline stage: New, In conversation, Booked, Came in, Joined, or a custom stage.',
    input: z.object({ contact_id: contactId, stage: z.string().min(1) }),
  },
  {
    name: 'workflows.update_draft',
    tier: 'write',
    label: 'Updated a draft workflow',
    description: 'Change the name, description, trigger, or steps of a Draft workflow. Steps and trigger use the same format as workflows.create_draft. Live workflows cannot be edited.',
    input: z.object({
      workflow_id: workflowId,
      name: z.string().min(1).max(60).optional(),
      description: z.string().max(200).optional(),
      trigger: z.string().optional(),
      steps: z.array(z.any()).optional(),
    }),
  },
  {
    name: 'workflows.delete',
    tier: 'confirm',
    label: 'Deleted a workflow',
    description: 'Delete a Draft, Paused, or Archived workflow. Live ones must be paused first. The owner confirms on a card.',
    input: z.object({ workflow_id: workflowId }),
  },
  {
    name: 'funnels.list',
    tier: 'read',
    label: 'Looked at funnels',
    description: 'List lead funnels with status and lead counts.',
    input: z.object({}),
  },
  {
    name: 'funnels.get',
    tier: 'read',
    label: 'Looked at a funnel',
    description: 'One funnel: its form title, questions, thank you message, what happens next, and results.',
    input: z.object({ funnel_id: funnelId }),
  },
  {
    name: 'funnels.create_draft',
    tier: 'write',
    label: 'Drafted a funnel',
    description: 'Save a new lead funnel as a Draft. Nothing goes live until funnels.publish.',
    input: z.object({
      name: z.string().min(1).max(60),
      type: z.enum(['Form', 'Website connection', 'Offer link']).optional(),
      title: z.string().max(80).optional().describe('The headline on the form'),
      thanks: z.string().max(200).optional(),
      questions: z.array(z.string().max(80)).max(8).optional().describe('Extra questions beyond name, phone, and email'),
    }),
  },
  {
    name: 'funnels.update_draft',
    tier: 'write',
    label: 'Updated a draft funnel',
    description: 'Change a Draft funnel. Live funnels cannot be edited by Milton.',
    input: z.object({
      funnel_id: funnelId,
      name: z.string().min(1).max(60).optional(),
      title: z.string().max(80).optional(),
      thanks: z.string().max(200).optional(),
      questions: z.array(z.string().max(80)).max(8).optional(),
    }),
  },
  {
    name: 'funnels.publish',
    tier: 'confirm',
    label: 'Published a funnel',
    description: 'Make a Draft funnel live so it starts taking leads. The owner confirms on a card.',
    input: z.object({ funnel_id: funnelId }),
  },
]
