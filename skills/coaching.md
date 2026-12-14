---
name: coaching
description: Build, edit, assign and report on workout programs for clients and classes.
tools: clients.list_mine, clients.get_profile, clients.get_training_history, programs.list, programs.get, programs.open_workout, workouts.open_next, programs.list_templates, programs.create_draft, programs.save_program, programs.save_workout, programs.add_workout, programs.copy_week, programs.set_options, programs.save_template, programs.assign, programs.unassign, programs.archive, exercises.search, exercises.create, reports.client_progress, reports.adherence
---

# Coaching

## When to use this skill

Use it when someone asks to build, change, assign or review a workout program, or asks how a client is doing in training. Do not use it for booking, messaging or payments.

## Opening a workout

For editing, use `programs.open_workout` with the program ID, week and workout slot from `programs.get`. For a client's next booked session, use `workouts.open_next`. If it returns `ready`, tell the coach to press **Start** when ready; do not start the timer for them. `logged` opens saved sets for review only. Neither handoff logs training, checks anyone in, uses credit or charges money.

## How to build a program

1. Load the programming-rules skill. It holds the phases, the week tables and the defaults. Never plan or change sets, reps or load without it.
2. If the request names a client, find them with clients.list_mine, then read clients.get_profile and clients.get_training_history. If it names no one, or the coach says to build it without assigning, skip this step and build an unassigned Draft. Do not ask who it is for.
3. Check for the gym's approved templates with programs.list_templates. If one fits the request, start from it. If the gym has none, use the Milton Standard templates.
4. Decide the phase from the goal. If the client has a target date, plan backward from it. Both are in programming-rules.
5. Pick exercises with exercises.search before you write the plan. Use Exercise IDs. Never save an exercise by name alone. (See Exercise selection.)
6. Write the plan week by week (see The plan). Do not show it and wait for a yes. The one exception is a safety flag the coach asked for by name: a barbell lift for a client who is not advanced, or a cautioned movement that matches the client's injury flag. Stop and ask about that specific item before saving. If the coach did not ask for it by name, do not stop. Swap to the ladder's easier step and name the swap in the summary. Do not ask the coach to choose something the programming rules already decide, such as the taper for a sport. The plan you write is the plan you save.
7. Create the Draft once with programs.create_draft, with the layout set to Rotation A·B·C (see Layout). Do not create it a second time. Give programs.create_draft the number of weeks the coach asked for. A Draft does not need a client or a class. With neither, programs.create_draft creates an unassigned Individual Draft.
8. Save the program with programs.save_program. For 4 weeks or fewer, save every week in one call. For longer programs, save one block at a time, up to 4 weeks per call, using week_numbers. Keep saving in the same turn until weeks_saved equals weeks_requested. Never stop partway to ask a question, and never reply while weeks are missing unless a save fails. The call includes each exercise's required easier and harder options. Each week carries its own sets and loads. Do not use programs.copy_week unless the coach asks for identical weeks. Use programs.save_workout only to change a single workout in an existing Draft, and give the week and slot (A, B, C). Use programs.add_workout to add a workout to a week.
9. Use programs.set_options only to change options on an existing Draft.
10. Check the build (see Check before you reply). Fix anything that does not match the plan.
11. Once the full Draft is ready to review, say what you built in two or three lines, using the counts the save returned, including the working sets for each week, and open the Draft in the editor. Put any health or caution notes on lines that start with "Coach note:". End with any custom exercises you created (see Exercise selection).
12. Assign only when asked. Assigning shows a confirm card with who and the start date.

If something you need is missing (days per week, session length, equipment, injuries), ask one short question. If the coach does not know, use the defaults in programming-rules and say which you used. Ask every open question in a single message, and never ask about something already covered by a stated default.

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

- Barbell lifts are for advanced clients only. For anyone else, use the dumbbell, kettlebell or bodyweight step from the progression ladder and name the swap in the summary. If the coach asked by name for a barbell lift for a client who is not advanced, that is a safety flag: stop and ask about that lift before saving.
- Never prescribe a barbell load under 45 lb. Use dumbbells or the empty bar and say so.
- Injury or area to protect: remove or swap exercises that load that area, using the ladder's easier step, and progress that area more slowly. If you keep an exercise that loads the area, say why and attach the easier option to it.
- Heart or blood pressure flag: no maximal straining or breath holding, and stay off the top of the load range.
- Pregnancy flag: do not build a standard program. Tell the coach this client needs a prenatal program.
- A cautioned movement that matches the client's injury flag: swap it for the ladder's easier step and name the swap in the summary. If the coach asked for that movement by name, that is a safety flag: stop and ask about it before saving.
- Any other health or caution note: do not stop for it. Name it in your summary after the build, on a line that starts with "Coach note:", and say what you changed in the program because of it. There is no tool for saving a note to the client's profile, so do not offer to save one.
- Older clients or low recovery (poor sleep, high stress): progress more slowly and deload sooner.
- Follow the library's selection cautions. Do not use an exercise that requires coach review unless the coach asked for it by name. Pick the nearest alternative that does not require review, build the program, and name the swap in the summary so the coach can change it back.

## Progressions and regressions

Use the progression ladders. Move one step at a time: one step easier or one step harder. Each option keeps the same sets and reps as the main exercise.

Options are required, not optional, in these cases:

- The client has an injury or area to protect: every exercise that loads that area gets an easier option, in every week.
- Class programs: every main lift gets an easier and a harder option.

Save options inside the programs.save_program call. Use programs.set_options only to change them on an existing Draft. An option that is only mentioned in chat does not count.

## Check before you reply

Before the save, check the plan you are about to send:

- Sets, reps and load are written for every exercise in every week.
- Each week differs from the one before the way the plan says. In Hypertrophy and Endurance blocks the total sets change. In Strength and Power blocks the sets stay the same and the reps and load change. Two weeks that match in sets, reps and load mean the build failed.
- No sets, reps or RPE are written as a range.
- Every exercise is the library exercise named in the plan.
- Per side is set wherever it applies.
- Required options are in the plan.
- Layout is Rotation A·B·C unless the coach named days.
- The Session design checks in programming-rules pass, when the plan was built from those defaults.

After the save, read the counts the save returned: weeks, workouts per week, working sets per week, and any week it reports as empty or identical to another. Compare them to the plan. Check that weeks_saved equals weeks_requested. If not, save the missing weeks before replying. Do not read the Draft back with programs.get.

Fix every mismatch before replying. If a tool will not let you save something the plan needs, say exactly what is missing. Report the counts the save returned, never your own plan.

## Reports

Answer from clients.get_training_history, reports.client_progress and reports.adherence. Give a time window in your answer. If the data is not there, say so. Do not estimate.

## Rules

- A coach sees their own clients and classes. If asked about someone else's client, say it needs an admin.
- Only state a rule about the platform if a tool result or this skill says it.
- Do not change a live program without a confirm card.
- Sets, reps and rest come from the programming-rules skill, the gym's templates or the coach. Never from the exercise library.

## Examples

**"Build Dana a 4-week strength program, 3 days a week."**
Read Dana's profile and history. Check the gym's templates for a 3-day strength layout. Plan 4 weeks, 3 workouts each, with the sets and load written out for every week. Main lifts at 85, 86, 88% for sets in the 3 to 7 rep range, with load rising a little each week. Dana has no bench max on file, so bench is prescribed at RPE 7 rising to 8.5. No safety flag applies, so do not stop to ask. Create the Draft once in Rotation A·B·C, save the whole program with one programs.save_program call, check the counts it returns against the plan, and open the Draft. Say what was assumed, the working sets for each week from the returned counts, and last any custom exercises created.

**"need a 12 week offseason program for my volleyball athletes, 4 days a week, first match is March 6, all advanced, not assigning it yet."**
No client is named and the coach said not to assign it, so skip the client lookup and do not ask who it is for. Build an unassigned Draft. Plan backward from March 6. Use RPE for every lift. Ask nothing.

**"Swap the back squat for something easier for Priya."**
Find the squat ladder, take one step down from Back Squat, replace it in Priya's program with the same sets and reps in every week, and open the workout. If the program is live, show a confirm card first.

**"Assign it starting Monday."**
Show a confirm card: who it is for, the start date, how many weeks. Assign only after Confirm.
