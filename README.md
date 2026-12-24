<p align="center">
<img src="https://user-images.githubusercontent.com/6741677/236372977-90c8387b-dce8-41bb-a35a-6eb9d0465073.png" height="200">

</p>
<p align="center"> Be a nuisance. 🤠🤖</p>
<p align="center">Current version: 2.0</p> 

<p align="center">
<a href="#setup">Setup</a> | <a href="#demo-video">Demo Video</a> | <a href="#changelog">Changelog</a> | <a href="#disclaimer">Disclaimer</a>
</p>


<hr>

## Setup

To install this in Google Chrome:
1. Download as ZIP here: https://github.com/ridoy/discord-react-spammer/archive/refs/heads/master.zip
2. Go to `chrome://extensions` in Chrome
3. Click "Developer Mode" (top right) so you can install custom extensions
4. Click "Load Unpacked" and select the unzipped folder from step 1.
5. Go to any Discord channel and reload the page once, so the extension can pick up your session. Open the extension popup menu, select an emoji, and click "Begin spam".

## Development

The source is TypeScript in `src/`, compiled to `dist/`, which is what the extension loads. `dist/` is committed so the setup above works without a build.

```bash
npm install
npm run build      # compiles src/ -> dist/
npm run dev        # rebuild on change
npm run typecheck  # type-check only, no output
```

## Demo Video

[!Watch the demo video](https://user-images.githubusercontent.com/6741677/236358214-f58eefef-0fc6-4e79-b3a9-dc0c90384528.mov)


## Changelog

Version 2.0
- Implement new approach which simply executes API requests to add reactions, instead of manipulating the DOM as with version 1.
- Add popup menu for easy emoji selection.

## Disclaimer

Use at your own risk. I am not responsible if anything happens to your account as a result of using this script. 

It's never happened as far as I know, but keep it in mind.
