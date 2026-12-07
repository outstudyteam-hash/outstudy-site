# Your footage goes here

Film on your phone: vertical (9:16), 1080p or better, daylight, phone on something steady.

| File | Shot | Length |
|---|---|---|
| `01-phone-grab.mp4` | Close-up: phone buzzing on open notes, your hand grabs it | 3 s+ |
| `02-face-down.mp4` | The phone goes face down on the desk | 3 s+ |
| `08-library-rivals.mp4` | You and a mate at the library, glancing at each other's phones | 4 s+ |
| `thumbnail.jpg` (optional) | Any strong photo for the left side of the YouTube thumbnail (otherwise the logo shows) | |

Voiceover (clip-on mic, quiet room), either:
- `voiceover.wav`: one 66-second take that follows the timings in `src/script.ts` (read the `vo` lines), or
- `vo-01.wav` ... `vo-13.wav`: one file per beat (each starts at the start of its beat).

Then run `npm run render:all` again. Missing files show a "DROP ... HERE" placeholder instead of breaking the render.
