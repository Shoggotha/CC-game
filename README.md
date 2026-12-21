# CC-game

Cece Game: browser mini-games made with a five-year-old who directs their ideas, played on an iPad.

**Play:** https://shoggotha.github.io/CC-game/

The games are Play-Dough, the Coloring Book, the T-Rex Jungle Race and Marshmallow's Snowy Beach Adventure. They are static files with no build step and no dependencies. Graphics and sounds are drawn and generated in code; the T-Rex race also uses sprite sheets the family supplied.

## Where this comes from

This repository publishes a copy of `projects/cece_game/web/` from the DevOpSys repository, where the games are designed, built and reviewed. Change the games there, then copy the folder here. This copy is from DevOpSys `main` at `1c800d755`.

## Run it locally

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080/. Run the rule tests with `npm test` (Node 22 or later).
