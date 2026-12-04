# Submit a template or a theme

Templates and themes in this repository are offered to every mailsmith user. Thank you for
sharing yours!

## 1. Make it

1. Open mailsmith, then **Library → New template** (or start from a built-in with **Edit**, then
   **Duplicate**).
2. Write a generic template: no client names, no personal data, nothing confidential. Use fields
   for everything that changes from one email to the next.
3. Check the preview with both built-in themes.
4. Click **Export .md**. The exported file is already in canonical form.

For a theme, write the `.theme.md` file by hand (see [theme-format.md](theme-format.md)) and
import it in **Themes** to check it.

## 2. Check it

```bash
pnpm install
pnpm validate
```

This checks every file in `templates/` and `themes/`: valid format, canonical form, security
rules, and that each template renders with each theme.

## 3. Open a pull request

1. Fork the repository and create a branch.
2. Add your file:
   - templates: `templates/your-template-name.md`
   - themes: `themes/your-theme-name.theme.md`

   Lowercase letters, digits and dashes only.

3. Open a pull request using the template. CI runs `pnpm validate` on your file.

Good templates are **reusable** (useful to many people), **clear** (field labels say what to
type) and **short**. English is preferred for shared templates; other languages are welcome too:
say which in the pull request.
