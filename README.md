# ronnnwu.github.io

Source of my personal website: **https://ronnnwu.github.io**

- **Robot project:** two Franka Panda arms carry a ball on a two-board tray through gusty wind, simulated in MuJoCo ([page](https://ronnnwu.github.io/robot/))
- **Award:** NYU GSAS Threesis Academic Challenge finalist, 2015
- **Graduate notes:** mathematics, physics, computer science and finance (PDFs and notebooks)

## Layout
| Path | What it is |
|---|---|
| `index.html` | Homepage: project, work highlights, award, notes library |
| `robot/` | Robot project page and its simulation videos |
| `pdf/` | The notes, by subject (`math/`, `phys/`, `cs/`, `finance/`) |
| `js/note_lib.js` | The list of notes shown on the homepage |
| `js/theme.js` | Light / dark / auto theme switch |

Plain HTML, CSS and JavaScript, served by GitHub Pages; no build step. To preview locally: `python3 -m http.server` in this folder, then open http://localhost:8000.
