# NotSoCreative: CPTS methodology and writeups

A GitHub Pages site built with Jekyll. Live at https://notsocreative.github.io

## Layout

| Path | What it is |
| --- | --- |
| `_config.yml` | Site title, URL, social links, hero settings |
| `_data/sections.yml` | Sidebar and home-page sections (order matters) |
| `_data/labs.yml` | Lab tracker and writeup links |
| `_data/nav.yml` | Top navigation |
| `methodology/` | Methodology pages, one folder per phase |
| `_writeups/` | Lab writeups (collection) |
| `_templates/writeup.md` | Copy this to start a new writeup |
| `_layouts/`, `_includes/` | Page templates |
| `assets/css/style.css` | Theme colours at the top of the file |

## Add a writeup

1. Copy `_templates/writeup.md` into `_writeups/`, for example `_writeups/zephyr-foothold.md`.
2. Fill in the front matter (title, lab, platform, difficulty, date, tags).
3. In `_data/labs.yml`, set `writeup:` to the file name without `.md`.

## Local preview

```bash
bundle install
bundle exec jekyll serve
```

Then open http://localhost:4000.

Do not publish flags, credentials or hostnames from live labs.
