# 🦁 LION — Telegram Mini App

## Setup

```bash
npm install
npm start
# Server runs on port 3000
```

## Bot
All referral links use: https://t.me/Lion839bot

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /api/user | Register or fetch user |
| GET | /api/user/:uid | Get user by UID |
| POST | /api/tap | Record taps |
| POST | /api/energy/refill | Refill energy |
| GET | /api/referral-link?uid= | Get referral link (Lion839bot) |
| POST | /api/referral | Register a referral |
| GET | /api/referrals/:uid | List referred users |
| GET | /api/leaderboard | Top 50 players |

## Referral Milestones
- 5 friends → +5,000 LION
- 10 friends → +10,000 LION
- 25 friends → +25,000 LION
- 50 friends → +75,000 LION
- 100 friends → +200,000 LION

## Telegram Bot Setup
1. Create bot via @BotFather
2. Set Mini App URL: /setmenubutton
3. Deploy server and set webhook domain
