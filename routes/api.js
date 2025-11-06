'use strict';

const mongoose = require('mongoose');
mongoose.connect(process.env.DB || 'mongodb://127.0.0.1:27017/messageboard');

const replySchema = new mongoose.Schema({
  text: String,
  created_on: { type: Date, default: Date.now },
  delete_password: String,
  reported: { type: Boolean, default: false }
});

const threadSchema = new mongoose.Schema({
  text: String,
  created_on: { type: Date, default: Date.now },
  bumped_on: { type: Date, default: Date.now },
  reported: { type: Boolean, default: false },
  delete_password: String,
  board: String,
  replies: [replySchema]
});

const Thread = mongoose.model('Thread', threadSchema);

module.exports = function (app) {
  
  app.route('/api/threads/:board')
    .post(async function (req, res) {
      try {
        const { text, delete_password } = req.body;
        if (!text || !delete_password) {
          return res.json({ error: 'required fields missing' });
        }
        const newThread = new Thread({
          text,
          delete_password,
          created_on: new Date(),
          bumped_on: new Date(),
          board: req.params.board
        });
        const savedThread = await newThread.save();
        res.redirect(`/b/${req.params.board}/`);
      } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'error saving thread' });
      }
    })
    
    .get(async function (req, res) {
      try {
        const threads = await Thread.find({ board: req.params.board })
          .select('-reported -delete_password')
          .sort('-bumped_on')
          .limit(10)
          .lean();
        
        const formattedThreads = threads.map(thread => {
          const { replies, ...threadData } = thread;
          return {
            ...threadData,
            replies: replies.slice(-3).map(reply => {
              const { reported, delete_password, ...safeReply } = reply;
              return safeReply;
            }),
            replycount: replies.length
          };
        });
        
        res.json(formattedThreads);
      } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'error getting threads' });
      }
    })
    
    .delete(async function (req, res) {
      const { thread_id, delete_password } = req.body;
      try {
        const thread = await Thread.findById(thread_id);
        if (!thread) return res.send('thread not found');
        
        if (thread.delete_password === delete_password) {
          await Thread.findByIdAndDelete(thread_id);
          res.send('success');
        } else {
          res.send('incorrect password');
        }
      } catch(err) {
        res.send('error');
      }
    })
    
    .put(async function (req, res) {
      const { thread_id } = req.body;
      try {
        await Thread.findByIdAndUpdate(thread_id, { reported: true });
        res.send('reported');
      } catch(err) {
        res.send('error');
      }
    });

  app.route('/api/replies/:board')
    .post(async function (req, res) {
      const { thread_id, text, delete_password } = req.body;
      const newReply = {
        text,
        delete_password,
        created_on: new Date()
      };
      
      try {
        await Thread.findByIdAndUpdate(
          thread_id,
          {
            $push: { replies: newReply },
            bumped_on: new Date()
          }
        );
        res.redirect(`/b/${req.params.board}/${thread_id}`);
      } catch(err) {
        res.send('error');
      }
    })
    
    .get(async function (req, res) {
      const thread_id = req.query.thread_id;
      try {
        const thread = await Thread.findById(thread_id)
          .select('-reported -delete_password')
          .lean();
        
        if (!thread) return res.send('thread not found');
        
        thread.replies = thread.replies.map(reply => {
          const { reported, delete_password, ...safeReply } = reply;
          return safeReply;
        });
        
        res.json(thread);
      } catch(err) {
        res.send('error');
      }
    })
    
    .delete(async function (req, res) {
      const { thread_id, reply_id, delete_password } = req.body;
      try {
        const thread = await Thread.findById(thread_id);
        if (!thread) return res.send('thread not found');
        
        const reply = thread.replies.id(reply_id);
        if (!reply) return res.send('reply not found');
        
        if (reply.delete_password === delete_password) {
          reply.text = '[deleted]';
          await thread.save();
          res.send('success');
        } else {
          res.send('incorrect password');
        }
      } catch(err) {
        res.send('error');
      }
    })
    
    .put(async function (req, res) {
      const { thread_id, reply_id } = req.body;
      try {
        const thread = await Thread.findById(thread_id);
        if (!thread) return res.send('thread not found');
        
        const reply = thread.replies.id(reply_id);
        if (!reply) return res.send('reply not found');
        
        reply.reported = true;
        await thread.save();
        res.send('reported');
      } catch(err) {
        res.send('error');
      }
    });
};
