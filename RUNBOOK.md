# Mytho Avinya: daily Hindi mythology video (runbook)

Every evening the run makes ONE original Hindi mythology video (16:9, 3 to 4 minutes, 1920x1080), with a thumbnail, title,
description and hashtags, and uploads it PUBLIC to the Mytho Avinya YouTube channel through Zapier.

The repo `iamsachin190/mytho-avinya-uploads` holds:
- branch `kit`: this runbook, `template/` (a working 16:9 Hindi faceless-shorts project: Deep Dive 3D engine plus the
  Lanka kit `src/core/lanka.js` with Hanuman, Ravana, Sita, guards, golden Lanka city by the sea, Ashoka grove,
  Ravana's court, fire, embers, steam, light-rope), `scripts/voice.py` + `scripts/words.py` (patched for Hindi), and
  `log/uploads.json` (every past upload: date, topic, title, YouTube id).
- branch `media`: ONE commit holding only today's files, force-pushed each run, so the repo stays small.

## 0. Setup (fresh machine)
1. `add_repo` iamsachin190/mytho-avinya-uploads with access "push", then clone it and check out `kit`.
2. Load the faceless-shorts skill (Skill tool, `anthropic-skills:faceless-shorts`) and read it, plus
   `styles/deep-dive/STYLE.md`. Run its `scripts/setup.sh`. Whisper's model download fails here; that is expected
   and fine (words.py falls back to exact line timing). The Kokoro voice must say ok.
3. Copy `kit/template` to `~/faceless-shorts/<YYYY-MM-DD>-<slug>/`. Always run the KIT's `scripts/voice.py` and
   `scripts/words.py` (Hindi-aware), with the skill's python: `<skill>/scripts/py <kit>/scripts/voice.py <proj>`.

## 1. Pick today's topic (date in Asia/Kolkata)
0. If `log/uploads.json` already has an entry dated today, a video was uploaded today already: stop and report that.
1. Check the Hindu calendar for TODAY and TOMORROW: search the web (drikpanchang.com festival pages, "आज का पंचांग",
   "<date> festival India") and read at least two sources. Note tithi, vrat, jayanti, ekadashi, purnima, amavasya.
2. If a MAJOR festival or vrat falls today or tomorrow (e.g. Diwali, Holi, Navratri, Dussehra, Janmashtami,
   Maha Shivaratri, Ganesh Chaturthi, Ram Navami, Hanuman Jayanti, Makar Sankranti, Raksha Bandhan, Karva Chauth,
   Chhath, Guru Purnima, Akshaya Tritiya, Vasant Panchami, a notable Ekadashi or Purnima): the video is about it.
   The why behind the festival, the story behind it, how and why it is celebrated, the meaning of its rituals.
3. Otherwise pick a TRENDING mythological topic: search news and YouTube or Google trend signals from the last week for
   Ramayana, Mahabharata, Shiva, Krishna, Vishnu avatars, Devi, Puranas, temples and their legends. Pick one with real
   interest that tells a complete story.
4. Never repeat a topic in `log/uploads.json` from the last 60 days (a festival may repeat yearly).
5. Design reference: scrape https://www.nafay3d.com/ (firecrawl_scrape) for its storytelling styles and prompt
   wording (pacing, hooks, how scenes are described). Use it as inspiration for structure and look only. Never copy
   its assets, scripts or frames. The look stays this kit's Deep Dive 3D style.

## 2. Script (Hindi, original, accurate)
- Spoken Hindi in Devanagari, warm storyteller tone, like telling a friend. About 480 to 560 words, which gives
  3 to 4 minutes with `hm_omega` at speed 0.95 (about 2.5 words per second).
- Shape: hook question (first 5 s), the setting, the story step by step, the twist or deeper meaning, why we celebrate
  or why it matters today, a short closing line plus "ऐसी ही कथाओं के लिए Mytho Avinya को subscribe करें".
- One line = one cut of 2 to 4 s, so a 3.5 min video has about 60 to 80 lines. Sentences end with "।" or "?".
- `caps` per line: 1 to 3 short chunks, exactly ONE `*` gold word per chunk; chunk words must be the spoken words.
- Every fact checked against reliable sources (Valmiki Ramayana, Mahabharata, Puranas, drikpanchang, encyclopaedias);
  list them in `script.json` "sources". Respectful and devotional. No gore, no mocking, no claims about living people.
  Where traditions differ, say so simply ("कुछ कथाओं के अनुसार").
- `script.json`: "voice": "hm_omega", "speed": 0.95, "music": "tension" for epic or dark stories or "bed" for joyful
  festivals, "gap": 0.35.

## 3. Build the video (faceless-shorts, Deep Dive 3D, 16:9)
- Voice: `voice.py` then `words.py` (kit versions). Check `data/words.txt` looks right.
- `src/shots.js`: write it fresh (see `src/shots.lanka-example.js` for patterns: cut(i), Wd('शब्द', i), pure-function
  draws, `place()`, per-shot `reset()`, cues). The frame is 1920x1080 (W, H from lib.js). Keep subjects out of the
  caption band (y 860 to 1010) and pills at the top (y around 110).
- Reuse the Lanka kit where the story fits. For other stories add new characters, props and sets to
  `src/core/lanka.js` (or a new core file) in the same sculpted clay style: Human() with new looks plus SDF props
  (Shiva: blue-grey skin, trident, crescent, Ganga; Krishna: blue skin, peacock feather, flute; Ganesha: elephant
  head sculpted with SDF; Devi: lion, weapons; diyas, rangoli, temples, Kailash, Vrindavan, Kurukshetra and so on).
  Build 4 to 6 sets per video and vary camera moves so 60 to 80 shots never feel repetitive.
- Location or chapter pills in Hindi (e.g. "अयोध्या", "कैलाश पर्वत"). Location pills only, no invented numbers.
- A full worked example (89 lines, 3 min 55 s): `examples/lanka-dahan-hindi/` (script.json, src/shots.js with reusable scene "kinds", src/core/lanka.js with Rama, Meghnad, Vibhishana, vanaras, jewel, mainland cliff). Start from it when the story fits.
- `node tools/capture.mjs check` must say CHECK OK (prefix every capture call with
  `SOFTWARE_GL=1 QS='&res=0.6&aa=0&shadow=1024' FPS=24`).
- QA (the skill's section 4), cheaply: `sheet review/all.jpg 2 12` (a frame every 2 s), look at the whole sheet,
  then full frames of anything doubtful. Fix: empty frames, characters out of frame, blown-out glow, people inside
  walls, captions over faces. Re-check what you fixed.
- `node tools/capture.mjs cues` then `<skill>/scripts/py tools/mix.py .`
- Render in the BACKGROUND (`run_in_background`) and poll with `sleep 540` steps:
  `node tools/capture.mjs video renders/video.mp4`. About 1 to 1.5 hours for 3.5 minutes.
- Encode the upload copy UNDER 45 MB (GitHub limit is 100 MB):
  `ffmpeg -i renders/video.mp4 -c:v libx264 -preset slow -b:v <kbps>k -maxrate <kbps*1.5>k -bufsize <kbps*2>k
  -c:a aac -b:a 128k -movflags +faststart renders/upload.mp4`, with kbps = 44*8*1000/duration_s - 130.
  Check the size; re-encode lower if needed.

## 4. Thumbnail, title, description, hashtags
- Thumbnail background: render a clean, striking frame with no captions:
  `SOFTWARE_GL=1 QS='&res=1&aa=4&shadow=2048&nocap' node tools/capture.mjs frames review/thumb "<t>"`, pick a frame
  with no pill, copy it to `review/thumb_bg.jpg`, then
  `google-chrome --headless=new --no-sandbox --hide-scrollbars --allow-file-access-from-files --window-size=1280,720
  --virtual-time-budget=4000 --screenshot=<proj>/renders/thumb.png "file://<proj>/thumbnail.html?k=<kicker>&h=<headline>"`
  (URL-encoded; in the headline wrap the gold word as [[word]]; keep the headline to 3 to 6 Hindi words).
  Look at it. The text must be readable and must not cover the main character's face.
- Title: Hindi with a little English for search, under 90 characters, curiosity-driven and honest, e.g.
  "हनुमान जी ने लंका क्यों जलाई? | Lanka Dahan Story | Ramayan".
- Description (Hindi): 3 to 4 line summary, the festival date and meaning if a festival, a "स्रोत" line naming the
  scriptures, a subscribe line, then 8 to 12 hashtags (#MythoAvinya #HinduMythology #Ramayan …).
- Tags: 10 to 15 keywords without #, Hindi and English mixed.

## 5. Upload (Zapier MCP, YouTube)
1. Put the files on the `media` branch: in a fresh folder `git init`, add `<date>-<slug>.mp4` and `<date>-<slug>.png`,
   commit, `git push -f <repo> HEAD:media`. Raw URLs:
   `https://raw.githubusercontent.com/iamsachin190/mytho-avinya-uploads/media/<file>`.
   Verify each with `curl -sSI <url>`: 200 and the right size. Wait a minute and retry if 404.
2. `inspect_zapier_actions` for YouTubeV4CLIAPI (enable `upload_video` with `enable_zapier_action` if it is missing),
   then `execute_zapier_write_action` with tool_name `youtube_upload_video`, params: title, description, video (raw
   mp4 URL), privacy_status "public", tags (list), category_id "27" (Education),
   made_for_kids false, default_language "hi", default_audio_language "hi", embeddable true, notify_subscribers true,
   license "youtube".
3. THUMBNAIL: the channel is not yet verified for custom thumbnails, so leave the `thumbnail` param OUT (YouTube rejects it with "doesn't have permissions to upload and set custom video thumbnails" AFTER the video is already uploaded, so a retry would post a duplicate). Still make the thumbnail, push it to `media`, and give its raw link in the report so Sachin can set it in YouTube Studio. If an upload ever returns an error, NEVER retry it: report it, because the video may already be live. Sachin can tell you once the channel is verified (YouTube Studio > Settings > Channel > Feature eligibility); then add the param back.
4. The result's `id` gives https://www.youtube.com/watch?v=<id>.
5. Append {date, topic, festival_or_trending, title, youtube_id} to `log/uploads.json` on `kit` and push.

## 6. Report and failures
- End with a short report: topic and why it was chosen, title, YouTube link, length, what QA fixed, sources.
- Never upload a broken video. If any step before upload fails and cannot be fixed, stop, upload nothing, and report
  what failed and where the files are.
