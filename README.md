# Three fixes first

**[Open the prototype](https://xavi-puig.github.io/Proton/)**

A phone prototype for the first week with a password manager. You import your passwords, the app shows three fixes in order, and you do them one at a time.

**Unsolicited concept, built from public information. Not affiliated with Proton.** The app in the demo is called Latch, which is a made-up name. All sites and logins are made up, and there are no passwords in the data.

## Problem

A free user who has just imported passwords from a browser gets lists of weak passwords, reused passwords and missing 2FA. Each item is a chore on another website, and nothing says where to start. Published studies of other password managers report people ignoring these lists. That new Proton Pass users do the same is an assumption.

## Hypothesis

New free users stall after import because the app tells them everything that's wrong and not where to start. If it gives them three fixes in order, and mentions the paid plan only when it would help with a fix they've just done, free-to-paid conversion will rise.

We're wrong if people complete fixes and still convert at the control rate.

## Run it

```bash
npm install
```

```bash
npm run dev
```

`npm run build` writes one self-contained page, which also works offline. It goes to `dist/index.html` and to `index.html` in the root, so GitHub Pages works whether it deploys from the branch or from the workflow. Edit `app.html` and `src/`, never the root `index.html`, and commit the rebuilt page. `npm run eval` runs the 15 test vaults. `npm run data` rebuilds the four demo vaults.

The hypothesis, metrics, event log and demo controls sit beside the phone on a wide screen. On a phone they're behind the **Demo** button.

## How it picks

Fixed rules in [`src/rules.ts`](src/rules.ts), with no AI. Vault contents never leave the device.

1. Compromised passwords
2. Passwords reused on email or bank logins
3. Missing 2FA on email or bank logins
4. Other reused passwords
5. Weak passwords
6. Shops that have your real email, while a free alias is left

The paid message appears only after a completed fix, at most once in 7 days, always with the free way beside it, and never on a password change.

### Choices made while building

The card left these open:

- **Alias fixes rank last.** The card gives them a paid message but no place in the order.
- **No alias fix at 10 of 10.** With no free alias left there would be no free way to do it.
- **"Those same logins" for 2FA** means every email or bank login, not only the ones with a reused password.
- **Ties** go email, bank, shop, other, then the most reused password, then site name.
- **Each pick assumes the one before it is done.** If email and bank share a password, changing one is enough, so the other isn't listed.

### Open problem: the first rule may not work on the free plan

Rule 1 needs to know which passwords are in a breach. Proton's public pages put weak, reused and 2FA checks in the free plan, and dark web monitoring in the paid one. A free user may never have that signal. The default demo vault therefore has no compromised password. "Known breach" shows the rule working if the signal exists.

## Tests

- **Level 1, output quality:** `npm run eval`. The expected fixes in [`evals/cases.ts`](evals/cases.ts) are written by hand. It also checks the free way, the paid message and the event counts. The pass mark is 15 of 15.
- **Level 2, user value:** not run yet. The script is in [`docs/user-test.md`](docs/user-test.md).
- **Level 3, production experiment:** a proposal only. New free accounts, split 50/50 at the end of import. About 21,000 accounts per arm would detect a lift from 2.0% to 2.4% at 80% power. These are estimates, and the 2% baseline is a guess.

## What the server would get

Six counters, such as `fix_completed: 2`. An event has a name and nothing else, so there is no field for a site or an item. The event log on the demo screen adds the time of each event and stays in the page. With usage sharing off, nothing is recorded. The prototype sends nothing anywhere.

## Left out

Real vaults, real passwords, changing passwords on other sites, payments, business accounts.
