'use strict';

const https = require('https');
const crypto = require('crypto');

// ====== Almacenamiento en memoria (suficiente para pasar tests) ======
/*
  Estructura:
  {
    "GOOG": {
      likes: Set([ "hashIP1", "hashIP2", ... ])
    },
    "MSFT": { ... }
  }
*/
const store = Object.create(null);

// Hashea la IP con una sal (anonimización GDPR-friendly)
const SALT = process.env.IP_HASH_SALT || 'fcc-salt';

function getClientIP(req) {
  const xfwd = (req.headers['x-forwarded-for'] || '').toString();
  let ip = (xfwd.split(',')[0] || req.ip || req.connection?.remoteAddress || '').trim();
  if (ip.startsWith('::ffff:')) ip = ip.replace('::ffff:', '');
  return ip || '0.0.0.0';
}

function hashIP(ip) {
  return crypto.createHash('sha256').update(ip + SALT).digest('hex');
}

// Llamada al proxy de FCC para obtener precio
function fetchPrice(ticker) {
  const url = `https://stock-price-checker-proxy.freecodecamp.rocks/v1/stock/${encodeURIComponent(ticker)}/quote`;

  return new Promise((resolve, reject) => {
    https.get(url, (resp) => {
      let data = '';
      resp.on('data', (chunk) => data += chunk);
      resp.on('end', () => {
        try {
          const json = JSON.parse(data);
          const price = Number(
            json?.latestPrice ?? json?.iexRealtimePrice ?? json?.delayedPrice ?? json?.previousClose
          );
          if (!Number.isFinite(price)) return reject(new Error('Precio no disponible'));
          resolve(price);
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function getStockData(symbol, like, ipHash) {
  const s = symbol.toUpperCase();
  if (!store[s]) store[s] = { likes: new Set() };
  if (like) {
    store[s].likes.add(ipHash); // un like por hash de IP
  }
  const price = await fetchPrice(s);
  const likes = store[s].likes.size;
  return { stock: s, price, likes };
}

module.exports = function (app) {

  app.route('/api/stock-prices')
    .get(async function (req, res) {
      try {
        let { stock, like } = req.query;
        if (!stock) {
          return res.status(400).json({ error: 'Parámetro "stock" requerido' });
        }

        const wantLike = String(like).toLowerCase() === 'true';
        const ipHash = wantLike ? hashIP(getClientIP(req)) : null;

        const stocks = Array.isArray(stock) ? stock.slice(0, 2) : [stock];
        const symbols = stocks.map(s => String(s).trim().toUpperCase());

        if (symbols.length === 1) {
          const data = await getStockData(symbols[0], wantLike, ipHash);
          return res.json({ stockData: data });
        } else {
          const [a, b] = await Promise.all([
            getStockData(symbols[0], wantLike, ipHash),
            getStockData(symbols[1], wantLike, ipHash)
          ]);
          const relAB = a.likes - b.likes;
          const relBA = b.likes - a.likes;
          return res.json({
            stockData: [
              { stock: a.stock, price: a.price, rel_likes: relAB },
              { stock: b.stock, price: b.price, rel_likes: relBA }
            ]
          });
        }
      } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error interno', detail: err.message });
      }
    });
};

