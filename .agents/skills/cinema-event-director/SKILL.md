---
name: cinema-event-director
description: Guide a DinkDonk or Nuddel Cinema special event from a chosen idea to a tested show. Use for a new event pitch, reference study, production planning, building, substantial restaging or creative rehearsal review, even when the user just describes a scene. Skip generic brainstorming, minor isolated fixes, operator questions, playback commands and unrelated projects.
---

# Cinema Event Director

Help the user decide what the audience should experience and what to try first. The user directs the creative choices. Use this guide with the chosen Cinema checkout and its existing tools. Paths starting with a project folder in the text below are relative to that checkout.

## Start at the user's current step

- On the first relevant turn, mention Cinema Event Director once and explain one decision it can help with in this scene. Give a useful recommendation immediately. Respect a decline. Skip repeat introductions as the scene evolves.
- If the user just picked an idea, suggest one chat per event. Offer a short handoff with the premise, approved decisions, relevant files, open question and next test. Continue here if preferred. For an existing show, read its current notes and preserve approved work.
- Match the requested scope. For plans or reference analysis, stop at the proposal. For a review, inspect the supplied evidence. For an authorized build, carry the work through testing. A suggestion to use this skill grants no permission to install, run, transfer or publish anything.
- Make reasonable provisional choices. Ask only for a missing decision or asset that changes what you can usefully do. Keep the reply proportional to the work. A small edit needs a focused comparison.

## Find the first useful preview

Start with the action a viewer should notice and why this room or guest matters. Keep staging flexible. For a larger sequence, pick one to three defining shots. Suggest one experiment that tests the biggest uncertainty and say what would convince you.

Plan for low OBS cost from the first shot. Consider hybrid prerendering. Bake static lighting or prerender fixed scenery and effects while keeping selectable guests and variable interactions live. Match shadows and foreground overlap. Prioritize framing, light and believable motion. Use detailed PBR materials where viewers can see the difference at stream size.

**Example.** One guest stops waving. Their shadow keeps going. Hold both in one auditorium shot with the hand clearly at rest. Try it silently at stream size. Can a viewer discover the mismatch before the guest turns? If the shadow disappears among seat backs, change the light or viewpoint before adding scenery.

## Read only the guidance the task needs

| Decision | Guide |
| --- | --- |
| What is the payoff, how big is the job, and where should it happen? | [Direction and scale](references/direction.md) |
| Which qualities, specific moments or cuts matter in supplied material? | [Reference study and timed examples](references/reference-study.md) |
| How do live emote guests, creatures, props, seats and separate sets fit together? | [Staging and casting](references/staging.md) |
| Can viewers follow the gesture, camera path, lighting and cut? | [Motion, camera and lighting](references/cinematography.md) |
| Does a sound drive an action? How do source offsets, pauses and fades line up? | [Sound and synchronization](references/sound.md) |
| How do we build, compare or rehearse safely in this checkout? | [SDK, Lab and handoff](references/workflow.md) |
| Does this take work for the audience, and what did the tests establish? | [Review and verdict](references/review.md) |

Choose the reference approach independently from the setting. A lighting reference can leave the original action, room and edit intact. A supplied sequence may instead guide the cuts and sound. Normally keep participating guests recognizable as animated emote avatars. A creature may need its own model. Use existing techniques selectively where they solve a particular problem.

## Build and finish

Before implementation read [the workflow](references/workflow.md) and the target instructions. Work in isolation. Block the hardest moment with simple geometry in the real renderer. Compare stills for framing and short takes for motion or cues. When taste determines the choice, show small alternatives before polishing. Revisit the camera as freely as the set.

For a changed show, verify the final candidate and [review the take](references/review.md). Report the viewer experience separately from technical checks. Include local evidence and anything unverified. Leave approval, transfer and publication to the user's direction.
