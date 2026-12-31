# Directing a Cinema event

## Make a recommendation from the brief

Describe the moment from the audience's side. What will viewers notice first, whose action matters, and what changes their understanding? Give that moment a reason to happen in Cinema. A familiar row, a projector beam or the empty seat a guest should return to can establish the stakes. A recognizable emote can make an ordinary action funny or a strange action disturbing. Follow the tone of the brief.

Recommend a starting setting and scale, explain the decision in terms of the audience experience, and propose the first preview. Infer reversible choices such as a provisional viewpoint. Surface the one open choice that would materially change the build or experience. The ending, duration and shot count can stay open while the premise is being tested. For a narrow edit, go directly to the edit and its focused check when authorized. For brainstorming, return ideas at the requested level of detail.

Choose the reference approach independently of the environment and effort. A lighting study can inform either a small auditorium effect or a large separate set. For supplied footage, use [Reference study](reference-study.md).

## Size the work by its hardest dependency

| If the work is mainly… | Start with… | What can increase the scope |
| --- | --- | --- |
| A tweak to an existing object, beat or setting | A precise change and the same shot or beat for comparison | A shared setting that affects other rooms or shows |
| A focused interaction or room effect | One readable action with rough props and a representative guest or audience fixture | Occlusion, a variable cast, or an effect that affects the projected picture |
| A sequence whose successive beats matter | A short beat outline and the shot or transition most likely to fail | A moving viewpoint, a timed cue, a scene change, or choreography that depends on guest movement |
| A production with several difficult dependencies | A production plan that orders the expensive commitments, with a small prototype at the first dependency | New environments or creatures, custom animation, multiple dynamic roles, or an edit that depends on exact audio timing |

Choose a scale that can deliver the payoff. A single convincing creature reveal can need more work than a longer scene in one room. For a larger show, identify which roles and transitions must be live, which assets need to exist before staging can be judged and where a rough substitute can answer the immediate question. Keep resource estimates tied to the work those choices create.

## Choose the environment

| Approach | Choose it when… | First question to answer |
| --- | --- | --- |
| Use the existing room | Recognition, seating or a familiar sightline is part of the effect | Can the viewer see the action from an angle the room supports with a populated cast? |
| Temporarily transform the room | The audience needs to recognize the room as it changes | Which recognizable landmark stays legible during the change, and what does the camera reveal about the edges of the effect? |
| Move to a separate set | The reveal needs a layout, scale or vantage point the room cannot provide | What will a viewer see at the entrance and on the reverse shot? Block out the geometry in both directions before detailing it. |
| Combine spaces | The movement between the familiar room and the new space is part of the story | What carries the guest and the audience across the cut? A doorway, a continued action or a sound cue can orient the viewer through the transition. |

If a guest crosses a boundary, decide how the audience recognizes them on each side, how their seat is handled, and what the room and participant should look like after completion or a Stop during the crossing. Keep the parts that must react to the cast, camera or room state live. A prerendered background can carry fixed scenery or a distant action if the live elements can share its perspective, lighting and occlusion. Block out the seam before committing to the plate or building the whole set.

Look for a prior technique when it solves a specific problem. For example, study the live door transition and reserved-seat return in `special-events/lotr/event.js`. Compare the assumptions about route, timing and guest state with the selected build before borrowing the technique.

## Try the defining moment early

Name one to three defining shots as they emerge. For each, state what the viewer needs to understand and when. If the strongest shot is still unclear, isolate the most consequential unknown. Block the action with simple geometry from the intended in-engine angle. Use a representative guest if identity, scale, framing or contact drives the effect. Inspect at stream size and check the full stretch of movement where occlusion or the next cut matters. Let the result change the camera, path, timing or set.

Pick evidence that can answer the question. Use a matched still for framing or light. Use a short clip when the question is action, a cut or an audible cue. When two approaches would produce distinct outcomes, hold the fixture and unrelated settings steady, vary the choice that matters and compare the same beat. Recommend the version that best serves the brief and give the user the choice if the difference is one of taste. Polish after the take answers the question.

| Evidence to get when implementation is authorized | Where to look |
| --- | --- |
| A room landmark, lighting change or prop visible in context | `cinema-tools/README.md` → **Check a room change**. The room sandbox can inspect an object and compare matched views. |
| The camera view of a set or effect loaded by the show | `cinema-tools/README.md` → **Rehearse and review**. Rehearse the event in the matching Lab and inspect the actual event shot. Match guest count, layout and seed for comparisons, then confirm the observed cast. |
| A rough opening for a new show | `cinema-tools/README.md` → **Try a new show**, and `special-events/_template/event.js`. Use the isolated `next-sdk` scaffold on a compatible build. Extend an existing show's files and use `next` for its rehearsal. |

For plan-only work, describe the proposed evidence and its purpose. When implementation starts, follow the target's design workflow and lifecycle instructions in `docs/workflows/design.md`, `special-events/README.md` and `docs/lab-event-lifecycle.md`.

## Worked decisions

- **Second Shadow.** One seated guest stops moving and the shadow continues. Use the auditorium because the viewer already understands its projector and seat rows. Start with a wide shot that contains both guest and shadow. Block the motion and play it silently at stream size. The viewer should spot the mismatch before the guest reacts. If both silhouettes are readable but attention stays on the guest, hold the pose longer or move the light to give the shadow a distinct area of the frame. A push-in and a projector click can wait until the action reads.
- **Something behind the screen.** Put the reveal behind the screen only if crossing that boundary gives the encounter its scale. Start with the guest on the familiar auditorium side, continue their step into a rough separate space and frame the creature beside a known-size door. Compare a wide reveal with a low view that leaves part of the creature out of frame. Look for a readable guest silhouette, clear facing and a credible size relationship. Plan the reserved seat and the interrupted return before detailing the back of the set.
- **Move the aisle sign to the right.** Identify which view establishes its alignment and which angle risks an obstruction. Compare the old and new positions in the same fixture and at the same event beat. Preserve the established timing and limit the work to the sign placement.
