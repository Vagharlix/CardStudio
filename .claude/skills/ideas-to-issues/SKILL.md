---
name: ideas-to-issues
description: Turn a list of ideas, feedback or bug reports into separate Card Studio GitHub issues, one per independent outcome. Use when the owner pastes ideas or feedback and asks to file them ("fais des issues", "crée les tickets", "note ça").
---

# Turn ideas into issues

## 1. Split

- One issue per outcome that can be built, tested and reviewed on its own. Merge duplicates; split an item that mixes two outcomes.
- Before filing a feature, check whether an existing feature already does it: frame layers and masks, the sliders, the gallery's categories and presets, Export All / Import File, Change folder, Print PDF, the card back. If it does, answer with how to do it instead of filing it.
- Frames, packs and fonts come only from mtgcardbuilder.com ([decision 0003](../../../docs/decisions/0003-frames-only-from-the-site.md)): a request for a frame the site does not have is not filed; say so.
- Search the open and closed issues for each one (`gh api -X GET search/issues -f q='repo:Vagharlix/CardStudio <terms>'`); comment on an existing issue instead of opening a duplicate.

## 2. Write each issue

Use the four sections of `.github/ISSUE_TEMPLATE/issue.md`, in English, with their exact headings (the issue bot closes an issue whose section is missing or empty):

- **What is your problem?** The situation in the app, concretely.
- **Debug log** The version shown at the bottom of the app, the system (Windows, macOS, Linux, Android) and the frame pack when known; otherwise "Not applicable (feature request)".
- **Why is it a problem?** What it prevents.
- **What is your ideal solution?** The expected behavior; name the files concerned when known (`web/js/app/ui/gallery.js`, `storage.js`, `src-tauri/src/library.rs`…).

Title: a short statement of the outcome, sentence case. Label `bug` or `enhancement` (add `accessibility` when it applies).

Never write the owner's name or other personal details in a title, a body or a comment.

## 3. File and report

- Create them with `gh api repos/Vagharlix/CardStudio/issues -f title=… -f body=… -f 'labels[]=…'`.
- Reply to the owner in French with the list of issues (number, title, link) and the items not filed, with the reason.
