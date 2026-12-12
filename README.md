# Interrogation Room

**Live app:** https://villainlab-interrogation.netlify.app/
**How it works (techniques, test-set score, failure cases):** https://villainlab-interrogation.netlify.app/how.html

A browser-only computer vision app that shows what "AI lie detection" actually measures, and why it shouldn't be trusted. It watches a live webcam, tracks the face, and turns classic "tells" (blink rate, looking away, lip compression, fidgeting and, with the microphone, response delay) into a 0–100 suspicion meter. The class then learns that the meter can't tell a lie from a nervous truth.

Final project for CAI 2840C, Introduction to Computer Vision (Dr. Ernesto Lee, Miami Dade College), Fall 2026. Author: Joseph Creighan.

## Who it's for

An instructor or student teaching AI literacy who needs a room of people to *see*, not just hear, why facial "deception detection" fails. The same kind of system has been sold for job interviews and border screening; this app lets a class test one on itself in ten minutes.

## How to use it

1. Open the app in Chrome on a laptop or phone and click **Enter the room**. Allow the camera (the microphone is optional).
2. Press **B** and answer easy questions for 30 seconds so the app learns this person's calm baseline.
3. Ask real questions. Press **Space** right after each one. The subject lies on some answers.
4. Press **V** for the verdict. The class guesses which answers were lies, then you mark the truth and see how the meter did.
5. Press **F** for the OpenCV.js "Forensic view" (Canny edges), **C** for saved case files.

No sign-in, no setup. Video and audio never leave the browser.

## Computer vision techniques, and where each one lives

| Group | Technique (course lab) | What it does here | File |
|---|---|---|---|
| C. Deep learning | Face detection and facial landmarks (Lab 14) | MediaPipe Face Landmarker, a pretrained neural network running as WebAssembly, returns 478 landmarks, 52 expression scores and a head-pose matrix per frame. Every tell is computed from them. | `index.html` → `processFrame()` |
| B. Shapes, geometry and motion | Reading and processing video frame by frame (Lab 04) | The render loop processes each new webcam frame: blink detection with hysteresis (eyes must close and reopen within 30–600 ms), a 4-second rolling gaze-away fraction, head speed for fidgeting, all compared with the person's baseline. | `index.html` → `loop()`, `processFrame()`, `scoreTick()` |
| A. Image fundamentals | Filtering: blur and edge detection (Lab 08) | OpenCV.js grayscale → 5×5 Gaussian blur → Canny edges with adjustable thresholds, drawn live as the Forensic view. | `cv-worker.js` |
| A. Image fundamentals | Pixel statistics on a masked region (Labs 01–03) | OpenCV.js mean and standard deviation of gray levels inside the face box, twice a second, to warn about low light. The evaluation uses it to explain failures. | `cv-worker.js`, `index.html` → `cvTick()` |

OpenCV.js runs in a Web Worker (`cv-worker.js`) so its 10 MB load never freezes the page.

## Evaluation

`how.html` scores the app's per-frame readings on a labeled test set: each photo was taken on cue as *looking at the camera*, *eyes closed* or *looking away*, and is classified with exactly the thresholds the live app uses. The page shows accuracy, a confusion table and two failure cases with explanations. **Result: 16 of 24 photos read correctly (67%)**: looking at the camera 7/8, eyes closed 4/8, looking away 5/8. The labels (`eval/labels.csv`), every photo's scores and prediction (`eval/results.json`) and the two failure photos are in `eval/`; the other photos are kept private because they show the author's face. Anyone can rebuild their own test set and rerun the evaluation from the same page; their photos stay in their browser's IndexedDB.

## Files

| File | Purpose |
|---|---|
| `index.html` | The app: UI, Face Landmarker, tells, scoring, IndexedDB case files |
| `how.html` | "How it works" page: techniques, test-set evaluation, failure cases, test-it-yourself tool |
| `cv-worker.js` | OpenCV.js in a Web Worker: lighting check and Canny edges |
| `sw.js` | Service worker so the app reopens offline |
| `eval/` | Test set, labels and results |

## Responsible use

This is **not** a lie detector, and nothing like it is. Meta-analyses of deception research found these cues are weakly related to lying or not at all, and people judge lies at about 54% accuracy (DePaulo et al., 2003; Bond & DePaulo, 2006). Don't use this app to judge anyone. Use public, invented or your own images only, and only film people who have agreed to it.

## Credits

- MediaPipe Face Landmarker and Tasks Vision for Web, Google (Apache 2.0): https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker
- OpenCV.js 4.10, OpenCV (Apache 2.0): https://docs.opencv.org/4.10.0/
- DePaulo, B. M., Lindsay, J. J., Malone, B. E., Muhlenbruck, L., Charlton, K., & Cooper, H. (2003). Cues to deception. *Psychological Bulletin, 129*(1), 74–118.
- Bond, C. F., Jr., & DePaulo, B. M. (2006). Accuracy of deception judgments. *Personality and Social Psychology Review, 10*(3), 214–234.
- Built with Claude (Anthropic) as an AI coding assistant; see the project paper for how it was used.
