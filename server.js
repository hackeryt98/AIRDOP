const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── In-Memory Store ───────────────────────────────────────────────────────────
const users = new Map();
const referrals = new Map(); // referrerId → [referredId, ...]

// ─── Helper: Get or create user ────────────────────────────────────────────────
function getOrCreateUser(uid, username, firstName) {
  if (!users.has(uid)) {
    users.set(uid, {
      uid,
      username: username || `user_${uid}`,
      firstName: firstName || 'Lion Player',
      coins: 1000, // welcome bonus
      energy: 100,
      maxEnergy: 100,
      taps: 0,
      referredBy: null,
      joinedAt: Date.now(),
    });
  }
  return users.get(uid);
}

// ─── POST /api/user ────────────────────────────────────────────────────────────
// Register or fetch a user
app.post('/api/user', (req, res) => {
  const { uid, username, firstName } = req.body;
  if (!uid) return res.status(400).json({ error: 'uid required' });

  const user = getOrCreateUser(String(uid), username, firstName);
  res.json({ success: true, user });
});

// ─── GET /api/user/:uid ────────────────────────────────────────────────────────
app.get('/api/user/:uid', (req, res) => {
  const uid = String(req.params.uid);
  const user = users.get(uid);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ success: true, user });
});

// ─── POST /api/tap ─────────────────────────────────────────────────────────────
app.post('/api/tap', (req, res) => {
  const { uid, taps } = req.body;
  if (!uid) return res.status(400).json({ error: 'uid required' });

  const user = users.get(String(uid));
  if (!user) return res.status(404).json({ error: 'User not found' });

  const tapCount = Math.min(taps || 1, user.energy);
  if (tapCount <= 0) return res.json({ success: false, reason: 'No energy', user });

  user.coins += tapCount;
  user.taps += tapCount;
  user.energy = Math.max(0, user.energy - tapCount);

  res.json({ success: true, user });
});

// ─── POST /api/energy/refill ───────────────────────────────────────────────────
app.post('/api/energy/refill', (req, res) => {
  const { uid } = req.body;
  if (!uid) return res.status(400).json({ error: 'uid required' });

  const user = users.get(String(uid));
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.energy = user.maxEnergy;
  res.json({ success: true, user });
});

// ─── GET /api/referral-link ────────────────────────────────────────────────────
// Returns the referral link for a given uid
app.get('/api/referral-link', (req, res) => {
  const uid = String(req.query.uid || '');
  if (!uid) return res.status(400).json({ error: 'uid required' });

  // CRITICAL: Always use Lion839bot — never any other bot
  const link = `https://t.me/Lion839bot?start=${uid}`;
  res.json({ success: true, link, uid });
});

// ─── POST /api/referral ────────────────────────────────────────────────────────
// Called when a user joins via a referral link
app.post('/api/referral', (req, res) => {
  const { uid, referrerId } = req.body;
  if (!uid || !referrerId) return res.status(400).json({ error: 'uid and referrerId required' });

  const uidStr = String(uid);
  const refStr = String(referrerId);

  if (uidStr === refStr) return res.status(400).json({ error: 'Cannot refer yourself' });

  const user = users.get(uidStr);
  const referrer = users.get(refStr);

  if (!user) return res.status(404).json({ error: 'User not found' });
  if (!referrer) return res.status(404).json({ error: 'Referrer not found' });

  // Only register referral once
  if (user.referredBy) return res.json({ success: false, reason: 'Already referred' });

  user.referredBy = refStr;

  if (!referrals.has(refStr)) referrals.set(refStr, []);
  const refs = referrals.get(refStr);

  if (!refs.includes(uidStr)) {
    refs.push(uidStr);
    // Reward referrer based on milestone
    const milestones = [
      { count: 5, bonus: 5000 },
      { count: 10, bonus: 10000 },
      { count: 25, bonus: 25000 },
      { count: 50, bonus: 75000 },
      { count: 100, bonus: 200000 },
    ];
    const milestone = milestones.find(m => refs.length === m.count);
    if (milestone) {
      referrer.coins += milestone.bonus;
    } else {
      referrer.coins += 500; // base referral reward per person
    }
  }

  res.json({ success: true, referralCount: refs.length });
});

// ─── GET /api/referrals/:uid ───────────────────────────────────────────────────
app.get('/api/referrals/:uid', (req, res) => {
  const uid = String(req.params.uid);
  const refs = referrals.get(uid) || [];
  const referredUsers = refs.map(id => {
    const u = users.get(id);
    return u ? { uid: u.uid, firstName: u.firstName, username: u.username, joinedAt: u.joinedAt } : null;
  }).filter(Boolean);
  res.json({ success: true, count: refs.length, referrals: referredUsers });
});

// ─── GET /api/leaderboard ──────────────────────────────────────────────────────
app.get('/api/leaderboard', (req, res) => {
  const sorted = Array.from(users.values())
    .sort((a, b) => b.coins - a.coins)
    .slice(0, 50)
    .map((u, i) => ({
      rank: i + 1,
      uid: u.uid,
      firstName: u.firstName,
      username: u.username,
      coins: u.coins,
      taps: u.taps,
    }));
  res.json({ success: true, leaderboard: sorted });
});

// ─── Catch-all: serve frontend ─────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🦁 Lion Mini App server running on port ${PORT}`);
});
