# Pixel Studio

[한국어](README.md) · [Try the demo](beta/en.html) · [Quick start](docs/QUICK-START-EN.html) · [Watch the 21.5-second reel](beta/art/ice-en.mp4)

Build 2D pixel art effects, check each hit against a target and export sprite sheets for your game. Choose **English** in the top bar of the desktop editor, or open the [English Studio home](index.html?lang=en) on your local server. The demo, reel and quick start are also available in English.

[![Frost Shatter lands in the Pixel Studio desktop demo](beta/art/showcase-en.png)](beta/art/ice-en.mp4)

## Try five attacks offline

On GitHub, choose **Code → Download ZIP**, extract the entire folder and open **`beta/en.html`** in desktop Chrome or Edge. GitHub shows the HTML source. The demo runs locally without a server, sign-in, API key or MCP setup.

Choose **Frost Shatter → Tune an attack**. Set Windup to **Long** and Impact to **Light**. Click **Jump to hit** to see the strike at frame 34. Now try **Short** and **Heavy**. The hit lands at frame 20 with 32 fine shards and stronger recoil. Move the scrubber with the arrow keys. **Reset to defaults** restores the original take.

| Attack | Frames at 30 fps | Default hits, starting at F0 | What to look for |
| --- | ---: | --- | --- |
| Frost Shatter | 96 | F24 | Fine shards fly first. Heavy crystals land later. |
| Fireburst | 112 | F26 | Embers follow the projectile through the blast. |
| Triple Slash | 80 | F14, F22, F38 | Two quick cuts lead into a heavier third strike. |
| Meteor Fall | 138 | F36 | A falling rock cracks the ground just short of the target. |
| Thunderbolt | 56 | F18 | Ground arcs give way to a shock at F20. |

The demo plays 45 pre-rendered combinations. Changing language carries the current settings and any manually paused frame in the link. The demo never saves to Studio. With reduced motion enabled, press Play to start.

## Start Studio from source

Install Node.js 20 or later. Open a terminal in the extracted folder containing `package.json` and run

```sh
npm run dev
```

Open the local address printed in the terminal. Keep the terminal open. Choose **English → Create VFX → Effects** and search for `hit-spark`. You can also use `/pages/easy.html?layers=1&browse=effects&lang=en` on the same server. English names, Korean names and IDs are searchable. Follow the [English first-hit guide](docs/QUICK-START-EN.html#first-hit) to add a layer, save a project and reopen it.

Switch languages without reloading a draft. An explicit `?lang=en` or `?lang=ko` takes precedence over your last language choice in this browser. The default is Korean. Names in files, model output, source code and some technical notes may appear in their original language.

The showcase attacks are custom examples, separate from the Studio library. The [skill playground](tools/signature-skills/README.md) (Korean, local server required) uses `.signature.json`. Studio uses `.guided.json`. You cannot import one format into the other.

## Optional AI workflow

Studio supports [AI drafts](docs/AI-DRAFTS.md) and a [local MCP server](docs/MCP-SETUP.md) for compatible clients. Both detailed guides are in Korean. In a separate MCP project, we kept the glow and shockwave, redirected just the ice shards, scaled them to 1.45× and compared both versions at frame 8. Preview proposals before applying them. The five demo attacks were authored separately.

## Licensing

The [MIT license](LICENSE) allows commercial use, modification and sale of the software it covers. Keep the copyright and permission notices with copies or substantial portions. There is no warranty. See the [upstream license](upstream/LICENSE), [upstream notices](upstream/NOTICE.md), [PixelFX license](vendor/pixelfx/LICENSE) and [PixelFX notices](vendor/pixelfx/NOTICE.md). Retain notices for included Sprite Fusion and Hollow Crown code. The Patch Pixel font is excluded from the MIT grant.

The project owner has not set a blanket commercial-use or attribution policy for exported images, sprite sheets or videos, or for resale of individual materials. Check the rights to included and third-party assets separately from your own work, including any fonts or AI output. See the [demo licensing notes](beta/en.html#rights).
