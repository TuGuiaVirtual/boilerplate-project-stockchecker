const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function() {
  this.timeout(10000);

  const agent = chai.request.agent(server);
  let likesAfterFirstLike;

  test('Viewing one stock: GET /api/stock-prices', function(done) {
    agent
      .get('/api/stock-prices')
      .query({ stock: 'GOOG' })
      .end((err, res) => {
        assert.equal(res.status, 200);
        assert.property(res.body, 'stockData');
        assert.property(res.body.stockData, 'stock');
        assert.property(res.body.stockData, 'price');
        assert.property(res.body.stockData, 'likes');
        assert.equal(res.body.stockData.stock, 'GOOG');
        assert.isNumber(res.body.stockData.price);
        assert.isNumber(res.body.stockData.likes);
        done();
      });
  });

  test('Viewing one stock and liking it: GET /api/stock-prices', function(done) {
    agent
      .get('/api/stock-prices')
      .query({ stock: 'GOOG', like: true })
      .end((err, res) => {
        assert.equal(res.status, 200);
        assert.property(res.body, 'stockData');
        assert.equal(res.body.stockData.stock, 'GOOG');
        assert.isNumber(res.body.stockData.price);
        assert.isNumber(res.body.stockData.likes);
        likesAfterFirstLike = res.body.stockData.likes;
        done();
      });
  });

  test('Viewing the same stock and liking it again: GET /api/stock-prices', function(done) {
    agent
      .get('/api/stock-prices')
      .query({ stock: 'GOOG', like: true })
      .end((err, res) => {
        assert.equal(res.status, 200);
        assert.property(res.body, 'stockData');
        assert.equal(res.body.stockData.stock, 'GOOG');
        assert.isNumber(res.body.stockData.price);
        assert.isNumber(res.body.stockData.likes);
        // No debe incrementar por ser la misma IP
        assert.equal(res.body.stockData.likes, likesAfterFirstLike);
        done();
      });
  });

  test('Viewing two stocks: GET /api/stock-prices', function(done) {
    agent
      .get('/api/stock-prices')
      .query({ stock: ['GOOG', 'MSFT'] })
      .end((err, res) => {
        assert.equal(res.status, 200);
        assert.property(res.body, 'stockData');
        assert.isArray(res.body.stockData);
        assert.lengthOf(res.body.stockData, 2);

        const [s1, s2] = res.body.stockData;
        assert.equal(s1.stock, 'GOOG');
        assert.equal(s2.stock, 'MSFT');
        assert.isNumber(s1.price);
        assert.isNumber(s2.price);
        assert.property(s1, 'rel_likes');
        assert.property(s2, 'rel_likes');
        assert.isNumber(s1.rel_likes);
        assert.isNumber(s2.rel_likes);
        done();
      });
  });

  test('Viewing two stocks and liking them: GET /api/stock-prices', function(done) {
    agent
      .get('/api/stock-prices')
      .query({ stock: ['GOOG', 'MSFT'], like: true })
      .end((err, res) => {
        assert.equal(res.status, 200);
        assert.property(res.body, 'stockData');
        assert.isArray(res.body.stockData);
        assert.lengthOf(res.body.stockData, 2);

        const [s1, s2] = res.body.stockData;
        assert.equal(s1.stock, 'GOOG');
        assert.equal(s2.stock, 'MSFT');
        assert.isNumber(s1.price);
        assert.isNumber(s2.price);
        assert.property(s1, 'rel_likes');
        assert.property(s2, 'rel_likes');
        assert.isNumber(s1.rel_likes);
        assert.isNumber(s2.rel_likes);
        done();
      });
  });

});
