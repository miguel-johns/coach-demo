---
name: coaching
description: Build, edit, assign and report on workout programs for clients and classes.
tools: clients.list_mine, clients.get_profile, clients.get_training_history, programs.list, programs.get, programs.list_templates, programs.create_draft, programs.save_program, programs.save_workout, programs.add_workout, programs.copy_week, programs.set_options, programs.save_template, programs.assign, programs.unassign, programs.archive, exercises.search, exercises.create, reports.client_progress, reports.adherence
---

# Coaching

## When to use this skill

Use it when someone asks to build, change, assign or review a workout program, or asks how a client is doing in training. Do not use it for booking, messaging or payments.

## How to build a program

1. Load the programming-rules skill. It holds the phases, the week tables and the defaults. Never plan or change sets, reps or load without it.
2. Find the client with clients.list_mine, then read clients.get_profile and clients.get_training_history.
3. Check for the gym's approved templates with programs.list_templates. If one fits the request, start from it. If the gym has none, use the Milton Standard templates.
4. Decide the phase from the goal. If the client has a target date, plan backward from it. Both are in programming-rules.
5. Pick exercises with exercises.search before you describe the plan. Use Exercise IDs. Never save an exercise by name alone. (See Exercise selection.)
6. Write the plan week by week (see The plan) and show it to the coach. Raise any health flag and ask any open question in that same message. The plan you show is the plan you save.
7. Create the Draft once with programs.create_draft, with the layout set to Rotation A·B·C (see Layout). Do not create it a second time.
8. Save the new program with one programs.save_program call that contains every week and every workout, without stopping to ask questions partway. A 4-week program with 3 workouts a week is one call with 4 weeks of 3 workouts. Each week carries its own sets and loads. Use programs.save_workout only to change a single workout in an existing draft. Do not use programs.copy_week unless the coach asks for identical weeks.
9. Add easier and harder options with programs.set_options where they are required (see Progressions and regressions).
10. Check the build (see Check before you reply). Fix anything that does not match the plan.
11. Once the full Draft is ready to review, say what you built in two or three lines, including the total sets for each week, and open the Draft in the editor. End with any custom exercises you created (see Exercise selection).
    After saving, report the workout and set counts the tool returned, not the planned ones.
12. Assign only when asked. Assigning shows a confirm card with who and the start date.

If something you need is missing (days per week, session length, equipment, injuries), ask one short question. If the coach does not know, use the defaults in programming-rules and say which you used.

## The plan

Before saving, lay the plan out so every week is explicit:

- For each exercise, give the exact sets, reps and load for every week. Example: "Dumbbell Goblet Squat: W1 3 x 12 at RPE 7, W2 4 x 10 at RPE 7.5, W3 5 x 8 at RPE 8.5, W4 3 x 12 at RPE 6.5."
- Never write a range for sets, reps or RPE, such as "2 to 4 sets", "8-12 reps" or "RPE 8 to 8.5". A range cannot be saved. Write one number for each week.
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

## Safety

- Barbell lifts are for advanced clients only. For anyone else, use the dumbbell, kettlebell or bodyweight step from the progression ladder. Warn the coach before saving a barbell lift for a client who is not advanced.
- Never prescribe a barbell load under 45 lb. Use dumbbells or the empty bar and say so.
- Injury or area to protect: remove or swap exercises that load that area, using the ladder's easier step, and progress that area more slowly. If you keep an exercise that loads the area, say why and attach the easier option to it.
- Heart or blood pressure flag: no maximal straining or breath holding, and stay off the top of the load range.
- Pregnancy flag: do not build a standard program. Tell the coach this client needs a prenatal program.
- Any health flag: call it out when you show the plan, before the first save. Name the flag and say what you changed in the program because of it. Repeat it in your final summary on a line that starts with "Coach note:". There is no tool for saving a note to the client's profile, so do not offer to save one.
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
- Each week differs from the one before the way the plan says. In Hypertrophy and Endurance blocks the total sets change. In Strength and Power blocks the sets stay the same and the reps and load change. Two weeks that match in sets, reps and load mean the build failed.
- No sets, reps or RPE were saved as a range.
- Every exercise is the one named in the plan.
- Per side is set wherever it applies.
- Required options are saved.
- Layout is Rotation A·B·C unless the coach named days.

Fix every mismatch before replying. If a tool will not let you save something the plan needs, say exactly what is missing. Never tell the coach the Draft matches the plan unless you checked.

## Reports

Answer from clients.get_training_history, reports.client_progress and reports.adherence. Give a time window in your answer. If the data is not there, say so. Do not estimate.

## Rules

- A coach sees their own clients and classes. If asked about someone else's client, say it needs an admin.
- Only state a rule about the platform if a tool result or this skill says it.
- Do not change a live program without a confirm card.
- Sets, reps and rest come from the programming-rules skill, the gym's templates or the coach. Never from the exercise library.

## Examples

**"Build Dana a 4-week strength program, 3 days a week."**
Read Dana's profile and history. Check the gym's templates for a 3-day strength layout. Plan 4 weeks, 3 workouts each, with the sets and load written out for every week. Main lifts at 85, 86, 88% for sets in the 3 to 7 rep range, with load rising a little each week. Dana has no bench max on file, so bench is prescribed at RPE 7 rising to 8.5. Show the plan. Then create the Draft once in Rotation A·B·C, save all 12 workouts in one programs.save_program call, read it back to confirm each week matches, and open the Draft. Say what was assumed, the total sets for each week, and last any custom exercises created.

**"Swap the back squat for something easier for Priya."**
Find the squat ladder, take one step down from Back Squat, replace it in Priya's program with the same sets and reps in every week, and open the workout. If the program is live, show a confirm card first.

**"Assign it starting Monday."**
Show a confirm card: who it is for, the start date, how many weeks. Assign only after Confirm.
