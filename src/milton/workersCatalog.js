import { z } from 'zod'

/* AI Workers tools. Each one calls the same M.workerOps function as the matching button in public/legacy/workers.js. */

const workerId = z
  .enum(['desk', 'bill', 'coach', 'sales', 'web', 'content', 'ads', 'setter'])
  .describe('A worker id from workers.list')
const jobId = z.string().describe('A job id from workers.get')

export const WORKER_TOOLS = [
  {
    name: 'workers.list',
    tier: 'read',
    label: 'Looked at AI Workers',
    description:
      'The AI Workers this person can see, whether each is hired, how many jobs each has, and which jobs need their OK. Coaches see only the Assistant Coach; the Website, Content and Ads workers are Admin only.',
    input: z.object({}),
  },
  {
    name: 'workers.get',
    tier: 'read',
    label: 'Checked a worker',
    description:
      'One worker: focus, what it reads first, what it connects to, what it always asks before, and every job with goal, progress, permission, recent steps and any drafts waiting for an OK. A hired worker comes back with a small card the chat shows.',
    input: z.object({ worker_id: workerId }),
  },
  {
    name: 'workers.show_work',
    tier: 'read',
    label: 'Shared the work',
    description:
      'Show what a job made, right in chat: a link that opens it (a website page) or a small card (a post, an ad, a shirt, drafts). Use this whenever the owner wants to see a worker\u2019s work. There is no screen for it.',
    input: z.object({ job_id: jobId }),
  },
  {
    name: 'workers.hire',
    tier: 'write',
    label: 'Hired a worker',
    description: 'Add a worker to the team. Nothing is charged. The Appointment Setter is built later and cannot be hired yet.',
    input: z.object({ worker_id: workerId }),
  },
  {
    name: 'workers.let_go',
    tier: 'write',
    label: 'Let a worker go',
    description: 'Remove a worker from the team. Ends all of its jobs. Can be undone from Activity.',
    input: z.object({ worker_id: workerId }),
  },
  {
    name: 'workers.add_job',
    tier: 'write',
    label: 'Gave a worker a job',
    description:
      'Give a hired worker a goal. kind "once" finishes; "always" keeps running. permission "tell_after" lets writes run and report after; it never covers money, publishing or messages to a group, which always show a card. Default is "ask".',
    input: z.object({
      worker_id: workerId,
      goal: z.string().min(3).max(140).describe('The goal in the owner’s words, like "Answer every message within 10 minutes"'),
      kind: z.enum(['once', 'always']).optional(),
      permission: z.enum(['ask', 'tell_after']).optional(),
    }),
  },
  {
    name: 'workers.set_job_permission',
    tier: 'write',
    label: 'Changed a job permission',
    description:
      'Set whether a job asks before each change ("ask") or goes ahead and tells after ("tell_after"). Money, publishing and group messages always ask either way.',
    input: z.object({ job_id: jobId, permission: z.enum(['ask', 'tell_after']) }),
  },
  {
    name: 'workers.end_job',
    tier: 'write',
    label: 'Ended a job',
    description: 'Stop a job and move it to Done. Can be undone from Activity.',
    input: z.object({ job_id: jobId }),
  },
  {
    name: 'workers.edit_draft',
    tier: 'write',
    label: 'Edited a draft',
    description: 'Change the text of one draft waiting on a job, before it is approved. row is the 0-based position from workers.get.',
    input: z.object({ job_id: jobId, row: z.number().int().min(0).max(50), text: z.string().min(1).max(1000) }),
  },
  {
    name: 'workers.approve',
    tier: 'confirm',
    label: 'Approved a worker’s drafts',
    description:
      'Send or approve every draft waiting on a job: replies, payment links or a program week. Shows a card with the exact drafts; nothing happens until the person taps it. In the prototype nothing leaves the app.',
    input: z.object({ job_id: jobId }),
  },
]
