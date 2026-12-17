# Studio brief: art for the "Beneath the Mask" Reel

Paste this into the visual-novel session on your PC.

Use the studio in visual-novel/ to draw still art for an Instagram Reel. Keep to every machine rule in visual-novel/CLAUDE.md (GPU_CLAIM.md, studio.ps1 start/stop, never performance mode, no new models or paid services). Leave the open A/B/C pass-rule question alone.

THE REEL: 9:16, about 36 s, a lyric video in the mood of "Beneath the Mask". A lone young man walks home from late afternoon into a rainy night, wearing a mask that comes off at the end. Animation is done in code elsewhere; only still art is needed.

CHARACTER (original; must NOT look like any Persona protagonist or other existing character): slim young man about 18, messy dark navy hair with a spiky fringe over his eyes, long dark charcoal coat worn open with a red lining, white shirt, loose thin red tie, slim black trousers, black boots, hands in coat pockets. A plain white half-mask over the eyes. Mood: quiet, lonely, cool. Style: the manhwa flat cel look (anima-plain, flat colour, hard-edged two-tone cel shading). If needed for consistency, train one short add-on the usual way (make_dataset.py + train.ps1, about 600 steps).

STILLS (PNG; 832x1216 or 1216x832):
1. Backgrounds, portrait, NO people, same place each time: a rooftop or riverside promenade with a metal railing in the foreground half and a city skyline beyond.
   - bg_sunset.png: late-afternoon sun, pink and purple clouds
   - bg_dusk.png: blue-violet sky, street lamps just on, windows lighting up
   - bg_night_rain.png: night, rain, wet ground, red and blue neon reflections
   - bg_closeup_night.png: blurred rainy neon bokeh, for a close-up
2. Character cut-outs, transparent (comfy_run.py cutout), full body, side view facing RIGHT, mid-stride, hands in pockets, each with a pose skeleton (pose_draw.py) plus pose words:
   - walk_a.png (left leg forward), walk_b.png (right leg forward), walk_pass.png (legs passing)
   - Same scale and framing in all three, feet on the same baseline, mask on. As alike as possible apart from the legs.
3. Close-ups, transparent cut-outs, head and shoulders, 3/4 view facing right, rain light:
   - face_mask.png: mask on, head slightly down
   - face_nomask.png: same framing, mask off, eyes visible, faint red glint in one eye
   - optional mask_alone.png: the white half-mask alone, transparent background

Look at every image before accepting it (rule 4); best of 4 seeds; keep him recognisably the same person throughout.

DELIVERY: put the PNGs in visual-novel/deliverable/reel-beneath-the-mask/ with a short README (one line per file: seed, model, add-on if any). Commit to branch claude/visual-novel-no-drawing-897cd5 and push to origin. Then send a message to cloud session session_01TGfVxVVZiWqPwKFYjss5Xw (send_message tool of the Claude Code Remote server) with the commit hash and anything that failed. Record the test in DECISIONS.md.
