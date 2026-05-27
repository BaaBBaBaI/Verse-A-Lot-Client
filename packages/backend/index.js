import express from 'express';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import cors from 'cors';
import jwt from 'jsonwebtoken';

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = 'verse_a_lot_super_secret_key';
const PORT = 8080;

// Data Store (in-memory)
const users = {
  // admin
  'admin-id': {
    user_id: 'admin-id',
    username: 'admin',
    email: 'admin@versealot.com',
    password: 'password123',
    role: 'admin',
    balance: 999999.00
  },
  // regular users
  'user-1': {
    user_id: 'user-1',
    username: 'AetherGavel',
    email: 'winner@example.com',
    password: 'password123',
    role: 'user',
    balance: 45000.00
  },
  'user-2': {
    user_id: 'user-2',
    username: 'bidder_pro',
    email: 'pro@example.com',
    password: 'password123',
    role: 'user',
    balance: 8000.00
  },
  'user-3': {
    user_id: 'user-3',
    username: 'collector_99',
    email: 'collector@example.com',
    password: 'password123',
    role: 'user',
    balance: 25000.00
  }
};

const auctions = [
  {
    auction_id: 'auc-1',
    title: 'Modern Art & Antiques',
    type: 'online',
    start_time: '2026-05-26 19:19:14',
    end_time: '2026-05-28 23:59:59',
    status: 'active'
  },
  {
    auction_id: 'auc-2',
    title: 'Retro Classic Automobiles',
    type: 'offline',
    start_time: '2026-06-01 12:00:00',
    end_time: '2026-06-01 18:00:00',
    status: 'active'
  },
  {
    auction_id: 'auc-3',
    title: 'Rare Philatelic Collection',
    type: 'online',
    start_time: '2026-05-27 10:00:00',
    end_time: '2026-05-29 18:00:00',
    status: 'active'
  }
];

const lots = [
  {
    lot_id: 'lot-1',
    auction_id: 'auc-1',
    seller_id: 'user-2',
    title: '19th Century French Oil Canvas',
    description: 'Beautiful landscape painting by an anonymous French impressionist. Oil on canvas, original gilt frame.',
    start_price: 5000.00,
    current_price: 5500.00,
    status: 'approved',
    reserve_price: 8000.00,
    winner_id: 'user-1',
    image_url: 'https://picsum.photos/id/1025/600/400'
  },
  {
    lot_id: 'lot-2',
    auction_id: 'auc-1',
    seller_id: 'user-3',
    title: 'Swiss Gold Chronograph (1920)',
    description: 'Solid 18k yellow gold pocket watch. Triple calendar and moonphase. Fully serviced and functional.',
    start_price: 12000.00,
    current_price: 12000.00,
    status: 'approved',
    reserve_price: 18000.00,
    winner_id: null,
    image_url: 'https://picsum.photos/id/1029/600/400'
  },
  {
    lot_id: 'lot-3',
    auction_id: 'auc-2',
    seller_id: 'user-1',
    title: 'Porsche 911 Carrera S (1997)',
    description: 'Air-cooled vintage Porsche in Guards Red. 82,000 miles, manual transmission, pristine interior condition.',
    start_price: 65000.00,
    current_price: 68500.00,
    status: 'approved',
    reserve_price: 75000.00,
    winner_id: 'user-3',
    image_url: 'https://picsum.photos/id/183/600/400'
  },
  {
    lot_id: 'lot-4',
    auction_id: 'auc-1',
    seller_id: 'user-2',
    title: 'Rare Obsidian Ritual Dagger',
    description: 'Pre-Columbian ceremonial dagger with intricate jade inlay on the wooden handle. Museum quality.',
    start_price: 3200.00,
    current_price: 3200.00,
    status: 'moderation',
    reserve_price: 4500.00,
    winner_id: null,
    image_url: 'https://picsum.photos/id/656/600/400'
  },
  {
    lot_id: 'lot-5',
    auction_id: 'auc-2',
    seller_id: 'user-2',
    title: '1957 Chevrolet Bel Air Sport Coupe',
    description: 'Beautifully restored American classic. Matched-numbers V8 engine, cherry red paint, pristine chrome detailing. Offline tender lot.',
    start_price: 38000.00,
    current_price: 41000.00,
    status: 'approved',
    reserve_price: 45000.00,
    winner_id: null,
    image_url: 'https://picsum.photos/id/111/600/400'
  },
  {
    lot_id: 'lot-6',
    auction_id: 'auc-2',
    seller_id: 'user-3',
    title: 'Vintage Soviet Leica Chronometer',
    description: 'Extremely rare Soviet mechanical chronograph watch, collectible piece in original wood presentation box. Offline tender lot.',
    start_price: 2500.00,
    current_price: 2500.00,
    status: 'approved',
    reserve_price: 3000.00,
    winner_id: null,
    image_url: 'https://picsum.photos/id/238/600/400'
  }
];

const bidsHistory = {
  'lot-1': [
    { amount: 5000.00, created_at: '2026-05-26 18:22:45', user_id: 'user-2' },
    { amount: 5200.00, created_at: '2026-05-26 18:25:12', user_id: 'user-3' },
    { amount: 5500.00, created_at: '2026-05-26 18:30:12', user_id: 'user-1' }
  ],
  'lot-2': [],
  'lot-3': [
    { amount: 65000.00, created_at: '2026-05-26 15:00:00', user_id: 'user-1' },
    { amount: 67000.00, created_at: '2026-05-26 16:15:00', user_id: 'user-2' },
    { amount: 68500.00, created_at: '2026-05-26 17:40:00', user_id: 'user-3' }
  ],
  'lot-4': []
};

const transactions = [
  {
    transaction_id: 'tx-1',
    user_id: 'user-1',
    lot_id: null,
    amount: 15000.50,
    type: 'deposit',
    created_at: '2026-05-26 10:00:00'
  },
  {
    transaction_id: 'tx-2',
    user_id: 'user-2',
    lot_id: null,
    amount: 8000.00,
    type: 'deposit',
    created_at: '2026-05-26 10:15:00'
  },
  {
    transaction_id: 'tx-3',
    user_id: 'user-3',
    lot_id: null,
    amount: 25000.00,
    type: 'deposit',
    created_at: '2026-05-26 11:30:00'
  },
  // Initial bids and refunds for lot-1
  {
    transaction_id: 'tx-lot1-b1',
    user_id: 'user-2',
    lot_id: 'lot-1',
    amount: -5000.00,
    type: 'bid',
    created_at: '2026-05-26 18:22:45'
  },
  {
    transaction_id: 'tx-lot1-r1',
    user_id: 'user-2',
    lot_id: 'lot-1',
    amount: 5000.00,
    type: 'refund',
    created_at: '2026-05-26 18:25:12'
  },
  {
    transaction_id: 'tx-lot1-b2',
    user_id: 'user-3',
    lot_id: 'lot-1',
    amount: -5200.00,
    type: 'bid',
    created_at: '2026-05-26 18:25:12'
  },
  {
    transaction_id: 'tx-lot1-r2',
    user_id: 'user-3',
    lot_id: 'lot-1',
    amount: 5200.00,
    type: 'refund',
    created_at: '2026-05-26 18:30:12'
  },
  {
    transaction_id: 'tx-lot1-b3',
    user_id: 'user-1',
    lot_id: 'lot-1',
    amount: -5500.00,
    type: 'bid',
    created_at: '2026-05-26 18:30:12'
  },
  // Initial bids and refunds for lot-3
  {
    transaction_id: 'tx-lot3-b1',
    user_id: 'user-1',
    lot_id: 'lot-3',
    amount: -65000.00,
    type: 'bid',
    created_at: '2026-05-26 15:00:00'
  },
  {
    transaction_id: 'tx-lot3-r1',
    user_id: 'user-1',
    lot_id: 'lot-3',
    amount: 65000.00,
    type: 'refund',
    created_at: '2026-05-26 16:15:00'
  },
  {
    transaction_id: 'tx-lot3-b2',
    user_id: 'user-2',
    lot_id: 'lot-3',
    amount: -67000.00,
    type: 'bid',
    created_at: '2026-05-26 16:15:00'
  },
  {
    transaction_id: 'tx-lot3-r2',
    user_id: 'user-2',
    lot_id: 'lot-3',
    amount: 67000.00,
    type: 'refund',
    created_at: '2026-05-26 17:40:00'
  },
  {
    transaction_id: 'tx-lot3-b3',
    user_id: 'user-3',
    lot_id: 'lot-3',
    amount: -68500.00,
    type: 'bid',
    created_at: '2026-05-26 17:40:00'
  }
];

// Helper to generate IDs
const generateUUID = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

// WebSocket connections registry by lotId
const wsClients = new Map(); // lotId -> Set of ws connections

// Helper: JWT verification middleware
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization header required' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Admin role required' });
  }
};

// ---------------- REST API ----------------

// Module 1: Auth & Users
app.post('/api/auth/register', (req, res) => {
  const { username, email, password, role } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password required' });
  }
  const existingUser = Object.values(users).find(u => u.username === username || u.email === email);
  if (existingUser) {
    return res.status(400).json({ error: 'User already exists' });
  }
  const user_id = generateUUID();
  users[user_id] = {
    user_id,
    username,
    email,
    password,
    role: role === 'admin' ? 'admin' : 'user',
    balance: 0.00
  };
  res.json({ status: 'success', user_id });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const user = Object.values(users).find(u => u.username === username && u.password === password);
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  const token = jwt.sign({ user_id: user.user_id, role: user.role }, JWT_SECRET);
  res.json({ token, role: user.role, balance: user.balance });
});

app.get('/api/users/profile', authenticate, (req, res) => {
  const user = users[req.user.user_id];
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({
    user_id: user.user_id,
    username: user.username,
    email: user.email,
    role: user.role,
    balance: user.balance
  });
});

app.get('/api/admin/users', authenticate, requireAdmin, (req, res) => {
  const userList = Object.values(users).map(u => ({
    user_id: u.user_id,
    username: u.username,
    email: u.email,
    role: u.role,
    balance: u.balance
  }));
  res.json(userList);
});

// Admin toggle block (PUT /api/admin/users/:id/block)
app.put('/api/admin/users/:id/block', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const user = users[id];
  if (!user) return res.status(404).json({ error: 'User not found' });
  // In our simulation, "blocking" is toggling the block status.
  user.blocked = !user.blocked;
  res.json({ status: 'success', user_id: id, blocked: user.blocked });
});

// Admin credit funds (POST /api/admin/users/:id/credit)
app.post('/api/admin/users/:id/credit', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { amount } = req.body;
  const creditAmount = parseFloat(amount);
  if (isNaN(creditAmount) || creditAmount <= 0) {
    return res.status(400).json({ error: 'Valid positive amount required' });
  }
  const user = users[id];
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  user.balance += creditAmount;

  // Add to transactions ledger so it tracks correctly
  transactions.push({
    transaction_id: generateUUID(),
    user_id: id,
    lot_id: null,
    amount: creditAmount,
    type: 'deposit',
    created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
  });

  res.json({ status: 'success', user_id: id, new_balance: user.balance });
});

// Module 2: Auctions & Lots
app.get('/api/auctions', (req, res) => {
  const { type } = req.query;
  let filtered = auctions;
  if (type) {
    filtered = auctions.filter(a => a.type === type);
  }
  res.json(filtered);
});

app.post('/api/admin/auctions', authenticate, requireAdmin, (req, res) => {
  const { title, type, start_time, end_time } = req.body;
  if (!title || !type) return res.status(400).json({ error: 'Title and type required' });
  const auction_id = generateUUID();
  auctions.push({
    auction_id,
    title,
    type,
    start_time: start_time || new Date().toISOString(),
    end_time: end_time || new Date(Date.now() + 86400000).toISOString(),
    status: 'active'
  });
  res.json({ auction_id });
});

app.get('/api/lots', (req, res) => {
  res.json(lots.filter(l => l.status === 'approved'));
});

// Admin get all lots for moderation
app.get('/api/admin/lots', authenticate, requireAdmin, (req, res) => {
  res.json(lots);
});

app.post('/api/lots', authenticate, (req, res) => {
  const { auction_id, title, description, start_price, reserve_price } = req.body;
  if (!title || !start_price) return res.status(400).json({ error: 'Title and start price required' });
  
  const lot_id = generateUUID();
  const newLot = {
    lot_id,
    auction_id: auction_id || 'auc-1',
    seller_id: req.user.user_id,
    title,
    description,
    start_price: parseFloat(start_price),
    current_price: parseFloat(start_price),
    status: 'moderation',
    reserve_price: parseFloat(reserve_price || start_price),
    winner_id: null,
    image_url: 'https://picsum.photos/id/20/600/400'
  };
  lots.push(newLot);
  bidsHistory[lot_id] = [];
  res.json({ lot_id, status: 'moderation' });
});

// Edit lot details (for seller, only while in moderation)
app.put('/api/lots/:id', authenticate, (req, res) => {
  const { id } = req.params;
  const { title, description, start_price, reserve_price } = req.body;
  
  const lot = lots.find(l => l.lot_id === id);
  if (!lot) return res.status(404).json({ error: 'Lot not found' });
  
  if (lot.seller_id !== req.user.user_id) {
    return res.status(403).json({ error: 'Only the seller can edit this lot' });
  }
  
  if (lot.status !== 'moderation') {
    return res.status(400).json({ error: 'Cannot edit lot once it is moderated or active' });
  }
  
  if (title) lot.title = title;
  if (description) lot.description = description;
  if (start_price) {
    lot.start_price = parseFloat(start_price);
    lot.current_price = parseFloat(start_price);
  }
  if (reserve_price) lot.reserve_price = parseFloat(reserve_price);
  
  res.json({ lot_id: id, status: 'moderation', title: lot.title });
});

// Delete lot (for seller, only while in moderation)
app.delete('/api/lots/:id', authenticate, (req, res) => {
  const { id } = req.params;
  
  const lotIndex = lots.findIndex(l => l.lot_id === id);
  if (lotIndex === -1) return res.status(404).json({ error: 'Lot not found' });
  
  const lot = lots[lotIndex];
  if (lot.seller_id !== req.user.user_id) {
    return res.status(403).json({ error: 'Only the seller can delete this lot' });
  }
  
  if (lot.status !== 'moderation') {
    return res.status(400).json({ error: 'Cannot delete lot once it is moderated or active' });
  }
  
  lots.splice(lotIndex, 1);
  if (bidsHistory[id]) delete bidsHistory[id];
  
  res.json({ status: 'success', lot_id: id });
});

app.put('/api/admin/lots/:id/moderate', authenticate, requireAdmin, (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'approved' or 'rejected'
  const lot = lots.find(l => l.lot_id === id);
  if (!lot) return res.status(404).json({ error: 'Lot not found' });
  lot.status = status;
  res.json({ lot_id: id, status: lot.status });
});

// Module 3: Bids
app.post('/api/bids', authenticate, (req, res) => {
  const { lot_id, amount } = req.body;
  const bidAmount = parseFloat(amount);
  
  const lot = lots.find(l => l.lot_id === lot_id);
  if (!lot) return res.status(404).json({ error: 'Lot not found' });

  const user = users[req.user.user_id];
  if (!user) return res.status(404).json({ error: 'User not found' });

  // 1. Block bid if blocked
  if (user.blocked) {
    return res.status(403).json({ error: 'User account is blocked' });
  }
  
  // 2. Block bid if amount > user balance
  if (user.balance < bidAmount) {
    return res.status(400).json({ error: 'Insufficient funds' });
  }

  // 3. Block bid if user is seller of this lot
  if (lot.seller_id === user.user_id) {
    return res.status(400).json({ error: 'Seller cannot bid on their own lot' });
  }

  // 4. Block bid if amount <= current_price
  const minStep = 50.00; // Let's set a min step of 50
  if (bidAmount < lot.current_price + minStep) {
    return res.status(400).json({ error: `Bid must be higher than current price + min step (${minStep})` });
  }

  // 5. Block bid if user is already top bidder
  if (lot.winner_id === user.user_id) {
    return res.status(400).json({ error: 'You are already the top bidder' });
  }

  // Simulate transactional behavior (RAII locks: refund previous bidder)
  const prevWinnerId = lot.winner_id;
  const prevPrice = lot.current_price;
  
  if (prevWinnerId && users[prevWinnerId]) {
    // Refund previous bidder (in real code, this is handled by bank locks)
    users[prevWinnerId].balance += prevPrice;
    transactions.push({
      transaction_id: generateUUID(),
      user_id: prevWinnerId,
      lot_id,
      amount: prevPrice,
      type: 'refund',
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
    });
  }

  // Deduct from current user
  user.balance -= bidAmount;
  lot.current_price = bidAmount;
  lot.winner_id = user.user_id;

  // Add to bid history
  if (!bidsHistory[lot_id]) bidsHistory[lot_id] = [];
  bidsHistory[lot_id].push({
    amount: bidAmount,
    created_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    user_id: user.user_id
  });

  // Add to transactions ledger
  transactions.push({
    transaction_id: generateUUID(),
    user_id: user.user_id,
    lot_id,
    amount: -bidAmount,
    type: 'bid',
    created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
  });

  // Notify WebSockets clients subscribed to this lot
  broadcastBidUpdate(lot_id, bidAmount, user.user_id);

  res.json({ status: 'success' });
});

app.get('/api/lots/:id/bids/history', (req, res) => {
  const { id } = req.params;
  const history = bidsHistory[id] || [];
  res.json(history.map(h => ({
    amount: h.amount,
    created_at: h.created_at
  })));
});

// Module 4: Transactions & Balances
app.post('/api/transactions/deposit', authenticate, (req, res) => {
  const { amount } = req.body;
  const depAmount = parseFloat(amount);
  if (isNaN(depAmount) || depAmount <= 0) {
    return res.status(400).json({ error: 'Invalid deposit amount' });
  }

  const user = users[req.user.user_id];
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.balance += depAmount;

  transactions.push({
    transaction_id: generateUUID(),
    user_id: user.user_id,
    lot_id: null,
    amount: depAmount,
    type: 'deposit',
    created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
  });

  res.json({ status: 'success', new_balance: user.balance });
});

app.get('/api/transactions/my', authenticate, (req, res) => {
  const myTx = transactions.filter(t => t.user_id === req.user.user_id);
  res.json(myTx);
});

app.get('/api/admin/transactions', authenticate, requireAdmin, (req, res) => {
  res.json(transactions);
});

// ---------------- WEBSOCKETS BROADCAST ----------------

function broadcastBidUpdate(lotId, currentPrice, winnerId) {
  const clients = wsClients.get(lotId);
  if (!clients) return;

  const payload = JSON.stringify({
    event: 'new_bid',
    lot_id: lotId,
    current_price: currentPrice,
    winner_id: winnerId
  });

  clients.forEach(client => {
    if (client.readyState === 1) { // OPEN
      client.send(payload);
    }
  });
}

// Create Server
const server = createServer(app);
const wss = new WebSocketServer({ noServer: true });

// Handle WebSocket upgrade
server.on('upgrade', (request, socket, head) => {
  const pathname = new URL(request.url, `http://${request.headers.host}`).pathname;
  // Match path /api/lots/{id}/live
  const match = pathname.match(/^\/api\/lots\/([^/]+)\/live$/);
  if (match) {
    const lotId = match[1];
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request, lotId);
    });
  } else {
    socket.destroy();
  }
});

wss.on('connection', (ws, request, lotId) => {
  if (!wsClients.has(lotId)) {
    wsClients.set(lotId, new Set());
  }
  wsClients.get(lotId).add(ws);

  ws.on('close', () => {
    const clients = wsClients.get(lotId);
    if (clients) {
      clients.delete(ws);
      if (clients.size === 0) {
        wsClients.delete(lotId);
      }
    }
  });
});

// ----- AUTOMATED BACKGROUND ACTIVITY SIMULATOR -----
// This simulates other bidders placing bids on active lots to test live UI features.
setInterval(() => {
  // Select an approved lot at random
  const activeLots = lots.filter(l => l.status === 'approved');
  if (activeLots.length === 0) return;
  const randomLot = activeLots[Math.floor(Math.random() * activeLots.length)];
  
  // Select a random mock user that is not the seller and not current winner
  const availableBidders = Object.values(users).filter(
    u => u.role === 'user' && u.user_id !== randomLot.seller_id && u.user_id !== randomLot.winner_id
  );
  if (availableBidders.length === 0) return;
  const randomBidder = availableBidders[Math.floor(Math.random() * availableBidders.length)];

  const minIncrease = 100.00;
  const newBidAmount = randomLot.current_price + minIncrease;

  if (randomBidder.balance >= newBidAmount) {
    // Place bid
    const prevWinnerId = randomLot.winner_id;
    const prevPrice = randomLot.current_price;

    if (prevWinnerId && users[prevWinnerId]) {
      users[prevWinnerId].balance += prevPrice;
      transactions.push({
        transaction_id: generateUUID(),
        user_id: prevWinnerId,
        lot_id: randomLot.lot_id,
        amount: prevPrice,
        type: 'refund',
        created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
      });
    }

    randomBidder.balance -= newBidAmount;
    randomLot.current_price = newBidAmount;
    randomLot.winner_id = randomBidder.user_id;

    if (!bidsHistory[randomLot.lot_id]) bidsHistory[randomLot.lot_id] = [];
    bidsHistory[randomLot.lot_id].push({
      amount: newBidAmount,
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
      user_id: randomBidder.user_id
    });

    transactions.push({
      transaction_id: generateUUID(),
      user_id: randomBidder.user_id,
      lot_id: randomLot.lot_id,
      amount: -newBidAmount,
      type: 'bid',
      created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
    });

    broadcastBidUpdate(randomLot.lot_id, newBidAmount, randomBidder.user_id);
    // console.log(`[Simulator] Bid of ${newBidAmount} placed by ${randomBidder.username} on lot ${randomLot.lot_id}`);
  }
}, 15000); // place a bid every 15 seconds to simulate platform traffic

server.listen(PORT, () => {
  console.log(`Verse-A-Lot Mock Backend running on port ${PORT}`);
});
