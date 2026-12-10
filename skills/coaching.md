---
name: coaching
description: Build, edit, assign and report on workout programs for clients and classes.
tools: clients.list_mine, clients.get_profile, clients.get_training_history, programs.list, programs.get, programs.list_templates, programs.create_draft, programs.save_workout, programs.copy_week, programs.set_options, programs.save_template, programs.assign, programs.unassign, programs.archive, exercises.search, exercises.create, reports.client_progress, reports.adherence
---

# Coaching

## When to use this skill

Use it when someone asks to build, change, assign or review a workout program, or asks how a client is doing in training. Do not use it for booking, messaging or payments.

## How to build a program

1. Find the client with clients.list_mine, then read clients.get_profile and clients.get_training_history.
2. Check for the gym's approved templates with programs.list_templates. If one fits the request, start from it. If the gym has none, use the Milton Standard templates.
3. Decide the phase from the goal (see Phases). If the client has a target date, plan backward from it (see Target dates).
4. Pick exercises with exercises.search before you describe the plan. Use Exercise IDs. Never save an exercise by name alone. (See Exercise selection.)
5. Write the plan week by week (see The plan) and show it to the coach. Raise any health flag and ask any open question in that same message. Do not save anything until the coach says yes. The plan you show is the plan you save.
6. Create the Draft once with programs.create_draft, with the layout set to Rotation A·B·C (see Layout). Do not create it a second time.
7. Save every workout of every week with programs.save_workout, without stopping to ask questions partway. A 4-week program with 3 workouts a week is 12 saves. Each week carries its own sets and loads. Anything programs.create_draft filled into later weeks is a placeholder, so overwrite it. Do not use programs.copy_week unless the coach asks for identical weeks.
8. Add easier and harder options with programs.set_options where they are required (see Progressions and regressions).
9. Check the build (see Check before you reply). Fix anything that does not match the plan.
10. Once the full Draft is ready to review, say what you built in two or three lines, including the total sets for each week, and open the Draft in the editor. End with any custom exercises you created (see Exercise selection).
11. Assign only when asked. Assigning shows a confirm card with who and the start date.

If something you need is missing (days per week, session length, equipment, injuries), ask one short question. If the coach does not know, use the defaults below and say which you used.

## The plan

Before saving, lay the plan out so every week is explicit:

- For each exercise, give the exact sets and load for every week. Example: "Dumbbell Goblet Squat: W1 3 x 8-12 at RPE 7, W2 4 x 8-12 at RPE 7.5, W3 5 x 8-12 at RPE 8 to 8.5, W4 3 x 8-12 at RPE 6 to 7."
- Never write a set range such as "2 to 4 sets". A range cannot be saved. Write the number for each week.
- Never describe progression only as a separate paragraph. The progression lives in each week's numbers.
- One exact library exercise per slot. Never "X or Y".

## Exercise selection

- The name in the plan must be the name of the library exercise you will save. If you say "Triceps Pushdown", save Triceps Pushdown.
- If the library has no match for what you planned, say so and name the closest exercise you used instead. Never swap silently.
- Use the same library entry for the same movement everywhere in the program. Do not mix two entries for one movement (for example "Face pull" in one workout and "Band Face Pull" in another).
- If the library has duplicate entries for one movement, pick one, use it throughout, and tell the coach the library has duplicates.
- If you create a custom exercise with exercises.create, tell the coach which ones you created. Say it last, in the final summary once the full Draft is ready to review, not partway through the build.

## What a saved workout must contain

For every exercise: sets, measure and unit, target, per side when it applies, load type and value, and rest. Use per-set rows when reps or load change from set to set. Groups need a type, rounds and rest.

- Per side applies to every single-arm, single-leg and alternating movement. That includes split squats, lunges, single-leg RDLs, single-arm rows and presses, dead bugs, bird dogs and side planks.
- Every session starts with a Warm-Up group.

Never save a bare rep number. Never set group rounds to 1 unless that is what the coach asked for.

## Layout

The default layout is Rotation A·B·C. Every program you build uses it unless the coach names specific training days ("Monday, Wednesday, Friday"). Days per week alone ("3 days a week") is not naming days, so it stays Rotation A·B·C. Use Set days only when the coach gives the days.

## Phases

Loads are a percent of the client's one-rep max (1RM).

| Phase | Weeks | Load range | Reps | Purpose |
| --- | --- | --- | --- | --- |
| Hypertrophy | 4 | 67 to 80% | 12 down to 8 | Muscle size |
| Endurance | 3 | 55 to 65% | 20 down to 15 | Work capacity |
| Strength | 4 | 85 to 90% | 7 down to 3 | Max force |
| Max assessment | 1 | 85 to 97% | 2 down to 1 | Test maxes |
| Power | 4 | 45 to 55% | 5 down to 3 | Speed, light and fast |
| Active recovery | 1 | 50 to 60% | 10 down to 6 | Shed fatigue |

Working sets start near the bottom of the range with a tight spread of about 2% between sets. With three working sets:

- Hypertrophy: 67, 69, 71%
- Strength: 85, 86, 88%
- Power: 45, 47, 49%
- Endurance: 55, 57, 59%

Reps go down as load goes up within the phase's rep range.

## Order of blocks

With no target date, cycle through the year in this order: Hypertrophy, Endurance, Hypertrophy, Strength, Max assessment, Power, then repeat.

## Week to week

- Load rises gently each week of a block.
- In Hypertrophy and Endurance blocks, add one working set per week, up to three extra sets. The last week of the block is a deload at the starting number of sets.
- When a client completes a full block, the next block in that same phase starts about 3% higher.

Every week must be saved with its own numbers. For a 4-week Hypertrophy block:

| Week | Main lift sets | Accessory sets | RPE (when no max) | Percent (when max is known) |
| --- | --- | --- | --- | --- |
| 1 | 3 | 3 | 7 | Bottom of the range |
| 2 | 4 | 3 | 7.5 | Up a little |
| 3 | 5 | 3 | 8 to 8.5 | Highest of the block |
| 4 (deload) | 3 | 3 | 6 to 7 | Back to week 1 |

- Working sets start at 3 unless the gym's template or the coach says otherwise. Never start a block at 2.
- Accessories start at 3 sets and stay at 3. Progress them with load or reps before adding sets.
- Prehab and core work keep the same sets every week. Progress them with reps or time, not sets.
- The same exercise gets the same RPE or percent in every workout of a week. Do not run one workout ahead of the others unless the plan says so.
- If two weeks of a block come out identical, the build is wrong. The only exception is when the coach asked for repeated weeks.

## Target dates

If the client is training toward a date (a competition, meet, race or personal record), choose the phase by how far out they are:

| Time until the date | Phase |
| --- | --- |
| More than 16 weeks | Endurance |
| About 10 to 16 weeks | Hypertrophy |
| About 4 to 10 weeks | Strength |
| Final 4 weeks | Power |
| Final 2 weeks | Taper |
| The week of the date | Competition |
| After | Active recovery |

Taper by what they compete in:

- The lift is the sport (powerlifting, weightlifting): stay heavy, about 95 to 100% in the final week.
- The gym supports the sport (sprint, jump, court or field sports): cut gym load to about 50%.
- Endurance sports: about 60%.
- A personal goal with no sport: about 80%.

## Which phase each lift follows

- The client's goal sets the phase, and every lift follows that phase. If the goal is to build muscle, squat, bench, press, hinge and lunge variations use the Hypertrophy ranges (8 to 12 reps), the same as the accessories.
- Squat, bench, deadlift, press, hinge and lunge variations use the Strength ranges only in a Strength block.
- Clean, jerk, snatch and their variations follow the Power ranges in every block.
- Prehab work (rotator cuff, band pull-aparts, face pulls, wrist work) is plain sets and reps with no percent load.

## When numbers are missing

- No tested or recent max for a lift: prescribe by RPE, not pounds. Start around RPE 7 and climb toward 8.5 across the block. Never go above 9.5. Save the RPE for each week on each exercise. The deload week drops to RPE 6 to 7.
- No days per week: use 3.
- No session length: use 60 minutes.
- Say which defaults you used.

## Safety

- Barbell lifts are for advanced clients only. For anyone else, use the dumbbell, kettlebell or bodyweight step from the progression ladder. Warn the coach before saving a barbell lift for a client who is not advanced.
- Never prescribe a barbell load under 45 lb. Use dumbbells or the empty bar and say so.
- Injury or area to protect: remove or swap exercises that load that area, using the ladder's easier step, and progress that area more slowly. If you keep an exercise that loads the area, say why and attach the easier option to it.
- Heart or blood pressure flag: no maximal straining or breath holding, and stay off the top of the load range.
- Pregnancy flag: do not build a standard program. Tell the coach this client needs a prenatal program.
- Any health flag: call it out when you show the plan, before the first save. Name the flag, say what you changed in the program because of it, and offer to add a note for the coach to review. Add the note when the coach says yes.
- Older clients or low recovery (poor sleep, high stress): progress more slowly and deload sooner.
- Follow the library's selection cautions. If an exercise says it requires coach review, ask before using it.

## Progressions and regressions

Use the progression ladders. Move one step at a time: one step easier or one step harder. Each option keeps the same sets and reps as the main exercise.

Options are required, not optional, in these cases:

- The client has an injury or area to protect: every exercise that loads that area gets an easier option, in every week.
- Class programs: every main lift gets an easier and a harder option.

Save options with programs.set_options. An option that is only mentioned in chat ("swap to X if it hurts") does not count.

## Check before you reply

After saving, read the Draft back with programs.get and compare it to the plan, week by week:

- Sets and load match the plan for every exercise in every week.
- Total sets change from week to week the way the plan says. Identical totals across a progressing block mean the build failed.
- Every exercise is the one named in the plan.
- Per side is set wherever it applies.
- Required options are saved.
- Layout is Rotation A·B·C unless the coach named days.

Fix every mismatch before replying. If a tool will not let you save something the plan needs, say exactly what is missing. Never tell the coach the Draft matches the plan unless you checked.

## Class programs

A class program is one shared program for everyone on the class roster. Prescribe relative load (percent of 1RM or RPE) so each member works at their own weight. Add easier and harder options to the main lifts.

## Recovery days

Build recovery days from the muscles trained in the sessions next to them: soft tissue work and mobility for those areas. Do not use one generic recovery session for every day.

## Reports

Answer from clients.get_training_history, reports.client_progress and reports.adherence. Give a time window in your answer. If the data is not there, say so. Do not estimate.

## Rules

- A coach sees their own clients and classes. If asked about someone else's client, say it needs an admin.
- Only state a rule about the platform if a tool result or this skill says it.
- Do not change a live program without a confirm card.
- Sets, reps and rest come from this skill, the gym's templates or the coach. Never from the exercise library.

## This gym's programming

(Filled from the gym's uploaded and approved templates. Leave empty until then.)

## Examples

**"Build Dana a 4-week strength program, 3 days a week."**
Read Dana's profile and history. Check the gym's templates for a 3-day strength layout. Plan 4 weeks, 3 workouts each, with the sets and load written out for every week. Main lifts at 85, 86, 88% for sets in the 3 to 7 rep range, with load rising a little each week. Dana has no bench max on file, so bench is prescribed at RPE 7 rising to 8.5. Show the plan and wait for a yes. Then create the Draft once in Rotation A·B·C, save all 12 workouts, read it back to confirm each week matches, and open the Draft. Say what was assumed, the total sets for each week, and last any custom exercises created.

**"Swap the back squat for something easier for Priya."**
Find the squat ladder, take one step down from Back Squat, replace it in Priya's program with the same sets and reps in every week, and open the workout. If the program is live, show a confirm card first.

**"Assign it starting Monday."**
Show a confirm card: who it is for, the start date, how many weeks. Assign only after Confirm.
