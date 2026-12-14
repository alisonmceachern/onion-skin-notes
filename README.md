# Onion Skin Notes

See-through notes that float over your screen and let clicks pass through to whatever is underneath. Made for people who teach or present online and want their notes in view while they demonstrate an app.

Free, for Mac and Windows. Your notes stay on your own computer.

## What it does

- Floats on top of every other window
- Sliders for how see-through the film and the text are
- Three film colours: dark, white and yellow, each with an outline so the edges are easy to see
- Click-through: the mouse reaches the app underneath while the control bar still works
- Play: scrolls the notes automatically at the speed you choose
- One button parks it at the top centre of the screen, under the camera

## Shortcuts

Use Option on Mac and Alt on Windows.

| Shortcut | What it does |
| --- | --- |
| Option+Shift+T | Turn click-through on or off |
| Option+Shift+H | Hide or show the notes |
| Option+Shift+P | Play or pause the scrolling |
| Option+Shift+J | Scroll down |
| Option+Shift+K | Scroll up |

While click-through is on, hold Option (Alt) and use the mouse wheel over the notes to scroll them.

## Who can see the notes

| Situation | Mac | Windows |
| --- | --- | --- |
| Sharing or recording one window | Notes stay private | Notes stay private |
| Sharing a portion of the screen | Private if the notes sit outside the shared area | Private |
| Sharing or recording the entire screen | Notes are visible | Turn on "Hide from capture" |

The Mac limit comes from macOS 15 and later, which no longer lets an app keep its own window out of a capture.

## Known limits in this version

- The Mac installer is signed and notarized. The Windows installer is not signed yet, so Windows will warn before running it.
- Dragging the window's edge to resize it works on Mac only. The Size button works on both.
- The Windows build has not been tested.

## Building the installers

Open the Actions tab, choose "Build installers", and press "Run workflow". When it finishes, the Mac and Windows installers are attached to that run.

Creating a release with a tag such as `v0.1.0` builds the installers and attaches them to the release.

## Running it from the code

```
npm install
npm start
```
