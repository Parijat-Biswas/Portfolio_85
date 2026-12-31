# Parijat Biswas: portfolio

A coloured ASCII cherry tree grows with someone reading beneath it, then splits into three branches as you scroll: ECE, AI and CS.

## Run it

```bash
npm install
```

```bash
npm run dev
```

## Fill in your details

Edit **`src/content/portfolio.ts`**. Nothing else needs to change.

| To change | Edit | Notes |
|---|---|---|
| Introduction, email, links | `profile` | Leave `''` to keep the placeholder |
| Resume | `profile.resume` | Put the PDF in `public/`, then write `'/resume.pdf'`. A download button appears in the hero |
| Skills | `skills` in each field | 4 to 8 reads best, for example `['Verilog', 'KiCad']` |
| Projects | `projects` in each field | Up to 3. The first gets the large slot. There's an example in the file |
| Project pictures | `public/projects/` | Then write `image: '/projects/name.jpg'` |

Fill in every placeholder before you send the site to employers.

## Change the look

- Page colours, type scale and spacing: `src/styles/tokens.css`
- 3D colours: top of `src/three/shapes.ts` (code green is in `src/three/particles.glsl.ts`)
- Chapter motion, shared by ECE, AI and CS: `src/motion/chapterTimeline.ts` (page) and `src/motion/journey.ts` (3D)
- How fast the tree grows: `GROWTH` in `src/three/ParticleStage.ts`

## Deploy to Vercel

Import the repository at vercel.com/new. Vercel detects Vite, so keep the default settings and press Deploy.
Every push to the production branch then updates the site.

## Check it

```bash
npm test
```

```bash
npm run build
```
