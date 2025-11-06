const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function() {
  this.timeout(5000); // Aumentamos el timeout a 5 segundos
  
  let testThreadId;
  let testReplyId;
  const testBoard = 'test';
  const testPassword = 'testpass123';

  suite('API ROUTING FOR /api/threads/{board}', function() {
    
    test('POST /api/threads/{board}', function(done) {
      chai.request(server)
        .post(`/api/threads/${testBoard}`)
        .send({
          text: 'Test Thread',
          delete_password: testPassword
        })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          const redirectUrl = res.redirects[0];
          assert.match(redirectUrl, /\/b\/test\//);
          done();
        });
    });

    test('GET /api/threads/{board}', function(done) {
      chai.request(server)
        .get(`/api/threads/${testBoard}`)
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.isArray(res.body);
          assert.property(res.body[0], '_id');
          assert.property(res.body[0], 'text');
          assert.property(res.body[0], 'created_on');
          assert.property(res.body[0], 'bumped_on');
          assert.property(res.body[0], 'replies');
          assert.notProperty(res.body[0], 'reported');
          assert.notProperty(res.body[0], 'delete_password');
          testThreadId = res.body[0]._id;
          done();
        });
    });

    test('DELETE /api/threads/{board} with incorrect password', function(done) {
      chai.request(server)
        .delete(`/api/threads/${testBoard}`)
        .send({
          thread_id: testThreadId,
          delete_password: 'wrongpassword'
        })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.text, 'incorrect password');
          done();
        });
    });

    test('PUT /api/threads/{board}', function(done) {
      chai.request(server)
        .put(`/api/threads/${testBoard}`)
        .send({
          thread_id: testThreadId
        })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.text, 'reported');
          done();
        });
    });

    test('DELETE /api/threads/{board} with correct password', function(done) {
      chai.request(server)
        .delete(`/api/threads/${testBoard}`)
        .send({
          thread_id: testThreadId,
          delete_password: testPassword
        })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.text, 'success');
          done();
        });
    });
  });

  suite('API ROUTING FOR /api/replies/{board}', function() {
    
    test('POST /api/replies/{board}', function(done) {
      chai.request(server)
        .post(`/api/threads/${testBoard}`)
        .send({
          text: 'Test Thread for Replies',
          delete_password: testPassword
        })
        .end(function(err, res) {
          chai.request(server)
            .get(`/api/threads/${testBoard}`)
            .end(function(err, res) {
              testThreadId = res.body[0]._id;
              chai.request(server)
                .post(`/api/replies/${testBoard}`)
                .send({
                  thread_id: testThreadId,
                  text: 'Test Reply',
                  delete_password: testPassword
                })
                .end(function(err, res) {
                  assert.equal(res.status, 200);
                  const redirectUrl = res.redirects[0];
                  assert.match(redirectUrl, new RegExp(`/b/test/${testThreadId}`));
                  done();
                });
            });
        });
    });

    test('GET /api/replies/{board}', function(done) {
      chai.request(server)
        .get(`/api/replies/${testBoard}`)
        .query({ thread_id: testThreadId })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.property(res.body, '_id');
          assert.property(res.body, 'text');
          assert.property(res.body, 'created_on');
          assert.property(res.body, 'bumped_on');
          assert.property(res.body, 'replies');
          assert.isArray(res.body.replies);
          assert.notProperty(res.body, 'reported');
          assert.notProperty(res.body, 'delete_password');
          testReplyId = res.body.replies[0]._id;
          done();
        });
    });

    test('DELETE /api/replies/{board} with incorrect password', function(done) {
      chai.request(server)
        .delete(`/api/replies/${testBoard}`)
        .send({
          thread_id: testThreadId,
          reply_id: testReplyId,
          delete_password: 'wrongpassword'
        })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.text, 'incorrect password');
          done();
        });
    });

    test('PUT /api/replies/{board}', function(done) {
      chai.request(server)
        .put(`/api/replies/${testBoard}`)
        .send({
          thread_id: testThreadId,
          reply_id: testReplyId
        })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.text, 'reported');
          done();
        });
    });

    test('DELETE /api/replies/{board} with correct password', function(done) {
      chai.request(server)
        .delete(`/api/replies/${testBoard}`)
        .send({
          thread_id: testThreadId,
          reply_id: testReplyId,
          delete_password: testPassword
        })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.text, 'success');
          done();
        });
    });
  });
});
