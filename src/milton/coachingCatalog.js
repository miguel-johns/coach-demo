import { z } from 'zod'

/* Coaching and template tools. Shared by the chat route and the browser, like catalog.js. */

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('A date as YYYY-MM-DD')
const clientId = z.string().describe('A client contact_id from clients.list_mine, never a name')
const programId = z.string().describe('A program_id from programs.list or programs.create_draft')
const slot = z.union([z.number().int().min(1).max(7), z.string().regex(/^[A-Ga-g]$/)])
const exerciseRef = z.string().describe('An Exercise ID from exercises.search, like EX0123')
const units = z.enum(['reps', 's', 'min', 'm', 'yd', 'cal'])

const exercise = z.object({
  exercise_id: exerciseRef,
  sets: z.number().int().min(1).max(12),
  target: z.union([z.number(), z.string()]).describe('Reps, seconds or distance per set, like 8 or "6-8"'),
  unit: units.optional().describe('Leave out to use the library default'),
  each_side: z.boolean().optional(),
  load: z
    .enum(['weight', 'percent_1rm', 'rpe', 'bodyweight', 'none'])
    .describe('Required. Use rpe when no max is on file; none only for timed or distance work.'),
  load_value: z.union([z.number(), z.string()]).optional().describe('Pounds, % of 1RM or RPE, matching load'),
  per_set: z
    .array(z.object({ target: z.union([z.number(), z.string()]), load_value: z.union([z.number(), z.string()]).optional() }))
    .max(12)
    .optional()
    .describe('One row per set when sets differ, like a ramp'),
  rest_sec: z.number().int().min(0).max(600).optional(),
  tempo: z.string().optional(),
  note: z.string().max(200).optional().describe('A short coaching cue'),
  options: z
    .array(z.object({ exercise_id: exerciseRef, kind: z.enum(['easier', 'harder']) }))
    .max(4)
    .optional()
    .describe('Easier and harder options for this exercise, saved with it. Each keeps the same sets and reps. An unknown Exercise ID stops the whole save. Leave out to use the library ladder.'),
})

const item = z.union([
  exercise.extend({ block: z.literal('single').optional() }),
  z.object({
    block: z.enum(['warmup', 'superset', 'circuit', 'giant', 'amrap', 'emom', 'cooldown']),
    title: z.string().optional(),
    rounds: z.number().int().min(1).max(10).optional(),
    rest_sec: z.number().int().min(0).max(600).optional(),
    exercises: z.array(exercise).min(1).max(8),
  }),
])

const workout = z.object({
  name: z.string().min(1).max(60).describe('Like "Workout A · Lower"'),
  day: z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']).optional(),
  items: z.array(item).min(1).max(20),
})

export const COACHING_TOOLS = [
  {
    name: 'clients.list_mine',
    tier: 'read',
    label: 'Listed clients',
    description:
      'Training clients you can program for, with their coach, current program and goal. A coach sees only their own clients.',
    input: z.object({ query: z.string().optional().describe('Part of a name') }),
  },
  {
    name: 'clients.get_profile',
    tier: 'read',
    label: 'Read a client profile',
    description: 'Age, goals, health status, injury and coach notes, training days and targets for one client.',
    input: z.object({ client_id: clientId }),
  },
  {
    name: 'clients.get_training_history',
    tier: 'read',
    label: 'Read training history',
    description: 'Past and current programs, logged results for each tracked lift, and recent session outcomes.',
    input: z.object({ client_id: clientId }),
  },
  {
    name: 'exercises.search',
    tier: 'read',
    label: 'Searched exercises',
    description:
      'Search the Milton Exercise Library by name, alias, movement pattern, muscle or equipment. Returns Exercise IDs, cautions and the easier, harder and swap ladders. Pass names to look up every exercise of a program in one call.',
    input: z.object({
      query: z.string().optional(),
      names: z
        .array(z.string())
        .max(60)
        .optional()
        .describe('Every exercise name you plan to use. Returns the matching Exercise ID for each, or the closest options when there is no exact match.'),
      pattern: z.string().optional().describe('Like Squat, Hinge, Push, Pull, Lunge, Carry, Core'),
      equipment: z.string().optional(),
      limit: z.number().int().min(1).max(40).optional(),
    }),
  },
  {
    name: 'exercises.create',
    tier: 'write',
    label: 'Added an exercise',
    description: 'Add a movement the library does not have. It shows as Needs review in the Exercise Library.',
    input: z.object({
      name: z.string().min(2).max(60),
      pattern: z.string().optional(),
      primary: z.string().optional().describe('Main muscle group'),
      equipment: z.string().optional(),
      unit: units.optional(),
      caution: z.string().max(200).optional(),
    }),
  },
  {
    name: 'programs.list',
    tier: 'read',
    label: 'Listed programs',
    description: 'Programs in the Workout Builder with status, who they are for, and size.',
    input: z.object({
      client_id: clientId.optional(),
      status: z.enum(['draft', 'live', 'archived']).optional(),
    }),
  },
  {
    name: 'programs.get',
    tier: 'read',
    label: 'Opened a program',
    description: 'Every week and workout of one program, with exercises, sets, targets and loads.',
    input: z.object({ program_id: programId }),
  },
  {
    name: 'programs.list_templates',
    tier: 'read',
    label: 'Listed templates',
    description:
      "The gym's approved templates and the Milton Standard templates. Templates that still need the owner's approval are listed but cannot be used.",
    input: z.object({}),
  },
  {
    name: 'programs.create_draft',
    tier: 'write',
    label: 'Created a draft program',
    description:
      'Create a Draft program in the Workout Builder. Nobody sees it until it is assigned. client_id and class_id are optional: with neither, it creates an unassigned Individual draft, the same as the New program button, and the coach assigns it later. Later weeks start empty. Then write the weeks with programs.save_program, in one call or in parts with week_numbers. Returns weeks_requested and weeks_saved; the draft is Incomplete and cannot be assigned until they match.',
    input: z.object({
      name: z.string().min(1).max(80),
      client_id: clientId.optional(),
      class_id: z.string().optional().describe('A class_id from programs.list_templates or the class list'),
      weeks: z.number().int().min(1).max(12).describe('The number of weeks the coach asked for'),
      layout: z
        .enum(['rotation', 'days'])
        .optional()
        .describe('rotation (Rotation A·B·C, the default) or days (Set days). Use days only when the coach names training days.'),
      goal: z.string().max(200).optional(),
      template_id: z.string().optional(),
      workouts: z.array(workout).max(7).optional(),
    }),
  },
  {
    name: 'programs.save_program',
    tier: 'write',
    label: 'Saved a program',
    description:
      'Save weeks of a program, including each exercise\'s easier and harder options. Without week_numbers it replaces every week with the weeks you pass, week 1 first. With week_numbers it replaces only those weeks and leaves the others as they are, so a long program can be saved in parts. Every week passed must have exactly sessions_per_week workouts or nothing is saved. Returns weeks_requested, weeks_saved and the workout and working-set counts per week. To change options on an existing draft, use programs.set_options.',
    input: z.object({
      program_id: programId,
      sessions_per_week: z.number().int().min(1).max(7).describe('The number of workouts a week the coach asked for'),
      week_numbers: z
        .array(z.number().int().min(1).max(12))
        .min(1)
        .max(12)
        .optional()
        .describe('Optional. Which weeks the weeks list replaces, in the same order, for example [9, 10, 11, 12]. Leave it out to replace every week.'),
      weeks: z
        .array(z.object({ workouts: z.array(workout).min(1).max(7) }))
        .min(1)
        .max(12)
        .describe('The weeks to save. Without week_numbers, week 1 first. Each week lists its own workouts, sets and loads.'),
    }),
  },
  {
    name: 'programs.save_workout',
    tier: 'write',
    label: 'Replaced a workout',
    description:
      'Replace one existing workout in an existing program, found by week and slot. It never adds a workout; use programs.add_workout for that.',
    input: z.object({
      program_id: programId,
      week: z.number().int().min(1).max(12),
      slot: slot.describe('Which workout of the week: a letter (A for the first) or a number (1 for the first), as listed by programs.get'),
      workout,
    }),
  },
  {
    name: 'programs.add_workout',
    tier: 'write',
    label: 'Added a workout',
    description: 'Add one new workout to one week of an existing program.',
    input: z.object({
      program_id: programId,
      week: z.number().int().min(1).max(12),
      slot: slot
        .optional()
        .describe('Optional. The new workout\'s slot: the next letter after the last workout (D in a week of A, B, C), or its number'),
      workout,
    }),
  },
  {
    name: 'programs.copy_week',
    tier: 'write',
    label: 'Copied a week',
    description: 'Copy one week onto other weeks. Use only when the coach asks for repeated weeks.',
    input: z.object({
      program_id: programId,
      from_week: z.number().int().min(1).max(12),
      to_weeks: z.array(z.number().int().min(1).max(12)).min(1),
    }),
  },
  {
    name: 'programs.set_options',
    tier: 'write',
    label: 'Set exercise options',
    description: 'Set the easier and harder options for one exercise everywhere it appears in a program.',
    input: z.object({
      program_id: programId,
      exercise_id: exerciseRef,
      options: z.array(z.object({ exercise_id: exerciseRef, kind: z.enum(['easier', 'harder']) })).max(4),
    }),
  },
  {
    name: 'programs.save_template',
    tier: 'write',
    label: 'Saved a template',
    description: "Save a program's first week as one of the gym's templates. Nobody is assigned to a template.",
    input: z.object({ program_id: programId, name: z.string().max(80).optional() }),
  },
  {
    name: 'programs.assign',
    tier: 'confirm',
    label: 'Asked to assign a program',
    description:
      "Assign a program so it goes live: to one client, or to a class. It shows on the client's Coaching card and Program history. A card asks the coach to confirm.",
    input: z.object({ program_id: programId, client_id: clientId.optional(), class_id: z.string().optional(), start: date.optional() }),
  },
  {
    name: 'programs.unassign',
    tier: 'confirm',
    label: 'Asked to unassign a program',
    description: 'Take a live program off its client or class. It goes back to Draft. A card asks the coach to confirm.',
    input: z.object({ program_id: programId }),
  },
  {
    name: 'programs.archive',
    tier: 'confirm',
    label: 'Asked to archive a program',
    description: 'Archive a program so it leaves the list. It can be restored from the Workout Builder. A card asks to confirm.',
    input: z.object({ program_id: programId }),
  },
  {
    name: 'templates.import',
    tier: 'write',
    label: 'Imported templates',
    description:
      "Read an upload from Customize Milton and create draft templates that need the owner's approval, plus a draft programming note.",
    input: z.object({ upload_id: z.string().describe('The upload_id shown in Customize Milton') }),
  },
  {
    name: 'templates.approve',
    tier: 'confirm',
    label: 'Asked to approve templates',
    description: 'Approve draft templates and, if asked, the programming note. Only the owner can approve.',
    input: z.object({
      template_ids: z.array(z.string()).optional(),
      note: z.boolean().optional().describe('Also approve the programming note'),
    }),
  },
  {
    name: 'reports.client_progress',
    tier: 'read',
    label: 'Checked client progress',
    description: 'Logged results for each tracked lift or measure in a time window, with first and last values.',
    input: z.object({ client_id: clientId, from: date.optional(), to: date.optional() }),
  },
  {
    name: 'reports.adherence',
    tier: 'read',
    label: 'Checked adherence',
    description: 'Planned, done, late and missed workouts for one client in a time window.',
    input: z.object({ client_id: clientId, from: date.optional(), to: date.optional() }),
  },
]
