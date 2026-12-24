# Keng Guitar

A local browser app for learning standard six-string guitar. Includes a tuner, section loops and 148 practice tracks covering melodies, technique, open chords, barre chords, traditional songs and metal riffs.

Choose **ไทย** in the header for Thai or **EN** for English. The browser remembers your choice. Both languages share the same lesson progress, scores and settings. Song and game titles, note names and chord symbols stay in their original form.

กด **ไทย** ที่แถบด้านบนเพื่อเปลี่ยนเป็นภาษาไทย หรือกด **EN** เพื่อกลับไปใช้ภาษาอังกฤษ เบราว์เซอร์จะจำภาษาที่เลือกไว้ คุณสามารถฝึกต่อจากจุดเดิมได้โดยไม่เสียคะแนนหรือการตั้งค่า

## Start locally

Use Node.js 20 or newer and npm.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the printed URL in a modern browser with Web Audio support. Microphone access requires a trusted page such as localhost or HTTPS. A phone viewing a laptop's plain HTTP network address will usually be unable to use the microphone.

## On a TV

Open the site in a browser with Web Audio. In landscape, the practice screen adjusts to the available height, including the finger guide, controls and live feedback. **Focus mode** enlarges the scrolling strings. The lesson library and longer guides still scroll.

Use **Play along** and check **Guitar on** and the speaker volume for audible lessons. Enabling the mic starts with **Guitar off** to prevent the speakers from scoring their own notes. With headphones connected, select **Guitar off** to turn the guide on. **Wait for me** has no backing track. Select **Hear note** or **Hear strum** to pause and hear the current target, then press **Play** to continue.

## Your first practice

1. Preview with the mic off. During scored practice, the melody defaults to muted. If you wear headphones you can enable **Guide through headphones** for the current mic session. Open **Tuner**, enable the microphone, and pluck the thickest string. Work toward the thinnest string in order E2, A2, D3, G3, B3, E4. Select the target manually if the automatic choice jumps between strings.
2. Open **Lessons → Getting started** and choose **Open Strings**. The practice screen opens on Ode to Joy for a first preview and remembers the last lesson selected.
3. Choose **View lesson** to review the hand position, see each note on the fretboard, and hear it separately. A zero means an open string.
4. Choose **Wait for me**, press **Play** and enable the mic. Each correct pluck or strum slides the track to the next target. You can play again during the slide or take as long as you like. Pluck again for repeated notes. Returning to **Practice** from Lessons, Tuner or the lesson guide automatically starts listening if your mic is on. Otherwise you’ll see the mic setup prompt. You can loop a section in this mode. There is no count-in, backing track or timed score.
5. To practice rhythm, switch to **Play along** and press **Play**. After the count-in, pluck while the number has a white outline. **Settings → Timing window** adjusts how early or late you can play. The slider remembers your choice and scales with playback speed. For repeated notes, pluck again. Mute other strings with a light touch. Try 0.5× for a difficult passage. The tempo button toggles a metronome.
6. In **Play along** with the microphone on, each completed attempt reports accuracy, points, best streak, wrong notes and misses. With the mic off you can preview and seek. Settings let you mute the guide or change the count-in.

## Games

Open **Games** to play ten guitar games with six levels each. **Guided** and **Challenge** track unlocks and stars separately in your browser. Choose **Play with guitar** to earn progress or **Try controls · unranked** to explore with the keyboard or touch. Deepfall saves one ongoing dungeon run. See the [game guide](docs/games.md) for controls, strategy and scoring.

## Practicing a section

The strip below the tab shows the entire song, including chord stacks. Click or drag it to seek during a mic-off preview or in **Wait for me**. In **Wait for me**, seeking starts a new attempt at the chosen step and the arrow keys move one step at a time. When looping, the selection stays highlighted and seeking stays inside it.

Choose **Loop** next to Play. Click the first and last note or strum in the grid, or use the A and B menus. Both ends are included. In **Play along**, choose a speed between 50% and 125% and press **Start loop**. Song loops keep the selected speed. Other new timed loops start at 75% or your current speed if it is slower. The count-in runs once. With the mic enabled, the loop shows the previous and best pass and can **Stop after a perfect pass**. Only playing the entire lesson updates its saved record. Use **Edit** to change the range or **Exit loop** to return to the full song.

## First chords

Open **Lessons → Chords** and start with **Build an Em chord**. On the small diagram the dots show finger numbers, the circles are open strings and × means skip. On the scrolling tab the numbers are frets. Keep your middle finger on the A string at fret 2 and your ring finger on D at fret 2 throughout the lesson.

- Steps 1–2. Pick A, then D individually.
- Steps 3–4. At each **A+D** stack, pick A with your thumb and D with your index finger together. This gives you B and E. Use **View lesson → Hear A+D** to hear the pair.
- Steps 5–10. Check each of the six strings separately. Let the open G ring clearly. It gives Em its minor sound.
- Steps 11–12. At each **Em** stack, strum all six strings from low E to high e in one downstroke (022000).

Use **Settings → Chord grace** to give your picking hand more time to cross the strings of a single chord or the A+D pair. It starts at 300 ms, adjusts from 100 to 450 ms, and works in both modes. Let the strings ring together. In **Play along**, start your stroke while the stack is highlighted. You can finish the strum after the highlight passes. When strums come close together, the detector shortens the grace period so it can hear the next stroke. In **Wait for me** you have unlimited time to start.

**View lesson** also demonstrates the full strum and each string. Follow the changes from Em to Am, Am to C and G to D, then try Sunday Morning.

## Chord library and songs

Use **Lessons → Chords** to choose major, minor, dominant 7, major 7 or minor 7 and a root. There is one taught voicing for each of the 60 combinations. The diagram moves up the neck for higher positions. The numbers along its bottom are absolute frets. A barre uses one finger across several strings. Keep the shape held through individual string checks, then play the stacks.

Open **Lessons → Songs** to browse 38 titles, eight per page. Search checks every page and ignores punctuation and accents. Each song has two practice parts. The library shows each song’s chords, meter and tempo, plus separate difficulty levels, durations and best scores. **Play along** at **1×** uses the performance tempo. Use the speed menu to slow down or return to **Full tempo**. **Wait for me** remains untimed. Each track is a short practice arrangement played with locally synthesized guitar. The linked tempos follow published arrangements. The other tempos are choices for these exercises.

| Song | Parts | Meter | 1× tempo |
| --- | --- | --- | --- |
| When the Saints Go Marching In | Melody and chords | 4/4 | [120 BPM](https://csgacademy.com/wp-content/uploads/2015/09/When-The-Saints-Go-Marching-In.pdf) |
| Amazing Grace | Melody and chords | 3/4 | [72 BPM](https://media.excelciamusic.com/wp-content/uploads/2025/09/03111336/asp2507fs-amazing-grace-oloughlin-preview-score.pdf#page=3) |
| House of the Rising Sun | Chords and picking | 6/8 | [78 dotted-quarter beats per minute](https://trala-sheetmusic.s3.amazonaws.com/pdf/House_of_the_Rising_Sun_2.pdf) |
| Happy Birthday | Melody and chords | 3/4 | 108 BPM |
| Jingle Bells | Melody and chords | 4/4 | 120 BPM |
| Auld Lang Syne | Melody and chords | 4/4 | 88 BPM |
| Silent Night | Melody and chords | 3/4 | 78 BPM |
| Oh! Susanna | Melody and chords | 4/4 | 112 BPM |
| Drunken Sailor | Melody and chords | 4/4 | 112 BPM |
| Bella Ciao | Melody and chords | 4/4 | 116 BPM |
| La Bamba | Melody and chords | 4/4 | 128 BPM |
| Greensleeves | Melody and chords | 6/8 | 64 BPM |
| Canon in D | Melody and chords | 4/4 | 76 BPM |
| London Bridge | Melody and chords | 4/4 | 104 BPM |
| Yankee Doodle | Melody and chords | 4/4 | 116 BPM |
| Old MacDonald Had a Farm | Melody and chords | 4/4 | 104 BPM |
| Row, Row, Row Your Boat | Melody and chords | 6/8 | 66 BPM |
| Skip to My Lou | Melody and chords | 4/4 | 108 BPM |
| Oh My Darling, Clementine | Melody and chords | 3/4 | 102 BPM |
| She’ll Be Coming Round the Mountain | Melody and chords | 4/4 | 112 BPM |
| Camptown Races | Melody and chords | 4/4 | 116 BPM |
| Wellerman | Melody and chords | 4/4 | 100 BPM |
| The Water Is Wide | Melody and chords | 4/4 | 76 BPM |
| We Wish You a Merry Christmas | Melody and chords | 3/4 | 120 BPM |
| Joy to the World | Melody and chords | 4/4 | 108 BPM |
| Deck the Halls | Melody and chords | 4/4 | 108 BPM |
| O Christmas Tree | Melody and chords | 3/4 | 90 BPM |
| God Rest Ye Merry, Gentlemen | Melody and chords | 4/4 | 100 BPM |
| Brahms’ Lullaby | Melody and chords | 3/4 | 72 BPM |
| Für Elise | Melody and chords | 3/4 | 108 BPM |
| Minuet in G | Melody and chords | 3/4 | 104 BPM |
| Can-Can | Melody and chords | 4/4 | 124 BPM |
| Korobeiniki | Melody and chords | 4/4 | 112 BPM |
| Iron Man · Black Sabbath | Riff and power chords | 4/4 | [77 BPM](https://drumfaster.com/songs/iron-man/) |
| Nothing Else Matters · Metallica | Fingerpicking and chords | 6/8 | [48 dotted-quarter beats per minute](https://metronome.enyotechnologies.com/songs/nothing-else-matters-metallica/) |
| Enter Sandman · Metallica | Riff and power chords | 4/4 | [123 BPM](https://metronome.enyotechnologies.com/songs/enter-sandman-metallica/) |
| Crazy Train · Ozzy Osbourne | Riff and power chords | 4/4 | [138 BPM](https://www.hooktheory.com/theorytab/view/ozzy-osbourne/crazy-train) |
| Breaking the Law · Judas Priest | Riff and power chords | 4/4 | [164 BPM](https://metronome.enyotechnologies.com/songs/breaking-the-law-judas-priest/) |

Search **metal** to see all five studies, or enter an artist such as **Metallica**. These are short, simplified arrangements in standard tuning. Choose **Melody** to learn the riff one note at a time and **Chords** to practice the rhythm. The four power-chord tracks use a synthesized overdrive effect. Nothing Else Matters uses a clean guitar sound.

For a power chord such as **E5**, play only the three numbered strings. Let the root, fifth and octave ring together. Start with a clean guitar signal for mic practice. The amp effect applies to the browser preview only.

**Chords** shows every stroke in the rhythm. Follow ↓ for a downstroke and ↑ for an upstroke. A gold arrow marks a stronger downbeat or accent. Keep the shape held between repeated strokes. In Play along, the guide plays the melody or picking part over the rhythm. Turn off **Settings → Include melody with chords** for rhythm alone. Scoring checks the chord and timing of each strum. Stroke direction and accents are playing tips.

Some melody tracks begin with pickup notes. The chord tracks start on the first full bar. In 6/8, the count-in gives six eighth notes. During playback the metronome marks two pulses per bar, on one and four. The picking track plays three notes per pulse.

## Microphone tips

The open A string is A2 (110 Hz). A 2 on its tab line means hold fret 2, which produces B2. The live mic label shows the detected pitch. If a note is very soft, move the mic closer and pick again. You can let earlier strings ring while picking the next note. Use a separate pick attack for each step.

## How it works

- The Web Audio clock drives the scrolling tablature, count-in and locally synthesized plucked notes. The lesson files specify the string, fret and duration. Playback uses a short scheduling window to support pause, speed changes and looping.
- The acoustic guitar is synthesized locally. Each pluck models the separate vibrations of the chosen string, a brief pick scrape, the soundboard and short room reflections. Repeated notes cycle through three pick positions. A Web Worker prepares the sounds ahead of time and Web Audio plays them at the requested tempo without shifting pitch. The count-in and metronome use a separate woodblock sound.
- A local YIN detector tracks isolated pitches. A parallel spectrum analyzer compares overlapping 80 ms windows to detect new tones above ringing strings. It groups harmonics and checks for a stable pitch before accepting an attack. It averages samples before estimating periodicity, interpolates the period, filters out quiet and unstable frames, and requires a fresh rise in level followed by a stable pitch before scoring. A normalized waveform comparison rejects close copies of recent playback. Tuning uses A4 at 440 Hz and a green zone within five cents.
- Timed practice compares the detected pitch with the expected note including octave. A hit earns 100 points within 40 cents and the selected timing window on either side of the target. This ranges from 25% to 50% of a beat and defaults to 45% (about 338 ms either side at 80 BPM). Shorter gaps are split at the midpoint. The scorer uses the start of the detected pluck, with a 25 ms input allowance. It waits for pitch confirmation before declaring a miss. The first attack inside a note's window decides the grade. Extra attacks outside windows and sustain length are unscored.
- Audio stays in memory on the device. The selected lesson, best accuracy per lesson, volume and guide preference use local browser storage. The microphone remains active across tabs in the app until switched off or the page closes.
- For strums, a separate onset detector and windowed spectral analysis compare the bass and pitch classes with the 60 taught voicings and eight power chords. The A+D exercise checks for B2 and E3 together. The detector compares overlapping 180 ms windows with the sound just before the stroke, groups the strings into one event and uses the first attack for timing. A stable match can resolve early. An incomplete reading gets the remaining grace period plus 90 ms for the final string to reach the center of the analysis window. During timed practice, a recognized alternative earns a wrong mark. Unrecognized or incomplete strums leave the window open and count as a miss if it closes.

**Limitations.** The chord detector is experimental. It does not verify every string, strum direction or alternate voicings. It cannot identify the finger or distinguish strings playing the same pitch. Background music, speakers, Bluetooth delay, noisy rooms and very weak notes masked by nearby pitches may affect results. Single-note practice scores one newly picked pitch at a time. Simultaneous strums use the chord detector. Use wired headphones or disable the guide melody. Physical instrument testing and device-specific timing calibration are still pending.

## Checks

```sh
npm test
npm run build
npm run test:browser
npm run test:sections
npm run test:wait
npm run test:songs
npm run test:games
npm run test:locale
npm run test:tv
```

The browser suites use installed Google Chrome and expect the app at http://127.0.0.1:5173/. They test speaker leakage, scoring, looping, seeking, self-paced practice, chord changes, song pagination, layered playback, rapid strums, song tempo, game controls, level progression, Thai and English navigation and saved progress with synthetic microphone input in isolated profiles. No actual mic permission is requested.

## Learning milestones

| Milestone | Focus | Completion goal |
| --- | --- | --- |
| 1 · Single notes (implemented) | Tune, read tabs, pick open strings, fret cleanly and play Ode to Joy, Twinkle, Twinkle, Little Star and Frère Jacques | Play two consecutive passes with at least 90% accuracy at a comfortable tempo |
| 2 · Timing and technique | Validate on acoustic and electric guitars, calibrate latency and input level, practice with phrase loops, alternate picking, eighth notes and string muting | Maintain a steady pulse through string changes, then play with the guide muted |
| 3 · Chord accompaniment | Learn Em, Am, C, G and D shapes, clean changes and down/up strumming. Validate the chord detector with physical guitars | Change chords on the beat through a full verse and chorus |
| 4 · Intermediate repertoire | Fingerpicked arpeggios, syncopation, power chords, barre shapes and movable pentatonic patterns | Play a complete arrangement with a backing track at target tempo |
| 5 · Lead and expression | Slides, hammer-ons, pull-offs, bend intonation, vibrato, ear training and improvisation | Learn a solo by ear and improvise a second chorus in another key |
