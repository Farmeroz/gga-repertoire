# GGA Repertoire â€“ Technique Assistant

**Public beta 0.1.0** for Foundry VTT v14 and GURPS 4e Game Aid 0.18.28 or later in the 0.18 series. No other module is required.

Find a Technique, check its base skill, and click the level to roll. Star the entries you use most and keep a separate shortlist for each character.

[User guide](GGA-Repertoire-Guide-v0.1.0.pdf) | [Releases](https://github.com/Farmeroz/gga-repertoire/releases) | [Report a problem](https://github.com/Farmeroz/gga-repertoire/issues)

## Installation

1. In Foundry Setup, open **Add-on Modules** and choose **Install Module**.
2. Paste this [manifest URL](https://github.com/Farmeroz/gga-repertoire/releases/latest/download/module.json) into the Manifest URL field and select **Install**.

   `https://github.com/Farmeroz/gga-repertoire/releases/latest/download/module.json`

3. Enable **GGA Repertoire** in **Manage Modules** in your world. Select a token and press **Alt+R**.

If you installed a private test ZIP, back up your world and install once using the manifest to enable future updates. The module ID and saved preferences are unchanged.

## At the table

Select one owned token and press **Alt+R** (change it in Configure Controls). With no token selected, Repertoire tries your assigned character, then GGA's last actor. The window stays with that character. Open another to compare. **Create shortcut** adds a character macro to the Macro Directory where permitted. Drag it to your hotbar.

Use the book reader under Token Controls or choose **Character > Repertoire** in GGA Toolbox. If Toolbox manages your toolbar, pin the tool there to show it on the canvas.

- Select the name to inspect an entry. Click its level to roll against the current sheet entry using GGA. The number is the sheet level before situational modifiers. Resolve any special contest, defence calculation, or damage separately.
- Star a row to save it. Combine Favourites with category, base skill, and points filters. Use Move up or Move down in the details and choose Favourite order for a custom sequence. Select No grouping for a single ordered list.
- Click a group heading to collapse it. Search temporarily expands matches. Multiple categories can show the same Technique in more than one group. The total counts each entry once.
- Click page references to use GGA's PDF mappings. Notes and OTF text appear as text. Repertoire does not automatically execute commands from notes.

## Which skills appear?

All identified Techniques and their uniquely matched base skills appear by default. A shared base appears once. Hiding it leaves its Techniques grouped and rollable. Other skills stay out until you explicitly include them.

**Manage skills** temporarily lists every skill, including hidden ones. Select the name and choose Always include or Hide. Automatic restores the default. The checkbox at the top changes the default for all linked skills. Explicit choices take priority. Click Done to return.

For an unrecognised entry choose Entry type > Technique, then select its Base skill. To correct a false match, choose Skill. Check one or more categories, or edit Category rules for this character. Reset entry restores automatic classification and visibility. The sheet itself is never edited.

## Import and testing notes

GCS and GCA exports differ. Repertoire recognises marked Techniques and common name patterns. A missing or ambiguous base can be linked manually. Category suggestions are editable. Zero points means the sheet reports zero, which alone does not establish how a default was calculated. Only listed entries are browsed. Missing default, maximum, and difficulty data are not inferred from the rules. See GURPS 4e Basic Set, pp. 229â€“233, and Martial Arts, pp. 64â€“95.

Preferences and favourites are saved per user and actor. Reimports work best with stable skill IDs. Without IDs, matching uses the name and occurrence, so check renamed or reordered duplicates. Window size and position save on close.

## Feedback

Please include your Foundry and GGA versions, the import source, and what you clicked. For a classification issue, include the Technique and base skill names exactly as they appear on the sheet.

## Development

Run `npm install` and `npm test` with Node 22 or later. The tests simulate Foundry and GGA. No development dependencies are required in Foundry.

MIT licence. This is an unofficial community module. GURPS is a trademark of Steve Jackson Games.
